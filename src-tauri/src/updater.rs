use futures_util::StreamExt;
use semver::Version;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::{Duration, Instant};
use tauri::{Emitter, Manager};
use url::Url;

pub const GITHUB_OWNER: &str = "MenBoyBMN";
pub const GITHUB_REPO: &str = "TodoLite";
pub const GITHUB_LATEST_RELEASE_API: &str =
    "https://api.github.com/repos/MenBoyBMN/TodoLite/releases/latest";
pub const GITHUB_RELEASES_WEB_URL: &str = "https://github.com/MenBoyBMN/TodoLite/releases";
pub const WAIT_OLD_EXIT_ARG: &str = "--wait-old-exit";

const EXE_ASSET_NAME: &str = "TodoLite.exe";
const CHECKSUM_ASSET_NAME: &str = "SHA256SUMS.txt";
const MIN_BINARY_BYTES: u64 = 102_400; // 100 KB sanity minimum
const MAX_BINARY_BYTES: u64 = 100 * 1024 * 1024; // 100 MB safety cap
const MAX_CHECKSUM_BYTES: usize = 65_536; // 64 KB safety cap

static UPDATE_IN_PROGRESS: AtomicBool = AtomicBool::new(false);

struct UpdateGuard;

impl UpdateGuard {
    fn acquire() -> Result<Self, String> {
        if UPDATE_IN_PROGRESS
            .compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst)
            .is_err()
        {
            return Err("Đang có một tiến trình cập nhật khác chạy. Vui lòng đợi.".to_string());
        }
        Ok(Self)
    }
}

impl Drop for UpdateGuard {
    fn drop(&mut self) {
        UPDATE_IN_PROGRESS.store(false, Ordering::SeqCst);
    }
}

#[derive(Debug, Serialize, Clone)]
pub struct UpdateCheckResult {
    pub status: String, // "up_to_date" | "update_available" | "not_modified"
    pub current_version: String,
    pub latest_version: Option<String>,
    pub tag_name: Option<String>,
    pub release_name: Option<String>,
    pub release_notes: Option<String>,
    pub published_at: Option<String>,
    pub release_url: Option<String>,
    pub download_url: Option<String>,
    pub asset_size: Option<u64>,
    pub checksum_url: Option<String>,
    pub has_checksum: bool,
    pub etag: Option<String>,
    pub can_write_install_dir: bool,
}

#[derive(Debug, Serialize, Clone)]
pub struct UpdateProgressPayload {
    pub stage: String, // "checksum" | "downloading" | "verifying" | "applying"
    pub downloaded: u64,
    pub total: u64,
    pub percent: u8,
}

#[derive(Debug, Deserialize)]
struct GitHubAsset {
    name: String,
    browser_download_url: String,
    size: u64,
}

#[derive(Debug, Deserialize)]
struct GitHubRelease {
    tag_name: String,
    name: Option<String>,
    body: Option<String>,
    html_url: Option<String>,
    published_at: Option<String>,
    #[serde(default)]
    draft: bool,
    #[serde(default)]
    prerelease: bool,
    #[serde(default)]
    assets: Vec<GitHubAsset>,
}

fn sibling_temp_path(exe_path: &Path, suffix: &str) -> PathBuf {
    let mut os = exe_path.as_os_str().to_os_string();
    os.push(suffix);
    PathBuf::from(os)
}

/// Must run at the very start of `main()`, BEFORE opening SQLite or initializing
/// `tauri-plugin-single-instance`. When spawned with `--wait-old-exit`, this waits
/// until the old executable releases its Windows file lock so SQLite WAL and the
/// single-instance mutex are completely freed.
pub fn handle_post_update_wait_and_cleanup() {
    let Ok(exe_path) = std::env::current_exe() else {
        return;
    };
    let old_path = sibling_temp_path(&exe_path, ".old");
    let new_path = sibling_temp_path(&exe_path, ".new");

    let is_wait_restart = std::env::args().any(|arg| arg == WAIT_OLD_EXIT_ARG);

    if is_wait_restart {
        for _ in 0..40 {
            match std::fs::remove_file(&old_path) {
                Ok(()) => {
                    std::thread::sleep(Duration::from_millis(250));
                    break;
                }
                Err(e) if e.kind() == std::io::ErrorKind::NotFound => {
                    std::thread::sleep(Duration::from_millis(250));
                    break;
                }
                Err(_) => {
                    std::thread::sleep(Duration::from_millis(150));
                }
            }
        }
        let _ = std::fs::remove_file(&new_path);
    } else {
        let _ = std::fs::remove_file(&old_path);
        let _ = std::fs::remove_file(&new_path);
    }
}

pub fn parse_semver_tag(tag: &str) -> Result<Version, String> {
    let trimmed = tag.trim();
    let normalized = trimmed
        .strip_prefix('v')
        .or_else(|| trimmed.strip_prefix('V'))
        .unwrap_or(trimmed);
    Version::parse(normalized)
        .map_err(|e| format!("Phiên bản không hợp lệ '{}': {}", trimmed, e))
}

pub fn is_newer_version(current: &str, candidate: &str) -> Result<bool, String> {
    let cur = parse_semver_tag(current)?;
    let cand = parse_semver_tag(candidate)?;
    Ok(cand > cur)
}

pub fn validate_trusted_github_url(raw: &str) -> Result<Url, String> {
    let trimmed = raw.trim();
    let parsed = Url::parse(trimmed).map_err(|_| "Đường dẫn tải cập nhật không hợp lệ.".to_string())?;
    if parsed.scheme() != "https" {
        return Err("Chỉ cho phép kết nối HTTPS khi cập nhật ứng dụng.".to_string());
    }
    let Some(host) = parsed.host_str().map(|h| h.to_ascii_lowercase()) else {
        return Err("Đường dẫn cập nhật thiếu tên miền.".to_string());
    };

    let allowed = matches!(
        host.as_str(),
        "github.com"
            | "api.github.com"
            | "objects.githubusercontent.com"
            | "release-assets.githubusercontent.com"
            | "raw.githubusercontent.com"
    );
    if !allowed {
        return Err(format!("Từ chối tên miền không tin cậy: {}", host));
    }

    if host == "github.com" {
        let expected_prefix = format!("/{}/{}/", GITHUB_OWNER, GITHUB_REPO).to_ascii_lowercase();
        let path_lower = parsed.path().to_ascii_lowercase();
        let exact_repo = format!("/{}/{}", GITHUB_OWNER, GITHUB_REPO).to_ascii_lowercase();
        if !path_lower.starts_with(&expected_prefix) && path_lower != exact_repo {
            return Err("Đường dẫn GitHub không thuộc kho lưu trữ TodoLite chính thức.".to_string());
        }
    }

    Ok(parsed)
}

pub fn parse_sha256_for_asset(sums_content: &str, asset_name: &str) -> Option<String> {
    let target_name = asset_name.trim().to_ascii_lowercase();
    let content = sums_content.strip_prefix('\u{feff}').unwrap_or(sums_content);

    for raw_line in content.lines() {
        let line = raw_line.trim();
        if line.is_empty() || line.starts_with('#') {
            continue;
        }
        let mut parts = line.split_whitespace();
        let Some(hash_candidate) = parts.next() else {
            continue;
        };
        let Some(file_token) = parts.next() else {
            continue;
        };
        if hash_candidate.len() != 64 || !hash_candidate.bytes().all(|b| b.is_ascii_hexdigit()) {
            continue;
        }
        let normalized_file = file_token
            .trim_start_matches('*')
            .trim_start_matches("./")
            .trim_start_matches(".\\")
            .to_ascii_lowercase();
        let base_name = Path::new(&normalized_file)
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or(normalized_file.as_str())
            .to_ascii_lowercase();

        if normalized_file == target_name || base_name == target_name {
            return Some(hash_candidate.to_ascii_lowercase());
        }
    }

    None
}

pub fn can_write_to_exe_dir(exe_path: &Path) -> bool {
    let Some(dir) = exe_path.parent() else {
        return false;
    };
    let probe_path = dir.join(format!(".todolite_write_probe_{}.tmp", uuid::Uuid::new_v4()));
    match std::fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(&probe_path)
    {
        Ok(file) => {
            drop(file);
            let _ = std::fs::remove_file(&probe_path);
            true
        }
        Err(_) => false,
    }
}

pub fn verify_downloaded_binary(path: &Path, expected_sha256: &str) -> Result<(), String> {
    let meta = std::fs::metadata(path)
        .map_err(|e| format!("Không thể kiểm tra tệp cập nhật vừa tải: {}", e))?;
    if meta.len() < MIN_BINARY_BYTES {
        return Err("Tệp cập nhật tải về quá nhỏ hoặc không đầy đủ.".to_string());
    }
    if meta.len() > MAX_BINARY_BYTES {
        return Err("Tệp cập nhật vượt quá giới hạn dung lượng an toàn.".to_string());
    }

    let bytes = std::fs::read(path)
        .map_err(|e| format!("Không thể đọc tệp cập nhật để xác thực: {}", e))?;
    if bytes.len() < 2 || bytes[0] != b'M' || bytes[1] != b'Z' {
        return Err("Tệp tải về không phải tệp thực thi Windows (.exe) hợp lệ.".to_string());
    }

    let expected_norm = expected_sha256.trim().to_ascii_lowercase();
    if expected_norm.len() != 64 || !expected_norm.bytes().all(|b| b.is_ascii_hexdigit()) {
        return Err("Mã kiểm tra SHA-256 trong tệp phát hành không hợp lệ.".to_string());
    }

    let actual_hex = hex::encode(Sha256::digest(&bytes));
    if actual_hex != expected_norm {
        return Err(
            "Xác thực SHA-256 thất bại! Tệp tải về không khớp với mã băm chính thức nên đã bị hủy."
                .to_string(),
        );
    }

    Ok(())
}

fn build_http_client(timeout_secs: u64) -> Result<reqwest::Client, String> {
    let user_agent = format!("TodoLite/{}", env!("CARGO_PKG_VERSION"));
    reqwest::Client::builder()
        .timeout(Duration::from_secs(timeout_secs))
        .user_agent(user_agent)
        .redirect(reqwest::redirect::Policy::custom(|attempt| {
            if attempt.previous().len() >= 8 {
                return attempt.error("Quá nhiều lần chuyển hướng HTTP.");
            }
            match validate_trusted_github_url(attempt.url().as_str()) {
                Ok(_) => attempt.follow(),
                Err(msg) => attempt.error(msg),
            }
        }))
        .build()
        .map_err(|e| format!("Không thể khởi tạo kết nối HTTPS: {}", e))
}

fn emit_progress(app_handle: &tauri::AppHandle, stage: &str, downloaded: u64, total: u64) {
    let percent = if total > 0 {
        ((downloaded as f64 / total as f64) * 100.0).round().clamp(0.0, 100.0) as u8
    } else if stage == "verifying" || stage == "applying" {
        100
    } else {
        0
    };
    let _ = app_handle.emit(
        "update_progress",
        UpdateProgressPayload {
            stage: stage.to_string(),
            downloaded,
            total,
            percent,
        },
    );
}

#[tauri::command]
pub fn get_app_version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

#[tauri::command]
pub async fn check_for_updates(etag: Option<String>) -> Result<UpdateCheckResult, String> {
    let current_version = env!("CARGO_PKG_VERSION").to_string();
    let can_write_install_dir = std::env::current_exe()
        .map(|p| can_write_to_exe_dir(&p))
        .unwrap_or(false);

    let client = build_http_client(15)?;
    let mut req = client
        .get(GITHUB_LATEST_RELEASE_API)
        .header(reqwest::header::ACCEPT, "application/vnd.github+json")
        .header("X-GitHub-Api-Version", "2022-11-28");

    if let Some(ref tag) = etag {
        let trimmed = tag.trim();
        if !trimmed.is_empty() {
            req = req.header(reqwest::header::IF_NONE_MATCH, trimmed);
        }
    }

    let resp = req
        .send()
        .await
        .map_err(|e| format!("Không thể kết nối GitHub để kiểm tra cập nhật: {}", e))?;

    let status = resp.status();
    let next_etag = resp
        .headers()
        .get(reqwest::header::ETAG)
        .and_then(|v| v.to_str().ok())
        .map(|s| s.to_string());

    if status == reqwest::StatusCode::NOT_MODIFIED {
        return Ok(UpdateCheckResult {
            status: "not_modified".to_string(),
            current_version,
            latest_version: None,
            tag_name: None,
            release_name: None,
            release_notes: None,
            published_at: None,
            release_url: Some(GITHUB_RELEASES_WEB_URL.to_string()),
            download_url: None,
            asset_size: None,
            checksum_url: None,
            has_checksum: false,
            etag: next_etag.or(etag),
            can_write_install_dir,
        });
    }

    if status == reqwest::StatusCode::NOT_FOUND {
        return Ok(UpdateCheckResult {
            status: "up_to_date".to_string(),
            current_version: current_version.clone(),
            latest_version: Some(current_version),
            tag_name: None,
            release_name: None,
            release_notes: None,
            published_at: None,
            release_url: Some(GITHUB_RELEASES_WEB_URL.to_string()),
            download_url: None,
            asset_size: None,
            checksum_url: None,
            has_checksum: false,
            etag: next_etag,
            can_write_install_dir,
        });
    }

    if status == reqwest::StatusCode::FORBIDDEN {
        let remaining = resp
            .headers()
            .get("x-ratelimit-remaining")
            .and_then(|v| v.to_str().ok())
            .unwrap_or("");
        if remaining == "0" {
            return Err(
                "Đã vượt giới hạn truy vấn GitHub API (rate limit). Vui lòng thử lại sau ít phút."
                    .to_string(),
            );
        }
    }

    if !status.is_success() {
        return Err(format!("GitHub trả về mã lỗi HTTP {}.", status.as_u16()));
    }

    let release: GitHubRelease = resp
        .json()
        .await
        .map_err(|e| format!("Dữ liệu bản phát hành từ GitHub không hợp lệ: {}", e))?;

    if release.draft || release.prerelease {
        return Ok(UpdateCheckResult {
            status: "up_to_date".to_string(),
            current_version: current_version.clone(),
            latest_version: Some(current_version),
            tag_name: None,
            release_name: None,
            release_notes: None,
            published_at: None,
            release_url: Some(GITHUB_RELEASES_WEB_URL.to_string()),
            download_url: None,
            asset_size: None,
            checksum_url: None,
            has_checksum: false,
            etag: next_etag,
            can_write_install_dir,
        });
    }

    let latest_version_parsed = parse_semver_tag(&release.tag_name)?;
    let latest_version = latest_version_parsed.to_string();
    let release_url = release
        .html_url
        .as_deref()
        .and_then(|u| validate_trusted_github_url(u).ok())
        .map(|u| u.to_string())
        .unwrap_or_else(|| GITHUB_RELEASES_WEB_URL.to_string());

    if !is_newer_version(&current_version, &release.tag_name)? {
        return Ok(UpdateCheckResult {
            status: "up_to_date".to_string(),
            current_version,
            latest_version: Some(latest_version),
            tag_name: Some(release.tag_name),
            release_name: release.name,
            release_notes: None,
            published_at: release.published_at,
            release_url: Some(release_url),
            download_url: None,
            asset_size: None,
            checksum_url: None,
            has_checksum: false,
            etag: next_etag,
            can_write_install_dir,
        });
    }

    let exe_asset = release
        .assets
        .iter()
        .find(|a| a.name.eq_ignore_ascii_case(EXE_ASSET_NAME));
    let checksum_asset = release
        .assets
        .iter()
        .find(|a| a.name.eq_ignore_ascii_case(CHECKSUM_ASSET_NAME));

    let download_url = match exe_asset {
        Some(a) => Some(validate_trusted_github_url(&a.browser_download_url)?.to_string()),
        None => None,
    };
    let asset_size = exe_asset.map(|a| a.size);

    let checksum_url = match checksum_asset {
        Some(a) => Some(validate_trusted_github_url(&a.browser_download_url)?.to_string()),
        None => None,
    };
    let has_checksum = checksum_url.is_some();

    Ok(UpdateCheckResult {
        status: "update_available".to_string(),
        current_version,
        latest_version: Some(latest_version),
        tag_name: Some(release.tag_name),
        release_name: release.name,
        release_notes: release.body,
        published_at: release.published_at,
        release_url: Some(release_url),
        download_url,
        asset_size,
        checksum_url,
        has_checksum,
        etag: next_etag,
        can_write_install_dir,
    })
}

#[tauri::command]
pub async fn download_and_apply_update(
    download_url: String,
    checksum_url: Option<String>,
    app_handle: tauri::AppHandle,
) -> Result<(), String> {
    let _guard = UpdateGuard::acquire()?;

    let validated_dl = validate_trusted_github_url(&download_url)?;
    let validated_checksum_url = match checksum_url.as_deref().map(str::trim) {
        Some(u) if !u.is_empty() => validate_trusted_github_url(u)?,
        _ => {
            return Err(
                "Bản phát hành thiếu tệp SHA256SUMS.txt nên không thể xác thực an toàn. Vui lòng tải thủ công từ GitHub."
                    .to_string(),
            );
        }
    };

    let current_exe = std::env::current_exe()
        .map_err(|e| format!("Không thể xác định vị trí TodoLite.exe hiện tại: {}", e))?;
    if !can_write_to_exe_dir(&current_exe) {
        return Err(
            "Thư mục chứa TodoLite.exe bị hạn chế quyền ghi (ví dụ Program Files). Vui lòng tải thủ công từ GitHub hoặc chuyển ứng dụng sang thư mục cá nhân."
                .to_string(),
        );
    }

    let new_path = sibling_temp_path(&current_exe, ".new");
    let old_path = sibling_temp_path(&current_exe, ".old");
    let _ = std::fs::remove_file(&new_path);

    // 1. Download and parse SHA256SUMS.txt
    emit_progress(&app_handle, "checksum", 0, 0);
    let client = build_http_client(120)?;
    let sums_resp = client
        .get(validated_checksum_url)
        .send()
        .await
        .map_err(|e| format!("Không thể tải tệp xác thực SHA256SUMS.txt: {}", e))?;
    if !sums_resp.status().is_success() {
        return Err(format!(
            "Không thể tải SHA256SUMS.txt (HTTP {}).",
            sums_resp.status().as_u16()
        ));
    }
    if let Some(len) = sums_resp.content_length() {
        if len > MAX_CHECKSUM_BYTES as u64 {
            return Err("Tệp SHA256SUMS.txt vượt quá kích thước cho phép.".to_string());
        }
    }
    let sums_bytes = sums_resp
        .bytes()
        .await
        .map_err(|e| format!("Lỗi đọc tệp SHA256SUMS.txt: {}", e))?;
    if sums_bytes.len() > MAX_CHECKSUM_BYTES {
        return Err("Tệp SHA256SUMS.txt vượt quá kích thước cho phép.".to_string());
    }
    let sums_text = String::from_utf8_lossy(&sums_bytes);
    let expected_hash = parse_sha256_for_asset(&sums_text, EXE_ASSET_NAME).ok_or_else(|| {
        "Không tìm thấy mã SHA-256 của TodoLite.exe trong tệp SHA256SUMS.txt.".to_string()
    })?;

    // 2. Stream-download TodoLite.exe into <exe_dir>/TodoLite.exe.new
    let resp = client
        .get(validated_dl)
        .send()
        .await
        .map_err(|e| format!("Không thể tải TodoLite.exe mới: {}", e))?;
    if !resp.status().is_success() {
        return Err(format!(
            "Tải bản cập nhật thất bại (HTTP {}).",
            resp.status().as_u16()
        ));
    }

    let total_size = resp.content_length().unwrap_or(0);
    if total_size > MAX_BINARY_BYTES {
        return Err("Tệp cập nhật vượt quá giới hạn dung lượng an toàn (100 MB).".to_string());
    }

    let mut temp_file = std::fs::File::create(&new_path)
        .map_err(|e| format!("Không thể tạo tệp tạm để tải cập nhật: {}", e))?;
    let mut stream = resp.bytes_stream();
    let mut downloaded: u64 = 0;
    let mut hasher = Sha256::new();
    let mut last_emit = Instant::now();

    emit_progress(&app_handle, "downloading", 0, total_size);

    while let Some(chunk_res) = stream.next().await {
        let chunk = match chunk_res {
            Ok(c) => c,
            Err(e) => {
                drop(temp_file);
                let _ = std::fs::remove_file(&new_path);
                return Err(format!("Kết nối bị gián đoạn khi tải bản cập nhật: {}", e));
            }
        };

        downloaded = downloaded.saturating_add(chunk.len() as u64);
        if downloaded > MAX_BINARY_BYTES {
            drop(temp_file);
            let _ = std::fs::remove_file(&new_path);
            return Err("Tệp cập nhật vượt quá giới hạn dung lượng an toàn (100 MB).".to_string());
        }

        if let Err(e) = temp_file.write_all(&chunk) {
            drop(temp_file);
            let _ = std::fs::remove_file(&new_path);
            return Err(format!("Lỗi ghi tệp cập nhật xuống đĩa: {}", e));
        }
        hasher.update(&chunk);

        if last_emit.elapsed() >= Duration::from_millis(100)
            || (total_size > 0 && downloaded >= total_size)
        {
            emit_progress(&app_handle, "downloading", downloaded, total_size);
            last_emit = Instant::now();
        }
    }

    if let Err(e) = temp_file.flush() {
        drop(temp_file);
        let _ = std::fs::remove_file(&new_path);
        return Err(format!("Lỗi hoàn tất ghi tệp cập nhật: {}", e));
    }
    drop(temp_file);

    emit_progress(&app_handle, "downloading", downloaded, total_size.max(downloaded));

    // 3. Verify integrity (size, Windows PE header, SHA-256)
    emit_progress(&app_handle, "verifying", downloaded, total_size.max(downloaded));
    let stream_hash = hex::encode(hasher.finalize());
    if stream_hash != expected_hash {
        let _ = std::fs::remove_file(&new_path);
        return Err(
            "Xác thực SHA-256 thất bại! Tệp tải về không khớp với mã băm chính thức nên đã bị hủy."
                .to_string(),
        );
    }
    if let Err(err) = verify_downloaded_binary(&new_path, &expected_hash) {
        let _ = std::fs::remove_file(&new_path);
        return Err(err);
    }

    // 4. Close secondary Roadmap Studio window if open to release WebView locks
    emit_progress(&app_handle, "applying", downloaded, total_size.max(downloaded));
    if let Some(studio) = app_handle.get_webview_window("roadmap-studio") {
        let _ = studio.close();
    }

    // 5. Atomic Windows portable swap with rollback on failure
    let _ = std::fs::remove_file(&old_path);
    if let Err(e) = std::fs::rename(&current_exe, &old_path) {
        let _ = std::fs::remove_file(&new_path);
        return Err(format!("Không thể chuẩn bị tệp cũ để thay thế: {}", e));
    }

    if let Err(e) = std::fs::rename(&new_path, &current_exe) {
        let _ = std::fs::rename(&old_path, &current_exe);
        let _ = std::fs::remove_file(&new_path);
        return Err(format!("Không thể thay thế TodoLite.exe mới: {}", e));
    }

    if let Err(e) = std::process::Command::new(&current_exe)
        .arg(WAIT_OLD_EXIT_ARG)
        .spawn()
    {
        // Roll back to previous working executable
        let _ = std::fs::rename(&current_exe, &new_path);
        let _ = std::fs::rename(&old_path, &current_exe);
        return Err(format!(
            "Đã khôi phục phiên bản cũ vì không thể khởi động bản mới: {}",
            e
        ));
    }

    let handle_for_exit = app_handle.clone();
    std::thread::spawn(move || {
        std::thread::sleep(Duration::from_millis(120));
        handle_for_exit.exit(0);
        std::thread::sleep(Duration::from_millis(600));
        std::process::exit(0);
    });

    Ok(())
}

#[tauri::command]
pub fn open_external_url(url: String) -> Result<(), String> {
    let parsed = validate_trusted_github_url(&url)?;
    let host = parsed.host_str().unwrap_or("").to_ascii_lowercase();
    if host != "github.com" {
        return Err("Chỉ cho phép mở trang phát hành chính thức trên github.com.".to_string());
    }

    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("explorer")
            .arg(parsed.as_str())
            .spawn()
            .map_err(|e| format!("Không thể mở trình duyệt: {}", e))?;
        Ok(())
    }

    #[cfg(not(target_os = "windows"))]
    {
        let _ = parsed;
        Err("Tính năng mở liên kết chỉ được hỗ trợ trên Windows.".to_string())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_parse_semver_tag() {
        assert_eq!(parse_semver_tag("v3.3.0").unwrap(), Version::new(3, 3, 0));
        assert_eq!(parse_semver_tag("V3.3.1").unwrap(), Version::new(3, 3, 1));
        assert_eq!(parse_semver_tag(" 4.0.0 ").unwrap(), Version::new(4, 0, 0));
        assert!(parse_semver_tag("invalid-tag").is_err());
    }

    #[test]
    fn test_is_newer_version() {
        assert!(is_newer_version("3.2.0", "v3.2.1").unwrap());
        assert!(is_newer_version("3.2.0", "3.3.0").unwrap());
        assert!(is_newer_version("3.2.0", "v4.0.0").unwrap());
        assert!(!is_newer_version("3.2.0", "v3.2.0").unwrap());
        assert!(!is_newer_version("3.2.0", "v3.1.9").unwrap());
        assert!(is_newer_version("3.2.0", "not-semver").is_err());
    }

    #[test]
    fn test_parse_sha256_for_asset() {
        let exe_hash = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
        let zip_hash = "fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210";

        let sums_unix = format!("{}  TodoLite.exe\n{}  TodoLite-v3.3.0-Portable-x64.zip\n", exe_hash.to_uppercase(), zip_hash);
        assert_eq!(
            parse_sha256_for_asset(&sums_unix, "TodoLite.exe").as_deref(),
            Some(exe_hash)
        );

        let sums_bom_crlf = format!("\u{feff}{} *./todolite.exe\r\n", exe_hash);
        assert_eq!(
            parse_sha256_for_asset(&sums_bom_crlf, "TodoLite.exe").as_deref(),
            Some(exe_hash)
        );

        let bad_hash = "12345  TodoLite.exe\n";
        assert_eq!(parse_sha256_for_asset(bad_hash, "TodoLite.exe"), None);
        assert_eq!(
            parse_sha256_for_asset(&format!("{}  Other.exe\n", exe_hash), "TodoLite.exe"),
            None
        );
    }

    #[test]
    fn test_validate_trusted_github_url() {
        assert!(validate_trusted_github_url(
            "https://github.com/MenBoyBMN/TodoLite/releases/tag/v3.3.0"
        )
        .is_ok());
        assert!(validate_trusted_github_url(
            "https://objects.githubusercontent.com/github-production-release-asset-123/asset"
        )
        .is_ok());
        assert!(validate_trusted_github_url(
            "https://release-assets.githubusercontent.com/asset"
        )
        .is_ok());
        assert!(validate_trusted_github_url(
            "https://api.github.com/repos/MenBoyBMN/TodoLite/releases/latest"
        )
        .is_ok());

        // Reject insecure HTTP
        assert!(validate_trusted_github_url(
            "http://github.com/MenBoyBMN/TodoLite/releases/latest"
        )
        .is_err());
        // Reject untrusted domain
        assert!(validate_trusted_github_url("https://evil.example.com/TodoLite.exe").is_err());
        // Reject different GitHub repo
        assert!(validate_trusted_github_url(
            "https://github.com/OtherUser/OtherRepo/releases/download/v1/TodoLite.exe"
        )
        .is_err());
    }

    #[test]
    fn test_verify_downloaded_binary() {
        let temp_path =
            std::env::temp_dir().join(format!("todolite_bin_test_{}.exe", uuid::Uuid::new_v4()));
        let mut payload = vec![0u8; MIN_BINARY_BYTES as usize];
        payload[0] = b'M';
        payload[1] = b'Z';
        let valid_hash = hex::encode(Sha256::digest(&payload));

        std::fs::write(&temp_path, &payload).unwrap();
        assert!(verify_downloaded_binary(&temp_path, &valid_hash).is_ok());
        assert!(verify_downloaded_binary(&temp_path, &valid_hash.to_uppercase()).is_ok());
        assert!(verify_downloaded_binary(
            &temp_path,
            "0000000000000000000000000000000000000000000000000000000000000000"
        )
        .is_err());

        // Invalid PE magic bytes
        payload[0] = b'X';
        payload[1] = b'Y';
        let bad_pe_hash = hex::encode(Sha256::digest(&payload));
        std::fs::write(&temp_path, &payload).unwrap();
        assert!(verify_downloaded_binary(&temp_path, &bad_pe_hash).is_err());

        // Too small
        std::fs::write(&temp_path, b"MZtiny").unwrap();
        let tiny_hash = hex::encode(Sha256::digest(b"MZtiny"));
        assert!(verify_downloaded_binary(&temp_path, &tiny_hash).is_err());

        let _ = std::fs::remove_file(&temp_path);
    }
}
