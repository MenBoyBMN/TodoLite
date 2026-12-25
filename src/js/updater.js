/**
 * TodoLite - Portable GitHub Releases Auto-Update Manager
 * Handles silent startup + 6-hour periodic checks (with ETag caching),
 * slim banner notification, Settings -> Cập nhật tab, detail modal,
 * safe Markdown release notes rendering, and live download progress.
 */

import { Bridge } from './bridge.js';
import { showToast } from './app.js';

const CHECK_DELAY_MS = 5000;
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 hours
const GITHUB_RELEASES_URL = 'https://github.com/MenBoyBMN/TodoLite/releases';

const STORAGE_KEYS = {
  etag: 'todolite_update_etag',
  skippedVersion: 'todolite_skipped_update_version',
  lastCheck: 'todolite_last_update_check',
  cachedRelease: 'todolite_last_update_cache',
  lastSeenVersion: 'todolite_last_seen_version'
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatInlineMarkdown(escapedLine) {
  return escapedLine
    .replace(/`([^`]+)`/g, '<code class="rm-note-code">$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}

export function renderReleaseNotesHtml(markdown) {
  const raw = String(markdown || '').trim();
  if (!raw) {
    return '<p class="rm-note-p">Không có ghi chú phát hành chi tiết cho phiên bản này.</p>';
  }

  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let inList = false;

  const closeList = () => {
    if (inList) {
      out.push('</ul>');
      inList = false;
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      closeList();
      continue;
    }

    const headingMatch = trimmed.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      closeList();
      out.push(`<div class="rm-note-heading">${formatInlineMarkdown(escapeHtml(headingMatch[1]))}</div>`);
      continue;
    }

    const bulletMatch = trimmed.match(/^[-*]\s+(.+)$/);
    if (bulletMatch) {
      if (!inList) {
        out.push('<ul class="rm-note-list">');
        inList = true;
      }
      out.push(`<li>${formatInlineMarkdown(escapeHtml(bulletMatch[1]))}</li>`);
      continue;
    }

    closeList();
    out.push(`<p class="rm-note-p">${formatInlineMarkdown(escapeHtml(trimmed))}</p>`);
  }

  closeList();
  return out.join('');
}

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDateVi(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch {
    return '';
  }
}

function formatTimeVi(isoOrMs) {
  if (!isoOrMs) return '';
  try {
    const d = new Date(isoOrMs);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit'
    });
  } catch {
    return '';
  }
}

function compareSemverBasic(a, b) {
  const parse = (v) => String(v || '').trim().replace(/^[vV]/, '').split('-')[0].split('.').map(n => parseInt(n, 10) || 0);
  const pa = parse(a);
  const pb = parse(b);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  }
  return 0;
}

export class UpdateManager {
  constructor(options = {}) {
    this.settingsManager = options.settingsManager || null;
    this.noteManager = options.noteManager || null;

    this.currentVersion = '4.0.0';
    this.availableUpdate = null;
    this.isChecking = false;
    this.isUpdating = false;
    this.bannerDismissedForVersion = null;
    this.startupTimer = null;
    this.intervalTimer = null;
    this.lastStatus = 'idle'; // 'idle' | 'checking' | 'up_to_date' | 'update_available' | 'error'
    this.lastError = '';

    // DOM Elements
    this.settingsDot = document.getElementById('settings-update-dot');
    this.navDot = document.getElementById('settings-nav-update-dot');
    this.versionFooterTag = document.getElementById('settings-version-tag');

    // Banner
    this.banner = document.getElementById('update-banner');
    this.bannerText = document.getElementById('update-banner-text');
    this.btnBannerOpen = document.getElementById('btn-update-banner-open');
    this.btnBannerDismiss = document.getElementById('btn-update-banner-dismiss');

    // Settings tab elements
    this.elCurrentVer = document.getElementById('update-current-version');
    this.elStatusPill = document.getElementById('update-status-pill');
    this.elStatusDetail = document.getElementById('update-status-detail');
    this.btnCheckNow = document.getElementById('btn-check-updates-now');
    this.btnOpenModalFromSettings = document.getElementById('btn-open-update-modal-from-settings');
    this.btnOpenGithub = document.getElementById('btn-open-github-releases');
    this.notesPreviewCard = document.getElementById('settings-update-notes-card');
    this.notesPreviewTitle = document.getElementById('settings-update-notes-title');
    this.notesPreviewBody = document.getElementById('settings-update-notes-body');

    // Modal elements
    this.modalBackdrop = document.getElementById('update-modal-backdrop');
    this.btnCloseModal = document.getElementById('btn-close-update-modal');
    this.elModalFromVer = document.getElementById('update-modal-from-ver');
    this.elModalToVer = document.getElementById('update-modal-to-ver');
    this.elModalMeta = document.getElementById('update-modal-meta');
    this.elVerifyRow = document.getElementById('update-verify-row');
    this.elVerifyText = document.getElementById('update-verify-text');
    this.elModalNotes = document.getElementById('update-modal-notes');
    this.elProgressBox = document.getElementById('update-modal-progress');
    this.elProgressStage = document.getElementById('update-progress-stage');
    this.elProgressPercent = document.getElementById('update-progress-percent');
    this.elProgressFill = document.getElementById('update-progress-fill');
    this.elProgressBytes = document.getElementById('update-progress-bytes');
    this.elErrorBox = document.getElementById('update-modal-error');
    this.elErrorText = document.getElementById('update-error-text');
    this.btnManualDownload = document.getElementById('btn-update-manual-download');
    this.btnSkipVersion = document.getElementById('btn-update-skip-version');
    this.btnLater = document.getElementById('btn-update-later');
    this.btnInstallNow = document.getElementById('btn-update-install-now');

    this.init();
  }

  async init() {
    try {
      const ver = await Bridge.getAppVersion();
      if (ver) this.currentVersion = String(ver).trim();
    } catch (_) {}

    this.syncVersionLabels();
    this.checkPostUpgradeToast();
    this.restoreCachedUpdate();
    this.bindEvents();
    this.listenProgressEvent();
    this.renderSettingsStatus();

    if (this.isAutoCheckEnabled()) {
      this.scheduleAutoChecks();
    }
  }

  isAutoCheckEnabled() {
    if (!this.settingsManager?.settings) return true;
    return this.settingsManager.settings.autoCheckUpdates !== false;
  }

  onAutoCheckSettingChanged(enabled) {
    this.clearTimers();
    if (enabled) {
      this.scheduleAutoChecks();
    }
  }

  clearTimers() {
    if (this.startupTimer) {
      clearTimeout(this.startupTimer);
      this.startupTimer = null;
    }
    if (this.intervalTimer) {
      clearInterval(this.intervalTimer);
      this.intervalTimer = null;
    }
  }

  scheduleAutoChecks() {
    this.clearTimers();
    this.startupTimer = setTimeout(() => {
      this.checkForUpdates({ manual: false });
    }, CHECK_DELAY_MS);
    this.intervalTimer = setInterval(() => {
      if (this.isAutoCheckEnabled()) {
        this.checkForUpdates({ manual: false });
      }
    }, CHECK_INTERVAL_MS);
  }

  checkPostUpgradeToast() {
    try {
      const lastSeen = localStorage.getItem(STORAGE_KEYS.lastSeenVersion);
      if (lastSeen && lastSeen !== this.currentVersion) {
        if (compareSemverBasic(this.currentVersion, lastSeen) > 0) {
          setTimeout(() => {
            showToast(`Đã cập nhật TodoLite lên phiên bản v${this.currentVersion}`, 'info');
          }, 800);
        }
        localStorage.removeItem(STORAGE_KEYS.cachedRelease);
        localStorage.removeItem(STORAGE_KEYS.etag);
      }
      localStorage.setItem(STORAGE_KEYS.lastSeenVersion, this.currentVersion);
    } catch (_) {}
  }

  restoreCachedUpdate() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.cachedRelease);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        parsed.latest_version &&
        compareSemverBasic(parsed.latest_version, this.currentVersion) > 0
      ) {
        this.availableUpdate = parsed;
        this.lastStatus = 'update_available';
        this.setUpdateDots(true);
        const skipped = localStorage.getItem(STORAGE_KEYS.skippedVersion);
        if (skipped !== parsed.latest_version) {
          this.showBanner(parsed);
        }
      } else {
        localStorage.removeItem(STORAGE_KEYS.cachedRelease);
      }
    } catch (_) {}
  }

  syncVersionLabels() {
    if (this.versionFooterTag) {
      this.versionFooterTag.textContent = `TodoLite v${this.currentVersion}`;
    }
    if (this.elCurrentVer) {
      this.elCurrentVer.textContent = `v${this.currentVersion}`;
    }
  }

  setUpdateDots(visible) {
    this.settingsDot?.classList.toggle('visible', Boolean(visible));
    this.navDot?.classList.toggle('visible', Boolean(visible));
  }

  showBanner(info) {
    if (!this.banner || !info) return;
    if (this.bannerText) {
      const safeVer = escapeHtml(info.latest_version || info.tag_name || '');
      this.bannerText.innerHTML = `Có bản mới <strong>v${safeVer}</strong> sẵn sàng cập nhật`;
    }
    this.banner.classList.add('is-visible');
  }

  hideBanner() {
    this.banner?.classList.remove('is-visible');
  }

  bindEvents() {
    this.btnBannerOpen?.addEventListener('click', () => {
      if (this.availableUpdate) {
        this.openUpdateModal();
      }
    });

    this.btnBannerDismiss?.addEventListener('click', () => {
      if (this.availableUpdate?.latest_version) {
        this.bannerDismissedForVersion = this.availableUpdate.latest_version;
      }
      this.hideBanner();
    });

    this.btnCheckNow?.addEventListener('click', () => {
      this.checkForUpdates({ manual: true });
    });

    this.btnOpenModalFromSettings?.addEventListener('click', () => {
      if (this.availableUpdate) {
        this.openUpdateModal();
      }
    });

    this.btnOpenGithub?.addEventListener('click', () => {
      this.openExternal(this.availableUpdate?.release_url || GITHUB_RELEASES_URL);
    });

    this.btnCloseModal?.addEventListener('click', () => {
      if (!this.isUpdating) this.closeUpdateModal();
    });

    this.btnLater?.addEventListener('click', () => {
      if (!this.isUpdating) this.closeUpdateModal();
    });

    this.btnSkipVersion?.addEventListener('click', () => {
      if (this.isUpdating) return;
      const ver = this.availableUpdate?.latest_version;
      if (ver) {
        localStorage.setItem(STORAGE_KEYS.skippedVersion, ver);
        this.bannerDismissedForVersion = ver;
      }
      this.hideBanner();
      this.closeUpdateModal();
      showToast(`Đã bỏ qua nhắc nhở cho bản v${ver || ''}`, 'info');
    });

    this.btnInstallNow?.addEventListener('click', () => {
      this.startUpdate();
    });

    this.btnManualDownload?.addEventListener('click', () => {
      this.openExternal(this.availableUpdate?.release_url || GITHUB_RELEASES_URL);
    });

    this.modalBackdrop?.addEventListener('click', (e) => {
      if (e.target === this.modalBackdrop && !this.isUpdating) {
        this.closeUpdateModal();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.modalBackdrop?.classList.contains('open') && !this.isUpdating) {
        this.closeUpdateModal();
      }
    });
  }

  listenProgressEvent() {
    if (typeof window === 'undefined') return;
    const listenEvent = window.__TAURI__?.event?.listen || window.__TAURI_INTERNALS__?.listen;
    if (typeof listenEvent !== 'function') return;

    listenEvent('update_progress', (event) => {
      const payload = event?.payload;
      if (!payload) return;
      this.renderProgress(payload);
    });
  }

  renderProgress({ stage, downloaded = 0, total = 0, percent = 0 }) {
    if (!this.elProgressBox) return;
    this.elProgressBox.classList.add('is-visible');

    const stageLabels = {
      checksum: 'Đang tải mã kiểm tra SHA-256...',
      downloading: 'Đang tải bản cập nhật...',
      verifying: 'Đang xác thực toàn vẹn tệp...',
      applying: 'Đang thay thế & khởi động lại...'
    };
    if (this.elProgressStage) {
      this.elProgressStage.textContent = stageLabels[stage] || 'Đang xử lý cập nhật...';
    }
    const clamped = Math.max(0, Math.min(100, Number(percent) || 0));
    if (this.elProgressPercent) {
      this.elProgressPercent.textContent = `${Math.round(clamped)}%`;
    }
    if (this.elProgressFill) {
      this.elProgressFill.style.width = `${clamped}%`;
    }
    if (this.elProgressBytes) {
      if (stage === 'downloading' && total > 0) {
        this.elProgressBytes.textContent = `${formatBytes(downloaded)} / ${formatBytes(total)}`;
      } else if (stage === 'downloading' && downloaded > 0) {
        this.elProgressBytes.textContent = `${formatBytes(downloaded)}`;
      } else if (stage === 'verifying') {
        this.elProgressBytes.textContent = 'Kiểm tra chữ ký PE & SHA-256...';
      } else if (stage === 'applying') {
        this.elProgressBytes.textContent = 'TodoLite sẽ tự mở lại sau giây lát';
      } else {
        this.elProgressBytes.textContent = 'Kết nối tới GitHub Releases...';
      }
    }
  }

  async openExternal(url) {
    try {
      await Bridge.openExternalUrl(url || GITHUB_RELEASES_URL);
    } catch (err) {
      showToast('Không thể mở trình duyệt: ' + (err?.message || err), 'error');
    }
  }

  async checkForUpdates({ manual = false } = {}) {
    if (this.isChecking || this.isUpdating) return;
    this.isChecking = true;
    this.lastStatus = 'checking';
    this.lastError = '';
    this.renderSettingsStatus();

    const etag = manual ? null : localStorage.getItem(STORAGE_KEYS.etag);

    try {
      const result = await Bridge.checkForUpdates(etag);
      localStorage.setItem(STORAGE_KEYS.lastCheck, new Date().toISOString());
      if (result?.etag) {
        localStorage.setItem(STORAGE_KEYS.etag, result.etag);
      }

      if (result?.status === 'not_modified') {
        if (this.availableUpdate && compareSemverBasic(this.availableUpdate.latest_version, this.currentVersion) > 0) {
          this.lastStatus = 'update_available';
          this.setUpdateDots(true);
        } else {
          this.lastStatus = 'up_to_date';
          this.availableUpdate = null;
          this.setUpdateDots(false);
          this.hideBanner();
        }
        return;
      }

      if (result?.status === 'update_available') {
        this.availableUpdate = result;
        this.lastStatus = 'update_available';
        localStorage.setItem(STORAGE_KEYS.cachedRelease, JSON.stringify(result));
        this.setUpdateDots(true);

        const skipped = localStorage.getItem(STORAGE_KEYS.skippedVersion);
        const dismissed = this.bannerDismissedForVersion === result.latest_version;
        if (manual || (skipped !== result.latest_version && !dismissed)) {
          this.showBanner(result);
        }
        if (manual) {
          showToast(`Phát hiện phiên bản mới v${result.latest_version}`, 'info');
        }
        return;
      }

      // Up to date
      this.availableUpdate = null;
      this.lastStatus = 'up_to_date';
      localStorage.removeItem(STORAGE_KEYS.cachedRelease);
      this.setUpdateDots(false);
      this.hideBanner();
      if (manual) {
        showToast(`Bạn đang dùng phiên bản mới nhất (v${this.currentVersion})`, 'info');
      }
    } catch (err) {
      const msg = err?.message || String(err) || 'Không thể kiểm tra cập nhật.';
      this.lastStatus = 'error';
      this.lastError = msg;
      if (manual) {
        showToast(msg, 'error');
      } else {
        // Silent in background checks (offline, firewall, rate limit)
        console.debug('[TodoLite Updater] Background check skipped:', msg);
      }
    } finally {
      this.isChecking = false;
      this.renderSettingsStatus();
    }
  }

  renderSettingsStatus() {
    if (!this.elStatusPill || !this.elStatusDetail) return;

    this.elStatusPill.className = 'update-status-pill';
    const checkBtnIcon = this.btnCheckNow?.querySelector('.ico');
    if (checkBtnIcon) checkBtnIcon.classList.toggle('ico-spin', this.isChecking);
    if (this.btnCheckNow) this.btnCheckNow.disabled = this.isChecking || this.isUpdating;

    const lastCheckStr = formatTimeVi(localStorage.getItem(STORAGE_KEYS.lastCheck));
    const lastCheckSuffix = lastCheckStr ? ` Kiểm tra lúc ${lastCheckStr}.` : '';

    if (this.lastStatus === 'checking') {
      this.elStatusPill.classList.add('is-checking');
      this.elStatusPill.textContent = 'Đang kiểm tra...';
      this.elStatusDetail.textContent = 'Đang truy vấn GitHub Releases (MenBoyBMN/TodoLite)...';
    } else if (this.lastStatus === 'update_available' && this.availableUpdate) {
      this.elStatusPill.classList.add('is-available');
      this.elStatusPill.textContent = `Có bản v${this.availableUpdate.latest_version}`;
      const sizeStr = this.availableUpdate.asset_size ? ` · ${formatBytes(this.availableUpdate.asset_size)}` : '';
      this.elStatusDetail.textContent = `Đã phát hiện phiên bản mới sẵn sàng tải về${sizeStr}.${lastCheckSuffix}`;
    } else if (this.lastStatus === 'up_to_date') {
      this.elStatusPill.classList.add('is-up-to-date');
      this.elStatusPill.textContent = 'Mới nhất';
      this.elStatusDetail.textContent = `TodoLite đang ở phiên bản mới nhất trên GitHub.${lastCheckSuffix}`;
    } else if (this.lastStatus === 'error') {
      this.elStatusPill.classList.add('is-error');
      this.elStatusPill.textContent = 'Chưa kiểm tra được';
      this.elStatusDetail.textContent = this.lastError || 'Không thể kết nối GitHub Releases.';
    } else {
      this.elStatusPill.textContent = 'Sẵn sàng';
      this.elStatusDetail.textContent = lastCheckStr
        ? `Lần kiểm tra gần nhất: ${lastCheckStr}.`
        : 'Tự động dò bản mới từ GitHub Releases sau khi mở app.';
    }

    const hasUpdate = Boolean(this.availableUpdate && this.lastStatus === 'update_available');
    if (this.btnOpenModalFromSettings) {
      this.btnOpenModalFromSettings.style.display = hasUpdate ? 'inline-flex' : 'none';
    }

    if (this.notesPreviewCard) {
      this.notesPreviewCard.classList.toggle('is-visible', hasUpdate);
      if (hasUpdate) {
        if (this.notesPreviewTitle) {
          this.notesPreviewTitle.textContent = `Ghi chú phiên bản v${this.availableUpdate.latest_version}`;
        }
        if (this.notesPreviewBody) {
          this.notesPreviewBody.innerHTML = renderReleaseNotesHtml(this.availableUpdate.release_notes);
        }
      }
    }
  }

  openUpdateModal() {
    const info = this.availableUpdate;
    if (!info || !this.modalBackdrop) return;

    if (this.elModalFromVer) this.elModalFromVer.textContent = `v${this.currentVersion}`;
    if (this.elModalToVer) this.elModalToVer.textContent = `v${info.latest_version}`;

    const metaParts = [];
    const pubDate = formatDateVi(info.published_at);
    if (pubDate) metaParts.push(pubDate);
    if (info.asset_size) metaParts.push(formatBytes(info.asset_size));
    if (this.elModalMeta) this.elModalMeta.textContent = metaParts.join(' · ');

    if (this.elVerifyRow && this.elVerifyText) {
      if (info.has_checksum) {
        this.elVerifyRow.className = 'update-verify-row is-verified';
        this.elVerifyText.textContent = 'Bản phát hành có tệp SHA256SUMS.txt — sẽ xác thực toàn vẹn trước khi thay tệp.';
      } else {
        this.elVerifyRow.className = 'update-verify-row is-missing';
        this.elVerifyText.textContent = 'Thiếu tệp SHA256SUMS.txt — app sẽ từ chối tự ghi đè vì lý do an toàn.';
      }
    }

    if (this.elModalNotes) {
      this.elModalNotes.innerHTML = renderReleaseNotesHtml(info.release_notes);
    }

    this.elProgressBox?.classList.remove('is-visible');
    if (this.elProgressFill) this.elProgressFill.style.width = '0%';
    this.elErrorBox?.classList.remove('is-visible');

    const canAutoInstall = Boolean(info.download_url && info.has_checksum && info.can_write_install_dir !== false);
    if (this.btnInstallNow) {
      this.btnInstallNow.disabled = !canAutoInstall;
    }

    if (!info.can_write_install_dir && this.elErrorBox && this.elErrorText) {
      this.elErrorBox.classList.add('is-visible');
      this.elErrorText.textContent = 'Thư mục chứa TodoLite.exe không có quyền ghi (ví dụ Program Files). Vui lòng tải bản mới thủ công từ GitHub.';
    } else if (!info.download_url && this.elErrorBox && this.elErrorText) {
      this.elErrorBox.classList.add('is-visible');
      this.elErrorText.textContent = 'Bản phát hành chưa đính kèm tệp TodoLite.exe. Vui lòng mở GitHub để kiểm tra.';
    } else if (!info.has_checksum && this.elErrorBox && this.elErrorText) {
      this.elErrorBox.classList.add('is-visible');
      this.elErrorText.textContent = 'Bản phát hành thiếu tệp SHA256SUMS.txt nên không thể tự cập nhật an toàn.';
    }

    this.modalBackdrop.classList.add('open');
  }

  closeUpdateModal() {
    this.modalBackdrop?.classList.remove('open');
  }

  async startUpdate() {
    const info = this.availableUpdate;
    if (!info || this.isUpdating) return;

    this.elErrorBox?.classList.remove('is-visible');

    if (!info.download_url) {
      this.showModalError('Bản phát hành này không có tệp TodoLite.exe để tải về.');
      return;
    }
    if (!info.has_checksum || !info.checksum_url) {
      this.showModalError('Bản phát hành thiếu tệp SHA256SUMS.txt nên không thể xác thực an toàn. Vui lòng tải thủ công từ GitHub.');
      return;
    }
    if (info.can_write_install_dir === false) {
      this.showModalError('Thư mục chứa TodoLite.exe bị hạn chế quyền ghi. Vui lòng tải thủ công từ GitHub hoặc chuyển ứng dụng sang thư mục cá nhân.');
      return;
    }

    this.setUpdatingState(true);
    this.renderProgress({ stage: 'checksum', downloaded: 0, total: info.asset_size || 0, percent: 0 });

    try {
      // Save active note so no unsaved edits are lost on restart
      if (this.noteManager) {
        await this.noteManager.saveCurrentNoteImmediately().catch(() => {});
      }

      await Bridge.downloadAndApplyUpdate(info.download_url, info.checksum_url);
      this.renderProgress({ stage: 'applying', downloaded: info.asset_size || 0, total: info.asset_size || 0, percent: 100 });
    } catch (err) {
      this.setUpdatingState(false);
      this.elProgressBox?.classList.remove('is-visible');
      this.showModalError(err?.message || String(err) || 'Không thể tải hoặc áp dụng bản cập nhật.');
    }
  }

  setUpdatingState(updating) {
    this.isUpdating = updating;
    if (this.btnInstallNow) this.btnInstallNow.disabled = updating;
    if (this.btnLater) this.btnLater.disabled = updating;
    if (this.btnSkipVersion) this.btnSkipVersion.disabled = updating;
    if (this.btnCloseModal) this.btnCloseModal.disabled = updating;
    if (this.btnCheckNow) this.btnCheckNow.disabled = updating;
  }

  showModalError(message) {
    if (this.elErrorText) this.elErrorText.textContent = message;
    this.elErrorBox?.classList.add('is-visible');
  }
}
