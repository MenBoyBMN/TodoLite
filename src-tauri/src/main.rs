// Prevents additional console window on Windows in release
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod db;
mod tray;
mod updater;

use std::str::FromStr;
#[cfg(target_os = "windows")]
use winreg::{enums::*, RegKey};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut, ShortcutState};

use db::{DbState, NoteItem, ReorderItem, RoadmapItem, TabItem, TodoItem};
use serde::Serialize;
use tauri::{Emitter, Manager, State, WebviewUrl, WebviewWindow, WebviewWindowBuilder};

#[derive(Serialize, Clone)]
struct ThemeSyncPayload {
    theme: String,
    style: String,
}

// ----------------- TAB COMMANDS -----------------
#[tauri::command]
fn get_all_tabs(state: State<DbState>) -> Result<Vec<TabItem>, String> {
    state.get_all_tabs().map_err(|e| e.to_string())
}

#[tauri::command]
fn create_tab(name: String, state: State<DbState>) -> Result<TabItem, String> {
    state.create_tab(name).map_err(|e| e.to_string())
}

#[tauri::command]
fn update_tab(id: String, name: String, state: State<DbState>) -> Result<TabItem, String> {
    state.update_tab(id, name).map_err(|e| e.to_string())
}

#[tauri::command]
fn delete_tab(id: String, state: State<DbState>) -> Result<(), String> {
    state.delete_tab(id).map_err(|e| e.to_string())
}

#[tauri::command]
fn reorder_tabs(items: Vec<ReorderItem>, state: State<DbState>) -> Result<(), String> {
    state.reorder_tabs(items).map_err(|e| e.to_string())
}

// ----------------- TODO COMMANDS -----------------
#[tauri::command]
fn get_all_todos(state: State<DbState>) -> Result<Vec<TodoItem>, String> {
    state.get_all_todos().map_err(|e| e.to_string())
}

#[tauri::command]
fn create_todo(
    tab_id: String,
    text: String,
    priority: String,
    due_date: Option<String>,
    state: State<DbState>,
) -> Result<TodoItem, String> {
    state
        .create_todo(tab_id, text, priority, due_date)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn toggle_todo(id: String, state: State<DbState>) -> Result<TodoItem, String> {
    state.toggle_todo(id).map_err(|e| e.to_string())
}

#[tauri::command]
fn update_todo(id: String, text: String, state: State<DbState>) -> Result<TodoItem, String> {
    state.update_todo(id, text).map_err(|e| e.to_string())
}

#[tauri::command]
fn update_todo_deadline(
    id: String,
    due_date: Option<String>,
    state: State<DbState>,
) -> Result<TodoItem, String> {
    state.update_todo_deadline(id, due_date).map_err(|e| e.to_string())
}

#[tauri::command]
fn delete_todo(id: String, state: State<DbState>) -> Result<(), String> {
    state.delete_todo(id).map_err(|e| e.to_string())
}

#[tauri::command]
fn reorder_todos(items: Vec<ReorderItem>, state: State<DbState>) -> Result<(), String> {
    state.reorder_todos(items).map_err(|e| e.to_string())
}

#[tauri::command]
fn update_todo_priority(
    id: String,
    priority: String,
    state: State<DbState>,
) -> Result<TodoItem, String> {
    state.update_todo_priority(id, priority).map_err(|e| e.to_string())
}

#[tauri::command]
fn move_todo_to_tab(
    id: String,
    tab_id: String,
    state: State<DbState>,
) -> Result<TodoItem, String> {
    state.move_todo_to_tab(id, tab_id).map_err(|e| e.to_string())
}

// ----------------- NOTE TAB COMMANDS -----------------
#[tauri::command]
fn get_all_note_tabs(state: State<DbState>) -> Result<Vec<TabItem>, String> {
    state.get_all_note_tabs().map_err(|e| e.to_string())
}

#[tauri::command]
fn create_note_tab(name: String, state: State<DbState>) -> Result<TabItem, String> {
    state.create_note_tab(name).map_err(|e| e.to_string())
}

#[tauri::command]
fn update_note_tab(id: String, name: String, state: State<DbState>) -> Result<TabItem, String> {
    state.update_note_tab(id, name).map_err(|e| e.to_string())
}

#[tauri::command]
fn delete_note_tab(id: String, state: State<DbState>) -> Result<(), String> {
    state.delete_note_tab(id).map_err(|e| e.to_string())
}

#[tauri::command]
fn reorder_note_tabs(items: Vec<ReorderItem>, state: State<DbState>) -> Result<(), String> {
    state.reorder_note_tabs(items).map_err(|e| e.to_string())
}

// ----------------- NOTE COMMANDS -----------------
#[tauri::command]
fn get_all_notes(state: State<DbState>) -> Result<Vec<NoteItem>, String> {
    state.get_all_notes().map_err(|e| e.to_string())
}

#[tauri::command]
fn get_note_by_tab(tab_id: String, state: State<DbState>) -> Result<Option<NoteItem>, String> {
    state.get_note_by_tab(tab_id).map_err(|e| e.to_string())
}

#[tauri::command]
fn upsert_note(tab_id: String, content: String, state: State<DbState>) -> Result<NoteItem, String> {
    state.upsert_note(tab_id, content).map_err(|e| e.to_string())
}

// ----------------- ROADMAP COMMANDS -----------------
#[tauri::command]
fn get_all_roadmaps(state: State<DbState>) -> Result<Vec<RoadmapItem>, String> {
    state.get_all_roadmaps().map_err(|e| e.to_string())
}

#[tauri::command]
fn create_roadmap(
    title: String,
    kind: String,
    is_visible: i32,
    data_json: String,
    state: State<DbState>,
    app_handle: tauri::AppHandle,
) -> Result<RoadmapItem, String> {
    let item = state
        .create_roadmap(title, kind, is_visible, data_json)
        .map_err(|e| e.to_string())?;
    let _ = app_handle.emit("roadmaps_changed", ());
    Ok(item)
}

#[tauri::command]
fn update_roadmap_meta(
    id: String,
    title: String,
    is_visible: i32,
    state: State<DbState>,
    app_handle: tauri::AppHandle,
) -> Result<RoadmapItem, String> {
    let item = state
        .update_roadmap_meta(id, title, is_visible)
        .map_err(|e| e.to_string())?;
    let _ = app_handle.emit("roadmaps_changed", ());
    Ok(item)
}

#[tauri::command]
fn update_roadmap_data(
    id: String,
    data_json: String,
    state: State<DbState>,
    app_handle: tauri::AppHandle,
) -> Result<RoadmapItem, String> {
    let item = state
        .update_roadmap_data(id, data_json)
        .map_err(|e| e.to_string())?;
    let _ = app_handle.emit("roadmaps_changed", ());
    Ok(item)
}

#[tauri::command]
fn delete_roadmap(
    id: String,
    state: State<DbState>,
    app_handle: tauri::AppHandle,
) -> Result<(), String> {
    state.delete_roadmap(id).map_err(|e| e.to_string())?;
    let _ = app_handle.emit("roadmaps_changed", ());
    Ok(())
}

#[tauri::command]
fn reorder_roadmaps(
    items: Vec<ReorderItem>,
    state: State<DbState>,
    app_handle: tauri::AppHandle,
) -> Result<(), String> {
    state.reorder_roadmaps(items).map_err(|e| e.to_string())?;
    let _ = app_handle.emit("roadmaps_changed", ());
    Ok(())
}

#[tauri::command]
async fn open_roadmap_studio(
    roadmap_id: Option<String>,
    app_handle: tauri::AppHandle,
) -> Result<(), String> {
    if let Some(win) = app_handle.get_webview_window("roadmap-studio") {
        let _ = win.show();
        let _ = win.unminimize();
        let _ = win.set_focus();
        if let Some(ref rid) = roadmap_id {
            if !rid.trim().is_empty() {
                let _ = win.emit("roadmap_studio_select", rid.trim().to_string());
            }
        }
        if let Some(main_win) = app_handle.get_webview_window("main") {
            let _ = main_win.hide();
        }
        return Ok(());
    }

    let mut builder = WebviewWindowBuilder::new(
        &app_handle,
        "roadmap-studio",
        WebviewUrl::App("roadmap-studio.html".into()),
    )
    .title("TodoLite — Lộ Trình Studio")
    .inner_size(1160.0, 740.0)
    .min_inner_size(860.0, 560.0)
    .resizable(true)
    .maximizable(true)
    .decorations(true)
    .always_on_top(false)
    .center();

    if let Some(ref rid) = roadmap_id {
        let clean = rid.trim();
        if !clean.is_empty() {
            let escaped = clean.replace('\\', "\\\\").replace('"', "\\\"");
            builder = builder.initialization_script(&format!(
                "window.__INITIAL_ROADMAP_ID__ = \"{}\";",
                escaped
            ));
        }
    }

    let studio_win = builder.build().map_err(|e| e.to_string())?;

    // Restore the main TodoLite window when Roadmap Studio is closed
    let app_for_close = app_handle.clone();
    studio_win.on_window_event(move |event| {
        if let tauri::WindowEvent::CloseRequested { .. } = event {
            if let Some(main_win) = app_for_close.get_webview_window("main") {
                let _ = main_win.show();
                let _ = main_win.unminimize();
                let _ = main_win.set_focus();
            }
        }
    });

    // Hide the main window cleanly into the system tray while editing in Studio
    if let Some(main_win) = app_handle.get_webview_window("main") {
        let _ = main_win.hide();
    }

    Ok(())
}

#[tauri::command]
fn sync_theme_to_windows(
    theme: String,
    style: String,
    app_handle: tauri::AppHandle,
) -> Result<(), String> {
    let _ = app_handle.emit("app_theme_synced", ThemeSyncPayload { theme, style });
    Ok(())
}

// ----------------- WINDOW ACTIONS -----------------
#[tauri::command]
fn set_always_on_top(always_on_top: bool, window: WebviewWindow) -> Result<(), String> {
    window.set_always_on_top(always_on_top).map_err(|e| e.to_string())
}

#[tauri::command]
fn minimize_window(window: WebviewWindow) -> Result<(), String> {
    window.minimize().map_err(|e| e.to_string())
}

#[tauri::command]
fn hide_window(window: WebviewWindow) -> Result<(), String> {
    window.hide().map_err(|e| e.to_string())
}

#[tauri::command]
fn exit_app(app_handle: tauri::AppHandle) {
    app_handle.exit(0);
}

#[tauri::command]
fn register_global_toggle_shortcut(shortcut: String, app_handle: tauri::AppHandle) -> Result<(), String> {
    let _ = app_handle.global_shortcut().unregister_all();
    let s = shortcut.trim();
    if s.is_empty() {
        return Ok(());
    }
    let parsed = Shortcut::from_str(s).map_err(|e| format!("Invalid shortcut format: {:?}", e))?;
    app_handle.global_shortcut().register(parsed).map_err(|e| e.to_string())?;
    Ok(())
}

// ----------------- FILE & EXPORT ACTIONS -----------------
#[tauri::command]
fn get_default_export_directory() -> Result<String, String> {
    let base = std::env::var("USERPROFILE")
        .map(std::path::PathBuf::from)
        .unwrap_or_else(|_| std::env::current_dir().unwrap_or_default());
    let export_dir = base.join("Documents").join("TodoLite_Exports");
    if !export_dir.exists() {
        let _ = std::fs::create_dir_all(&export_dir);
    }
    Ok(export_dir.to_string_lossy().to_string())
}

#[tauri::command]
fn pick_export_directory(default_path: Option<String>) -> Result<Option<String>, String> {
    let mut dialog = rfd::FileDialog::new().set_title("Chọn thư mục xuất tệp TodoLite");
    if let Some(ref path) = default_path {
        if !path.trim().is_empty() {
            let p = std::path::Path::new(path);
            if p.exists() {
                dialog = dialog.set_directory(p);
            }
        }
    }
    let res = dialog.pick_folder();
    Ok(res.map(|p| p.to_string_lossy().to_string()))
}

fn validate_single_filename(filename: &str) -> Result<String, String> {
    let trimmed = filename.trim();
    if trimmed.is_empty() || trimmed == "." || trimmed == ".." {
        return Err("Tên tệp không hợp lệ.".to_string());
    }
    if trimmed.contains('/') || trimmed.contains('\\') || trimmed.contains(':') || trimmed.contains('\0') {
        return Err("Tên tệp không được chứa ký tự đường dẫn.".to_string());
    }
    let path = std::path::Path::new(trimmed);
    let mut comps = path.components();
    match (comps.next(), comps.next()) {
        (Some(std::path::Component::Normal(_)), None) => Ok(trimmed.to_string()),
        _ => Err("Tên tệp không hợp lệ.".to_string()),
    }
}

#[tauri::command]
fn detect_google_drive_directory() -> Result<Option<String>, String> {
    #[cfg(target_os = "windows")]
    {
        let drive_letters = [
            'G', 'H', 'I', 'J', 'D', 'E', 'F', 'K', 'L', 'M', 'N', 'O', 'P',
            'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
        ];
        let folder_names = ["My Drive", "Drive của tôi"];
        for letter in drive_letters {
            for folder in folder_names {
                let candidate = std::path::PathBuf::from(format!("{}:\\{}", letter, folder));
                if candidate.is_dir() {
                    return Ok(Some(candidate.to_string_lossy().to_string()));
                }
            }
        }
    }

    if let Ok(profile) = std::env::var("USERPROFILE") {
        let base = std::path::PathBuf::from(profile);
        for folder in ["Google Drive", "My Drive", "Drive của tôi"] {
            let candidate = base.join(folder);
            if candidate.is_dir() {
                return Ok(Some(candidate.to_string_lossy().to_string()));
            }
        }
    }

    Ok(None)
}

#[tauri::command]
fn check_directory_exists(directory: String) -> Result<bool, String> {
    let trimmed = directory.trim();
    if trimmed.is_empty() {
        return Ok(false);
    }
    Ok(std::path::Path::new(trimmed).is_dir())
}

#[tauri::command]
fn ensure_export_subdirectory(directory: String, folder_name: String) -> Result<String, String> {
    let clean_folder = validate_single_filename(&folder_name)?;
    let parent_path = std::path::Path::new(directory.trim());
    if !parent_path.is_dir() {
        return Err("Thư mục đồng bộ gốc không tồn tại.".to_string());
    }
    let sub_path = parent_path.join(&clean_folder);
    if !sub_path.exists() {
        std::fs::create_dir_all(&sub_path).map_err(|e| e.to_string())?;
    }
    Ok(sub_path.to_string_lossy().to_string())
}

#[tauri::command]
fn resolve_existing_subdirectory(directory: String, folder_name: String) -> Result<Option<String>, String> {
    let clean_folder = validate_single_filename(&folder_name)?;
    let trimmed_dir = directory.trim();
    if trimmed_dir.is_empty() {
        return Ok(None);
    }
    let sub_path = std::path::Path::new(trimmed_dir).join(&clean_folder);
    if sub_path.is_dir() {
        return Ok(Some(sub_path.to_string_lossy().to_string()));
    }
    Ok(None)
}

#[tauri::command]
fn remove_empty_directory(directory: String, folder_name: String) -> Result<bool, String> {
    let clean_folder = validate_single_filename(&folder_name)?;
    let trimmed_dir = directory.trim();
    if trimmed_dir.is_empty() {
        return Ok(false);
    }
    let sub_path = std::path::Path::new(trimmed_dir).join(&clean_folder);
    if sub_path.is_dir() {
        match std::fs::remove_dir(&sub_path) {
            Ok(_) => return Ok(true),
            Err(_) => return Ok(false),
        }
    }
    Ok(false)
}

#[tauri::command]
fn save_exported_file(
    directory: String,
    filename: String,
    content: String,
) -> Result<String, String> {
    let clean_name = validate_single_filename(&filename)?;
    let dir_path = std::path::Path::new(directory.trim());
    if !dir_path.exists() {
        std::fs::create_dir_all(dir_path).map_err(|e| e.to_string())?;
    }
    let full_path = dir_path.join(&clean_name);
    std::fs::write(&full_path, content.as_bytes()).map_err(|e| e.to_string())?;
    Ok(full_path.to_string_lossy().to_string())
}

#[tauri::command]
fn save_exported_binary_file(
    directory: String,
    filename: String,
    content_base64: String,
) -> Result<String, String> {
    let clean_name = validate_single_filename(&filename)?;
    let dir_path = std::path::Path::new(directory.trim());
    if !dir_path.exists() {
        std::fs::create_dir_all(dir_path).map_err(|e| e.to_string())?;
    }
    let bytes = decode_base64(&content_base64)?;
    let full_path = dir_path.join(&clean_name);
    std::fs::write(&full_path, bytes).map_err(|e| e.to_string())?;
    Ok(full_path.to_string_lossy().to_string())
}

#[tauri::command]
fn delete_exported_file(directory: String, filename: String) -> Result<bool, String> {
    let clean_name = validate_single_filename(&filename)?;
    let trimmed_dir = directory.trim();
    if trimmed_dir.is_empty() {
        return Ok(false);
    }
    let full_path = std::path::Path::new(trimmed_dir).join(&clean_name);
    if full_path.is_file() {
        std::fs::remove_file(&full_path).map_err(|e| e.to_string())?;
        return Ok(true);
    }
    Ok(false)
}

#[tauri::command]
fn open_export_directory(directory: String) -> Result<(), String> {
    let path = std::path::Path::new(&directory);
    if !path.exists() {
        let _ = std::fs::create_dir_all(path);
    }
    std::process::Command::new("explorer")
        .arg(&directory)
        .spawn()
        .map_err(|e| e.to_string())?;
    Ok(())
}

fn decode_base64(input: &str) -> Result<Vec<u8>, String> {
    let trimmed = input.trim();
    let payload = if let Some(pos) = trimmed.find("base64,") {
        &trimmed[pos + 7..]
    } else {
        trimmed
    };

    let mut clean: Vec<u8> = Vec::with_capacity(payload.len());
    for b in payload.bytes() {
        if !b.is_ascii_whitespace() {
            clean.push(b);
        }
    }

    if clean.len() % 4 != 0 {
        return Err("Dữ liệu Base64 không hợp lệ (độ dài không chia hết cho 4)".to_string());
    }
    if clean.is_empty() {
        return Ok(Vec::new());
    }

    let decode_char = |c: u8| -> Result<u8, String> {
        match c {
            b'A'..=b'Z' => Ok(c - b'A'),
            b'a'..=b'z' => Ok(c - b'a' + 26),
            b'0'..=b'9' => Ok(c - b'0' + 52),
            b'+' => Ok(62),
            b'/' => Ok(63),
            _ => Err(format!("Ký tự Base64 không hợp lệ: {}", c as char)),
        }
    };

    let mut out = Vec::with_capacity((clean.len() / 4) * 3);
    for (idx, chunk) in clean.chunks_exact(4).enumerate() {
        let is_last = idx + 1 == clean.len() / 4;
        if chunk[0] == b'=' || chunk[1] == b'=' {
            return Err("Định dạng padding Base64 không hợp lệ".to_string());
        }
        let v0 = decode_char(chunk[0])?;
        let v1 = decode_char(chunk[1])?;

        if chunk[2] == b'=' {
            if !is_last || chunk[3] != b'=' {
                return Err("Định dạng padding Base64 không hợp lệ".to_string());
            }
            out.push((v0 << 2) | (v1 >> 4));
        } else if chunk[3] == b'=' {
            if !is_last {
                return Err("Định dạng padding Base64 không hợp lệ".to_string());
            }
            let v2 = decode_char(chunk[2])?;
            out.push((v0 << 2) | (v1 >> 4));
            out.push((v1 << 4) | (v2 >> 2));
        } else {
            let v2 = decode_char(chunk[2])?;
            let v3 = decode_char(chunk[3])?;
            out.push((v0 << 2) | (v1 >> 4));
            out.push((v1 << 4) | (v2 >> 2));
            out.push((v2 << 6) | v3);
        }
    }

    Ok(out)
}

#[tauri::command]
fn save_file_with_dialog(
    default_name: String,
    filter_name: String,
    extensions: Vec<String>,
    content_text: Option<String>,
    content_base64: Option<String>,
) -> Result<Option<String>, String> {
    let mut dialog = rfd::FileDialog::new()
        .set_title("Lưu tệp Lộ Trình — TodoLite")
        .set_file_name(&default_name);

    let clean_exts: Vec<String> = extensions
        .iter()
        .map(|s| s.trim().trim_start_matches('.').to_string())
        .filter(|s| !s.is_empty())
        .collect();
    if !clean_exts.is_empty() {
        let ext_refs: Vec<&str> = clean_exts.iter().map(|s| s.as_str()).collect();
        let label = if filter_name.trim().is_empty() {
            "Tệp tin"
        } else {
            filter_name.trim()
        };
        dialog = dialog.add_filter(label, &ext_refs);
    }

    let Some(path) = dialog.save_file() else {
        return Ok(None);
    };

    if let Some(b64) = content_base64 {
        let bytes = decode_base64(&b64)?;
        std::fs::write(&path, bytes).map_err(|e| e.to_string())?;
    } else {
        let text = content_text.unwrap_or_default();
        std::fs::write(&path, text.as_bytes()).map_err(|e| e.to_string())?;
    }

    Ok(Some(path.to_string_lossy().to_string()))
}

#[tauri::command]
fn open_file_with_dialog(
    title: String,
    filter_name: String,
    extensions: Vec<String>,
) -> Result<Option<String>, String> {
    let dialog_title = if title.trim().is_empty() {
        "Chọn tệp Lộ Trình"
    } else {
        title.trim()
    };
    let mut dialog = rfd::FileDialog::new().set_title(dialog_title);

    let clean_exts: Vec<String> = extensions
        .iter()
        .map(|s| s.trim().trim_start_matches('.').to_string())
        .filter(|s| !s.is_empty())
        .collect();
    if !clean_exts.is_empty() {
        let ext_refs: Vec<&str> = clean_exts.iter().map(|s| s.as_str()).collect();
        let label = if filter_name.trim().is_empty() {
            "Tệp tin"
        } else {
            filter_name.trim()
        };
        dialog = dialog.add_filter(label, &ext_refs);
    }

    let Some(path) = dialog.pick_file() else {
        return Ok(None);
    };

    let content = std::fs::read_to_string(&path).map_err(|e| format!("Không thể đọc tệp UTF-8: {}", e))?;
    Ok(Some(content))
}

#[tauri::command]
fn reset_database(state: State<DbState>, app_handle: tauri::AppHandle) -> Result<(), String> {
    state.reset_database().map_err(|e| e.to_string())?;
    let _ = app_handle.emit("roadmaps_changed", ());
    Ok(())
}

#[tauri::command]
fn restore_backup(
    tabs: Vec<TabItem>,
    todos: Vec<TodoItem>,
    note_tabs: Vec<TabItem>,
    notes: Vec<NoteItem>,
    roadmaps: Option<Vec<RoadmapItem>>,
    state: State<DbState>,
    app_handle: tauri::AppHandle,
) -> Result<(), String> {
    state
        .restore_backup(tabs, todos, note_tabs, notes, roadmaps.unwrap_or_default())
        .map_err(|e| e.to_string())?;
    let _ = app_handle.emit("roadmaps_changed", ());
    Ok(())
}

const AUTOSTART_ARG: &str = "--autostart";

fn build_autostart_command(exe_path: &str) -> String {
    let clean = exe_path.strip_prefix(r"\\?\").unwrap_or(exe_path);
    format!("\"{}\" {}", clean, AUTOSTART_ARG)
}

fn is_autostart_args(args: &[String]) -> bool {
    args.iter().any(|arg| arg == AUTOSTART_ARG)
}

// ----------------- AUTOSTART ACTIONS -----------------
#[tauri::command]
fn get_autostart() -> Result<bool, String> {
    #[cfg(target_os = "windows")]
    {
        let hkcu = RegKey::predef(HKEY_CURRENT_USER);
        let path = r"Software\Microsoft\Windows\CurrentVersion\Run";
        if let Ok(run_key) = hkcu.open_subkey(path) {
            let val: Result<String, _> = run_key.get_value("TodoLite");
            if let Ok(cmd) = val {
                return Ok(!cmd.trim().is_empty());
            }
        }
        Ok(false)
    }
    #[cfg(not(target_os = "windows"))]
    {
        Ok(false)
    }
}

#[tauri::command]
fn set_autostart(enable: bool) -> Result<bool, String> {
    #[cfg(target_os = "windows")]
    {
        let hkcu = RegKey::predef(HKEY_CURRENT_USER);
        let path = r"Software\Microsoft\Windows\CurrentVersion\Run";
        let (run_key, _) = hkcu
            .create_subkey(path)
            .map_err(|e| format!("Failed to access Windows Run registry key: {}", e))?;

        if enable {
            let current_exe = std::env::current_exe()
                .map_err(|e| format!("Failed to get current executable path: {}", e))?;
            let exe_str = current_exe.to_string_lossy();
            let quoted_cmd = build_autostart_command(&exe_str);
            run_key
                .set_value("TodoLite", &quoted_cmd)
                .map_err(|e| format!("Failed to write autostart registry entry: {}", e))?;
            Ok(true)
        } else {
            match run_key.delete_value("TodoLite") {
                Ok(_) => Ok(false),
                Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(false),
                Err(e) => Err(format!("Failed to delete autostart registry entry: {}", e)),
            }
        }
    }
    #[cfg(not(target_os = "windows"))]
    {
        Ok(false)
    }
}

fn main() {
    updater::handle_post_update_wait_and_cleanup();

    let db = DbState::new().expect("Failed to initialize SQLite database");

    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, args, _cwd| {
            let is_wait_restart = args.iter().any(|arg| arg == updater::WAIT_OLD_EXIT_ARG);
            if !is_autostart_args(&args) && !is_wait_restart {
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.show();
                    let _ = window.unminimize();
                    let _ = window.set_focus();
                }
            }
        }))
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, _shortcut, event| {
                    if event.state() == ShortcutState::Pressed {
                        if let Some(window) = app.get_webview_window("main") {
                            let is_visible = window.is_visible().unwrap_or(false);
                            let is_minimized = window.is_minimized().unwrap_or(false);
                            if is_visible && !is_minimized {
                                let _ = window.hide();
                            } else {
                                let _ = window.show();
                                let _ = window.unminimize();
                                let _ = window.set_focus();
                            }
                        }
                    }
                })
                .build(),
        )
        .manage(db)
        .setup(|app| {
            let app_handle = app.handle().clone();
            tray::setup_tray(&app_handle)?;

            let args: Vec<String> = std::env::args().collect();
            if !is_autostart_args(&args) {
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.show();
                    let _ = window.unminimize();
                    let _ = window.set_focus();
                }
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_all_tabs,
            create_tab,
            update_tab,
            delete_tab,
            reorder_tabs,
            get_all_todos,
            create_todo,
            toggle_todo,
            update_todo,
            update_todo_priority,
            update_todo_deadline,
            move_todo_to_tab,
            delete_todo,
            reorder_todos,
            get_all_note_tabs,
            create_note_tab,
            update_note_tab,
            delete_note_tab,
            reorder_note_tabs,
            get_all_notes,
            get_note_by_tab,
            upsert_note,
            get_all_roadmaps,
            create_roadmap,
            update_roadmap_meta,
            update_roadmap_data,
            delete_roadmap,
            reorder_roadmaps,
            open_roadmap_studio,
            sync_theme_to_windows,
            set_always_on_top,
            minimize_window,
            hide_window,
            exit_app,
            register_global_toggle_shortcut,
            get_default_export_directory,
            detect_google_drive_directory,
            check_directory_exists,
            ensure_export_subdirectory,
            resolve_existing_subdirectory,
            remove_empty_directory,
            pick_export_directory,
            save_exported_file,
            save_exported_binary_file,
            delete_exported_file,
            open_export_directory,
            save_file_with_dialog,
            open_file_with_dialog,
            reset_database,
            restore_backup,
            get_autostart,
            set_autostart,
            updater::get_app_version,
            updater::check_for_updates,
            updater::download_and_apply_update,
            updater::open_external_url,
        ])
        .run(tauri::generate_context!())
        .expect("error while running TodoLite application");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_decode_base64() {
        assert_eq!(decode_base64("SGVsbG8=").unwrap(), b"Hello");
        assert_eq!(decode_base64("SGVsbG8h").unwrap(), b"Hello!");
        assert_eq!(decode_base64("TWE=").unwrap(), b"Ma");
        assert_eq!(decode_base64("data:image/png;base64,iVBORw0K").unwrap(), vec![0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A]);
        assert!(decode_base64("abc").is_err());
        assert!(decode_base64("SGVs*G8=").is_err());
    }

    #[test]
    fn test_shortcut_parsing() {
        assert!(Shortcut::from_str("Alt+Space").is_ok(), "Alt+Space should parse");
        assert!(Shortcut::from_str("Ctrl+Shift+T").is_ok(), "Ctrl+Shift+T should parse");
        assert!(Shortcut::from_str("Control+Shift+T").is_ok(), "Control+Shift+T should parse");
        assert!(Shortcut::from_str("Alt+1").is_ok(), "Alt+1 should parse");
        assert!(Shortcut::from_str("F11").is_ok(), "F11 should parse");
    }

    #[test]
    fn test_autostart_query() {
        let res = get_autostart();
        assert!(res.is_ok(), "get_autostart should execute without error");
    }

    #[test]
    fn test_autostart_command_and_args() {
        assert_eq!(
            build_autostart_command(r"\\?\D:\Apps\TodoLite.exe"),
            "\"D:\\Apps\\TodoLite.exe\" --autostart"
        );
        assert_eq!(
            build_autostart_command(r"D:\Apps\TodoLite.exe"),
            "\"D:\\Apps\\TodoLite.exe\" --autostart"
        );
        assert!(is_autostart_args(&[
            "TodoLite.exe".to_string(),
            "--autostart".to_string()
        ]));
        assert!(!is_autostart_args(&["TodoLite.exe".to_string()]));
    }

    #[test]
    fn test_autostart_toggle() {
        let initial = get_autostart().unwrap_or(false);
        // Test enabling
        let set_res = set_autostart(true);
        assert!(set_res.is_ok(), "Setting autostart to true should succeed");
        assert_eq!(get_autostart().unwrap(), true, "Autostart should now be true");

        // Test disabling
        let unset_res = set_autostart(false);
        assert!(unset_res.is_ok(), "Setting autostart to false should succeed");
        assert_eq!(get_autostart().unwrap(), false, "Autostart should now be false");

        // Restore initial state
        let _ = set_autostart(initial);
    }

    #[test]
    fn test_validate_single_filename() {
        assert_eq!(
            validate_single_filename("lo-trinh-2027.drawio").unwrap(),
            "lo-trinh-2027.drawio"
        );
        assert!(validate_single_filename("").is_err());
        assert!(validate_single_filename("..").is_err());
        assert!(validate_single_filename("../evil.txt").is_err());
        assert!(validate_single_filename("sub/file.txt").is_err());
        assert!(validate_single_filename("sub\\file.txt").is_err());
    }

    #[test]
    fn test_save_and_delete_exported_binary_file() {
        let temp_dir = std::env::temp_dir().join(format!("todolite_test_{}", uuid::Uuid::new_v4()));
        let dir_str = temp_dir.to_string_lossy().to_string();

        let saved = save_exported_binary_file(
            dir_str.clone(),
            "sample.png".to_string(),
            "data:image/png;base64,SGVsbG8=".to_string(),
        )
        .unwrap();
        assert!(std::path::Path::new(&saved).is_file());
        assert_eq!(std::fs::read(&saved).unwrap(), b"Hello");
        assert!(check_directory_exists(dir_str.clone()).unwrap());

        assert_eq!(
            delete_exported_file(dir_str.clone(), "sample.png".to_string()).unwrap(),
            true
        );
        assert!(!std::path::Path::new(&saved).exists());
        assert_eq!(
            delete_exported_file(dir_str.clone(), "missing.png".to_string()).unwrap(),
            false
        );

        let _ = std::fs::remove_dir_all(&temp_dir);
        assert_eq!(check_directory_exists(dir_str).unwrap(), false);
    }

    #[test]
    fn test_ensure_and_remove_export_subdirectory() {
        let temp_dir = std::env::temp_dir().join(format!("todolite_sub_{}", uuid::Uuid::new_v4()));
        std::fs::create_dir_all(&temp_dir).unwrap();
        let dir_str = temp_dir.to_string_lossy().to_string();

        let sub = ensure_export_subdirectory(dir_str.clone(), "Lộ trình Năm 2027".to_string()).unwrap();
        assert!(std::path::Path::new(&sub).is_dir());

        // Non-empty directory should NOT be removed by remove_empty_directory
        let _ = save_exported_file(sub.clone(), "note.txt".to_string(), "hi".to_string()).unwrap();
        assert_eq!(
            remove_empty_directory(dir_str.clone(), "Lộ trình Năm 2027".to_string()).unwrap(),
            false
        );
        assert!(std::path::Path::new(&sub).is_dir());

        // After deleting the file, the empty directory is removed
        assert_eq!(delete_exported_file(sub.clone(), "note.txt".to_string()).unwrap(), true);
        assert_eq!(
            remove_empty_directory(dir_str.clone(), "Lộ trình Năm 2027".to_string()).unwrap(),
            true
        );
        assert!(!std::path::Path::new(&sub).exists());

        let _ = std::fs::remove_dir_all(&temp_dir);
    }
}
