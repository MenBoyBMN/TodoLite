/**
 * TodoLite - Roadmap Studio Window Controller (Part 2 - Large Editor & Manager)
 */

import { Bridge } from './bridge.js';
import { injectIconSprite, iconSvg } from './icons.js';
import { applyAccentTokens, DEFAULT_ACCENT } from './accent.js';
import {
  RoadmapRenderer,
  ROADMAP_COLORS,
  createDefaultFlowchartData,
  createDefaultTimelineData,
  parseRoadmapData,
  computeRoadmapProgress,
  parseUtcDate
} from './roadmap-renderer.js';
import { RoadmapDatePicker } from './roadmap-datepicker.js';
import {
  sanitizeFilename,
  sanitizeFolderName,
  exportRoadmapToMarkdown,
  exportRoadmapToPlainText,
  exportRoadmapToDrawio,
  exportRoadmapToJson,
  renderRoadmapToPngDataUrl,
  buildAiRoadmapPrompt,
  parseImportedRoadmap
} from './roadmap-io.js';

const GDRIVE_CONFIG_STORAGE_KEY = 'todolite_gdrive_sync_config';
const GDRIVE_MANIFEST_STORAGE_KEY = 'todolite_gdrive_sync_manifest';

class RoadmapStudioApp {
  constructor() {
    this.roadmaps = [];
    this.activeRoadmapId = null;
    this.currentData = null;
    this.selectedType = null; // 'node' | 'edge' | 'milestone' | null
    this.selectedId = null;
    this.connectMode = false;

    this._saveTimer = null;
    this._pendingSaveId = null;
    this._toastTimer = null;
    this._confirmResolve = null;
    this._parsedImport = null;
    this._exportPngDataUrl = null;
    this._exportMarkdownText = '';

    this._gdriveConfig = this.loadDriveConfig();
    this._gdriveManifest = this.loadDriveManifest();
    this._driveSyncTimer = null;
    this._pendingDriveSyncIds = new Set();
    this._driveSyncState = 'idle'; // 'idle' | 'syncing' | 'error'
    this._driveSyncMessage = '';

    // DOM refs - App Shell & Sidebar
    this.appEl = document.getElementById('studio-app');
    this.sidebarEl = document.getElementById('studio-sidebar');
    this.btnTheme = document.getElementById('btn-studio-theme');
    this.btnToggleSidebar = document.getElementById('btn-toggle-sidebar');
    this.btnExpandSidebar = document.getElementById('btn-expand-sidebar');
    this.btnNew = document.getElementById('btn-studio-new');
    this.btnImport = document.getElementById('btn-studio-import');
    this.btnGdrive = document.getElementById('btn-studio-gdrive');
    this.btnGdriveFooter = document.getElementById('btn-gdrive-footer');
    this.gdriveSidebarDot = document.getElementById('gdrive-sidebar-dot');
    this.gdriveSidebarLabel = document.getElementById('gdrive-sidebar-label');
    this.gdriveFooterDot = document.getElementById('gdrive-footer-dot');
    this.gdriveFooterStatus = document.getElementById('gdrive-footer-status');
    this.btnEmptyNew = document.getElementById('btn-studio-empty-new');
    this.btnEmptyImport = document.getElementById('btn-studio-empty-import');
    this.listEl = document.getElementById('studio-roadmap-list');
    this.sidebarCountEl = document.getElementById('studio-sidebar-count');

    this._inspectorOpen = false;
    this._sidebarCollapsed = localStorage.getItem('todolite_studio_sidebar_collapsed') === 'true';

    // DOM refs - Toolbar, Dock & Canvas
    this.toolbarEl = document.getElementById('studio-toolbar');
    this.floatingDockEl = document.getElementById('studio-floating-dock');
    this.inspectorEl = document.getElementById('studio-inspector');
    this.btnToggleInspector = document.getElementById('btn-toggle-inspector');
    this.btnCloseOverview = document.getElementById('btn-insp-close-overview');
    this.inspectorNoteDot = document.getElementById('inspector-note-dot');
    this.btnHelp = document.getElementById('btn-studio-help');
    this.helpPopoverEl = document.getElementById('studio-help-popover');
    this.titleInput = document.getElementById('studio-roadmap-title-input');
    this.kindBadge = document.getElementById('studio-kind-badge');
    this.saveStatusEl = document.getElementById('studio-save-status');
    this.flowchartTools = document.getElementById('studio-flowchart-tools');
    this.timelineTools = document.getElementById('studio-timeline-tools');
    this.btnAddNode = document.getElementById('btn-add-node');
    this.btnToggleConnect = document.getElementById('btn-toggle-connect');
    this.connectBanner = document.getElementById('studio-connect-banner');
    this.tlStartPickerEl = document.getElementById('studio-tl-start-picker');
    this.tlEndPickerEl = document.getElementById('studio-tl-end-picker');
    this.btnAddMilestone = document.getElementById('btn-add-milestone');
    this.btnZoomOut = document.getElementById('btn-studio-zoom-out');
    this.btnZoomIn = document.getElementById('btn-studio-zoom-in');
    this.btnFit = document.getElementById('btn-studio-fit');
    this.btnExport = document.getElementById('btn-studio-export');
    this.zoomLabelEl = document.getElementById('studio-zoom-label');
    this.canvasMountEl = document.getElementById('studio-canvas');
    this.emptyOverlay = document.getElementById('studio-empty-overlay');

    // DOM refs - Inspector
    this.panelOverview = document.getElementById('insp-overview');
    this.panelNode = document.getElementById('insp-node');
    this.panelEdge = document.getElementById('insp-edge');
    this.panelMilestone = document.getElementById('insp-milestone');

    this.ovKindEl = document.getElementById('insp-ov-kind');
    this.ovVisibleCheck = document.getElementById('insp-ov-visible');
    this.ovProgressBar = document.getElementById('insp-ov-progress-bar');
    this.ovProgressText = document.getElementById('insp-ov-progress-text');
    this.ovNoteInput = document.getElementById('insp-ov-note');
    this.ovNoteCountEl = document.getElementById('insp-ov-note-count');

    this.nodeTitleInput = document.getElementById('insp-node-title');
    this.nodeDescInput = document.getElementById('insp-node-desc');
    this.nodeStatusGroup = document.getElementById('insp-node-status-group');
    this.nodeColorsEl = document.getElementById('insp-node-colors');
    this.btnDeleteNode = document.getElementById('btn-delete-node');

    this.edgeStyleGroup = document.getElementById('insp-edge-style-group');
    this.edgeLabelInput = document.getElementById('insp-edge-label');
    this.btnReverseEdge = document.getElementById('btn-reverse-edge');
    this.btnDeleteEdge = document.getElementById('btn-delete-edge');

    this.msDatePickerEl = document.getElementById('insp-ms-date-picker');
    this.msTitleInput = document.getElementById('insp-ms-title');
    this.msDescInput = document.getElementById('insp-ms-desc');
    this.msStatusGroup = document.getElementById('insp-ms-status-group');
    this.msColorsEl = document.getElementById('insp-ms-colors');
    this.btnDeleteMs = document.getElementById('btn-delete-milestone');

    // Modals
    this.createModal = document.getElementById('studio-create-modal');
    this.createTitleInput = document.getElementById('create-rm-title');
    this.createVisibleCheck = document.getElementById('create-rm-visible');
    this.confirmModal = document.getElementById('studio-confirm-modal');
    this.confirmMsgEl = document.getElementById('confirm-modal-message');

    // Export Modal
    this.exportModal = document.getElementById('studio-export-modal');
    this.exportImgWrap = document.getElementById('export-preview-img-wrap');
    this.exportImgEl = document.getElementById('export-preview-img');
    this.exportTextWrap = document.getElementById('export-preview-text-wrap');
    this.exportTextEl = document.getElementById('export-preview-text');

    // Import Modal
    this.importModal = document.getElementById('studio-import-modal');
    this.importFileStatus = document.getElementById('import-file-status');
    this.importRawInput = document.getElementById('import-rm-raw');
    this.importPreviewBox = document.getElementById('import-preview-box');
    this.importSingleTitleWrap = document.getElementById('import-single-title-wrap');
    this.importTitleInput = document.getElementById('import-rm-title');
    this.importVisibleCheck = document.getElementById('import-rm-visible');
    this.btnImportSubmit = document.getElementById('btn-import-submit');
    this.btnImportCopyPrompt = document.getElementById('btn-import-copy-prompt');
    this._copyPromptTimer = null;

    // Google Drive Modal
    this.gdriveModal = document.getElementById('studio-gdrive-modal');
    this.gdriveDirDisplay = document.getElementById('gdrive-dir-display');
    this.btnGdrivePickDir = document.getElementById('btn-gdrive-pick-dir');
    this.btnGdriveOpenDir = document.getElementById('btn-gdrive-open-dir');
    this.gdriveAutoSyncCheck = document.getElementById('gdrive-auto-sync');
    this.gdriveTimelineFormatSelect = document.getElementById('gdrive-timeline-format');
    this.gdriveIncludePngCheck = document.getElementById('gdrive-include-png');
    this.gdriveDeleteOnRemoveCheck = document.getElementById('gdrive-delete-on-remove');
    this.gdriveSyncStatusBox = document.getElementById('gdrive-sync-status-box');
    this.btnGdriveDisconnect = document.getElementById('btn-gdrive-disconnect');
    this.btnGdriveSyncNow = document.getElementById('btn-gdrive-sync-now');

    // Custom Vietnamese Date Pickers
    this.tlStartPicker = new RoadmapDatePicker(this.tlStartPickerEl, {
      ariaLabel: 'Ngày bắt đầu Timeline',
      quickMode: 'start',
      onChange: () => this.handleTimelineRangeChange()
    });
    this.tlEndPicker = new RoadmapDatePicker(this.tlEndPickerEl, {
      ariaLabel: 'Ngày kết thúc Timeline',
      quickMode: 'end',
      onChange: () => this.handleTimelineRangeChange()
    });
    this.msDatePicker = new RoadmapDatePicker(this.msDatePickerEl, {
      ariaLabel: 'Ngày cột mốc',
      quickMode: 'default',
      onChange: (isoDate) => {
        if (!isoDate) return;
        this.updateSelectedMilestone({ date: isoDate });
      }
    });

    this.renderer = new RoadmapRenderer(this.canvasMountEl, {
      interactive: true,
      onSelectNode: (node) => this.selectItem('node', node.id),
      onSelectEdge: (edge) => this.selectItem('edge', edge.id),
      onSelectMilestone: (ms) => this.selectItem('milestone', ms.id),
      onClearSelection: () => this.clearSelection(),
      onNodeMoved: (nodeId, x, y) => this.handleNodeMoved(nodeId, x, y),
      onConnectNodes: (fromId, toId) => this.handleConnectNodes(fromId, toId),
      onZoomChange: (z) => this.updateZoomLabel(z),
      onCycleNodeStatus: (node) => this.cycleNodeStatus(node.id),
      onCycleMilestoneStatus: (ms) => this.cycleMilestoneStatus(ms.id),
      onDoubleClickNode: (node) => this.editNodeTitleQuick(node.id),
      onDoubleClickMilestone: (ms) => this.editMilestoneTitleQuick(ms.id)
    });

    this.init();
  }

  async init() {
    injectIconSprite();
    this.syncThemeFromStorage();
    this.setSidebarCollapsed(this._sidebarCollapsed, { silent: true });
    this.setInspectorOpen(false);
    this.buildColorSwatches();
    this.bindEvents();
    this.setupRealtimeListeners();

    const params = new URLSearchParams(window.location.search);
    const requestedId = window.__INITIAL_ROADMAP_ID__ || params.get('id');

    await this.loadRoadmaps(requestedId);
    await this.verifyDriveDirectoryOnStartup();
  }

  syncThemeFromStorage() {
    const theme = localStorage.getItem('todolite_theme') || 'dark';
    const style = localStorage.getItem('todolite_style') || 'glass';
    const accent = localStorage.getItem('todolite_accent') || DEFAULT_ACCENT;
    const customAccent = localStorage.getItem('todolite_accent_custom') || '';
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-style', style);
    applyAccentTokens(accent, customAccent, theme);
    this.updateThemeIcon(theme);
  }

  updateThemeIcon(theme) {
    if (!this.btnTheme) return;
    const useEl = this.btnTheme.querySelector('use');
    const href = theme === 'dark' ? '#tl-sun' : '#tl-moon';
    if (useEl) {
      useEl.setAttribute('href', href);
    } else {
      this.btnTheme.innerHTML = iconSvg(theme === 'dark' ? 'sun' : 'moon', 'ico ico-sm');
    }
  }

  buildColorSwatches() {
    const buildGrid = (container, onPick) => {
      if (!container) return;
      container.innerHTML = '';
      ROADMAP_COLORS.forEach(hex => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'insp-color-swatch';
        btn.dataset.color = hex;
        btn.style.background = hex;
        btn.title = hex;
        btn.addEventListener('click', () => onPick(hex));
        container.appendChild(btn);
      });
    };

    buildGrid(this.nodeColorsEl, (hex) => this.updateSelectedNode({ color: hex }));
    buildGrid(this.msColorsEl, (hex) => this.updateSelectedMilestone({ color: hex }));
  }

  bindEvents() {
    if (this.btnTheme) {
      this.btnTheme.addEventListener('click', () => {
        const cur = document.documentElement.getAttribute('data-theme') || 'dark';
        const next = cur === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        const accent = localStorage.getItem('todolite_accent') || DEFAULT_ACCENT;
        const customAccent = localStorage.getItem('todolite_accent_custom') || '';
        applyAccentTokens(accent, customAccent, next);
        this.updateThemeIcon(next);
        if (this.exportModal?.classList.contains('open')) {
          this.refreshExportPreview();
        }
      });
    }

    if (this.btnNew) this.btnNew.addEventListener('click', () => this.openCreateModal());
    if (this.btnEmptyNew) this.btnEmptyNew.addEventListener('click', () => this.openCreateModal());
    if (this.btnImport) this.btnImport.addEventListener('click', () => this.openImportModal());
    if (this.btnEmptyImport) this.btnEmptyImport.addEventListener('click', () => this.openImportModal());
    if (this.btnGdrive) this.btnGdrive.addEventListener('click', () => this.openGdriveModal());
    if (this.btnGdriveFooter) this.btnGdriveFooter.addEventListener('click', () => this.openGdriveModal());
    if (this.btnExport) this.btnExport.addEventListener('click', () => this.openExportModal());

    // Sidebar collapse / expand
    if (this.btnToggleSidebar) {
      this.btnToggleSidebar.addEventListener('click', () => this.setSidebarCollapsed(true));
    }
    if (this.btnExpandSidebar) {
      this.btnExpandSidebar.addEventListener('click', () => this.setSidebarCollapsed(false));
    }

    // Floating Inspector Drawer toggle
    if (this.btnToggleInspector) {
      this.btnToggleInspector.addEventListener('click', () => {
        const isOverviewVisible = this.panelOverview?.style.display !== 'none';
        if (this._inspectorOpen && isOverviewVisible) {
          this.setInspectorOpen(false);
        } else {
          this.clearSelection({ closeInspector: false });
          this.setInspectorOpen(true);
        }
      });
    }
    if (this.btnCloseOverview) {
      this.btnCloseOverview.addEventListener('click', () => this.setInspectorOpen(false));
    }

    // Floating Help Popover
    if (this.btnHelp && this.helpPopoverEl) {
      this.btnHelp.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleHelpPopover();
      });
      document.addEventListener('click', (e) => {
        if (
          this.helpPopoverEl.classList.contains('open') &&
          !this.helpPopoverEl.contains(e.target) &&
          !this.btnHelp.contains(e.target)
        ) {
          this.setHelpPopoverOpen(false);
        }
      });
    }

    // Create Modal
    document.getElementById('btn-create-close')?.addEventListener('click', () => this.closeCreateModal());
    document.getElementById('btn-create-cancel')?.addEventListener('click', () => this.closeCreateModal());
    document.getElementById('btn-create-submit')?.addEventListener('click', () => this.submitCreateModal());
    this.createModal?.querySelectorAll('.create-kind-card').forEach(card => {
      card.addEventListener('click', () => {
        this.createModal.querySelectorAll('.create-kind-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        const radio = card.querySelector('input[type="radio"]');
        if (radio) radio.checked = true;
      });
    });
    this.createTitleInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.submitCreateModal();
    });

    // Export Modal
    document.getElementById('btn-export-close')?.addEventListener('click', () => this.closeExportModal());
    this.exportModal?.querySelectorAll('.export-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => this.switchExportTab(btn.dataset.exportTab));
    });
    document.getElementById('btn-export-png')?.addEventListener('click', () => this.exportAsPng());
    document.getElementById('btn-export-drawio')?.addEventListener('click', () => this.exportAsDrawio());
    document.getElementById('btn-export-md')?.addEventListener('click', () => this.exportAsMarkdown());
    document.getElementById('btn-export-txt')?.addEventListener('click', () => this.exportAsPlainText());
    document.getElementById('btn-export-copy')?.addEventListener('click', () => this.copyExportMarkdown());
    document.getElementById('btn-export-json')?.addEventListener('click', () => this.exportAsJson());
    this.exportModal?.addEventListener('click', (e) => {
      if (e.target === this.exportModal) this.closeExportModal();
    });

    // Google Drive Modal
    document.getElementById('btn-gdrive-close')?.addEventListener('click', () => this.closeGdriveModal());
    document.getElementById('btn-gdrive-close-footer')?.addEventListener('click', () => this.closeGdriveModal());
    this.gdriveModal?.addEventListener('click', (e) => {
      if (e.target === this.gdriveModal) this.closeGdriveModal();
    });
    this.btnGdrivePickDir?.addEventListener('click', () => this.pickGdriveDirectory());
    this.btnGdriveOpenDir?.addEventListener('click', () => this.openGdriveDirectory());
    this.btnGdriveDisconnect?.addEventListener('click', () => this.disconnectGdrive());
    this.btnGdriveSyncNow?.addEventListener('click', () => this.syncAllRoadmapsToDrive({ silent: false }));
    this.gdriveAutoSyncCheck?.addEventListener('change', () => {
      this._gdriveConfig.autoSync = Boolean(this.gdriveAutoSyncCheck.checked);
      this.saveDriveConfig();
      this.refreshDriveStatusUi();
    });
    this.gdriveTimelineFormatSelect?.addEventListener('change', () => {
      this._gdriveConfig.timelineFormat = this.gdriveTimelineFormatSelect.value || 'drawio_txt';
      this.saveDriveConfig();
      if (this._gdriveConfig.enabled && this._gdriveConfig.directory && this._gdriveConfig.autoSync) {
        this.syncAllRoadmapsToDrive({ silent: true });
      }
    });
    this.gdriveIncludePngCheck?.addEventListener('change', () => {
      this._gdriveConfig.includePng = Boolean(this.gdriveIncludePngCheck.checked);
      this.saveDriveConfig();
      if (this._gdriveConfig.enabled && this._gdriveConfig.directory && this._gdriveConfig.autoSync) {
        this.syncAllRoadmapsToDrive({ silent: true });
      }
    });
    this.gdriveDeleteOnRemoveCheck?.addEventListener('change', () => {
      this._gdriveConfig.deleteOnRemove = Boolean(this.gdriveDeleteOnRemoveCheck.checked);
      this.saveDriveConfig();
    });

    // Import Modal
    document.getElementById('btn-import-close')?.addEventListener('click', () => this.closeImportModal());
    document.getElementById('btn-import-cancel')?.addEventListener('click', () => this.closeImportModal());
    document.getElementById('btn-import-pick-file')?.addEventListener('click', () => this.pickImportFile());
    this.btnImportCopyPrompt?.addEventListener('click', () => this.copyAiImportPrompt());
    this.importRawInput?.addEventListener('input', () => this.handleImportTextChange());
    this.btnImportSubmit?.addEventListener('click', () => this.submitImportModal());
    this.importModal?.addEventListener('click', (e) => {
      if (e.target === this.importModal) this.closeImportModal();
    });

    // Confirm Modal
    document.getElementById('btn-confirm-close')?.addEventListener('click', () => this.resolveConfirm(false));
    document.getElementById('btn-confirm-cancel')?.addEventListener('click', () => this.resolveConfirm(false));
    document.getElementById('btn-confirm-ok')?.addEventListener('click', () => this.resolveConfirm(true));

    // Title & Overview Visibility & General Note
    this.titleInput?.addEventListener('change', async () => {
      const rm = this.getActiveRoadmap();
      if (!rm) return;
      const nextTitle = this.titleInput.value.trim() || rm.title;
      this.titleInput.value = nextTitle;
      await this.updateRoadmapMeta(rm.id, nextTitle, rm.is_visible);
    });

    this.ovVisibleCheck?.addEventListener('change', async () => {
      const rm = this.getActiveRoadmap();
      if (!rm) return;
      await this.updateRoadmapMeta(rm.id, rm.title, this.ovVisibleCheck.checked ? 1 : 0);
    });

    this.ovNoteInput?.addEventListener('input', () => {
      if (!this.currentData) return;
      const val = this.ovNoteInput.value;
      this.currentData.note = val;
      if (this.ovNoteCountEl) {
        this.ovNoteCountEl.textContent = `${val.length} ký tự`;
      }
      if (this.inspectorNoteDot) {
        this.inspectorNoteDot.style.display = val.trim() ? 'block' : 'none';
      }
      this.scheduleAutoSave();
    });

    // Flowchart Toolbar
    this.btnAddNode?.addEventListener('click', () => this.addFlowchartNode());
    this.btnToggleConnect?.addEventListener('click', () => this.toggleConnectMode());

    // Timeline Toolbar
    this.btnAddMilestone?.addEventListener('click', () => this.addTimelineMilestone());

    // Zoom Controls
    this.btnZoomOut?.addEventListener('click', () => this.renderer.zoomOut());
    this.btnZoomIn?.addEventListener('click', () => this.renderer.zoomIn());
    this.btnFit?.addEventListener('click', () => this.renderer.fitToView());

    // Inspector Clear Buttons
    document.getElementById('btn-insp-clear-node')?.addEventListener('click', () => this.clearSelection());
    document.getElementById('btn-insp-clear-edge')?.addEventListener('click', () => this.clearSelection());
    document.getElementById('btn-insp-clear-ms')?.addEventListener('click', () => this.clearSelection());

    // Node Inspector Inputs
    this.nodeTitleInput?.addEventListener('input', () => {
      this.updateSelectedNode({ title: this.nodeTitleInput.value });
    });
    this.nodeDescInput?.addEventListener('input', () => {
      this.updateSelectedNode({ description: this.nodeDescInput.value });
    });
    this.nodeStatusGroup?.querySelectorAll('.insp-status-btn').forEach(btn => {
      btn.addEventListener('click', () => this.updateSelectedNode({ status: btn.dataset.status }));
    });
    this.btnDeleteNode?.addEventListener('click', () => this.deleteSelectedItem());

    // Edge Inspector Inputs
    this.edgeStyleGroup?.querySelectorAll('.insp-status-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.updateSelectedEdge({ arrow: btn.dataset.arrow === 'true' });
      });
    });
    this.edgeLabelInput?.addEventListener('input', () => {
      this.updateSelectedEdge({ label: this.edgeLabelInput.value });
    });
    this.btnReverseEdge?.addEventListener('click', () => {
      const edge = this.getSelectedEdge();
      if (!edge) return;
      const dup = (this.currentData.edges || []).some(
        e => e.id !== edge.id && e.from === edge.to && e.to === edge.from
      );
      if (dup) {
        this.showToast('Đã tồn tại đường nối theo chiều ngược lại.', 'error');
        return;
      }
      this.updateSelectedEdge({ from: edge.to, to: edge.from });
    });
    this.btnDeleteEdge?.addEventListener('click', () => this.deleteSelectedItem());

    // Milestone Inspector Inputs
    this.msTitleInput?.addEventListener('input', () => {
      this.updateSelectedMilestone({ title: this.msTitleInput.value });
    });
    this.msDescInput?.addEventListener('input', () => {
      this.updateSelectedMilestone({ description: this.msDescInput.value });
    });
    this.msStatusGroup?.querySelectorAll('.insp-status-btn').forEach(btn => {
      btn.addEventListener('click', () => this.updateSelectedMilestone({ status: btn.dataset.status }));
    });
    this.btnDeleteMs?.addEventListener('click', () => this.deleteSelectedItem());

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (RoadmapDatePicker.activeInstance) {
          RoadmapDatePicker.closeActive();
          return;
        }
        if (this.exportModal?.classList.contains('open')) {
          this.closeExportModal();
          return;
        }
        if (this.gdriveModal?.classList.contains('open')) {
          this.closeGdriveModal();
          return;
        }
        if (this.importModal?.classList.contains('open')) {
          this.closeImportModal();
          return;
        }
        if (this.createModal?.classList.contains('open')) {
          this.closeCreateModal();
          return;
        }
        if (this.confirmModal?.classList.contains('open')) {
          this.resolveConfirm(false);
          return;
        }
        if (this.helpPopoverEl?.classList.contains('open')) {
          this.setHelpPopoverOpen(false);
          return;
        }
        if (this.connectMode) {
          this.setConnectMode(false);
          return;
        }
        this.clearSelection();
        return;
      }

      const activeTag = document.activeElement?.tagName;
      const isEditingText = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';
      if (!isEditingText && (e.key === 'Delete' || e.key === 'Backspace') && this.selectedId) {
        e.preventDefault();
        this.deleteSelectedItem();
      }
    });

    // Flush pending autosave on close
    window.addEventListener('beforeunload', () => {
      this.flushPendingSave();
      this.flushPendingDriveSync();
    });
  }

  setupRealtimeListeners() {
    if (typeof window !== 'undefined') {
      const listenEvent = window.__TAURI__?.event?.listen || window.__TAURI_INTERNALS__?.listen;
      if (typeof listenEvent === 'function') {
        listenEvent('app_theme_synced', (event) => {
          const payload = event.payload || {};
          const nextTheme = payload.theme || document.documentElement.getAttribute('data-theme') || 'dark';
          if (payload.theme) document.documentElement.setAttribute('data-theme', payload.theme);
          if (payload.style) document.documentElement.setAttribute('data-style', payload.style);
          const accent = localStorage.getItem('todolite_accent') || DEFAULT_ACCENT;
          const customAccent = localStorage.getItem('todolite_accent_custom') || '';
          applyAccentTokens(accent, customAccent, nextTheme);
          this.updateThemeIcon(nextTheme);
        });
        listenEvent('roadmap_studio_select', (event) => {
          const targetId = event.payload;
          if (targetId) this.selectRoadmap(targetId);
        });
      }

      window.addEventListener('storage', (e) => {
        if (
          e.key === 'todolite_theme' ||
          e.key === 'todolite_style' ||
          e.key === 'todolite_accent' ||
          e.key === 'todolite_accent_custom'
        ) {
          this.syncThemeFromStorage();
        }
      });
    }
  }

  async loadRoadmaps(preferredId = null) {
    try {
      const list = await Bridge.invoke('get_all_roadmaps');
      this.roadmaps = Array.isArray(list) ? list : [];
      this.renderSidebar();

      if (this.roadmaps.length === 0) {
        this.activeRoadmapId = null;
        this.currentData = null;
        this.showEmptyState(true);
        return;
      }

      this.showEmptyState(false);
      const targetId =
        (preferredId && this.roadmaps.some(r => r.id === preferredId) && preferredId) ||
        (this.activeRoadmapId && this.roadmaps.some(r => r.id === this.activeRoadmapId) && this.activeRoadmapId) ||
        this.roadmaps[0].id;

      await this.selectRoadmap(targetId, { skipFlush: true });
    } catch (err) {
      console.error('Failed to load roadmaps in Studio:', err);
      this.showToast('Không thể tải danh sách lộ trình.', 'error');
    }
  }

  getActiveRoadmap() {
    return this.roadmaps.find(r => r.id === this.activeRoadmapId) || null;
  }

  setSidebarCollapsed(collapsed, { silent = false } = {}) {
    this._sidebarCollapsed = Boolean(collapsed);
    if (this.appEl) {
      this.appEl.classList.toggle('is-sidebar-collapsed', this._sidebarCollapsed);
    }
    try {
      localStorage.setItem('todolite_studio_sidebar_collapsed', String(this._sidebarCollapsed));
    } catch {}
    if (!silent && this.getActiveRoadmap()) {
      setTimeout(() => {
        this.renderer.fitToView();
        this.updateZoomLabel(this.renderer.getZoom());
      }, 240);
    }
  }

  setInspectorOpen(open) {
    this._inspectorOpen = Boolean(open);
    if (this.inspectorEl) {
      this.inspectorEl.classList.toggle('is-open', this._inspectorOpen);
    }
    if (this.btnToggleInspector) {
      const isOverview = this._inspectorOpen && this.panelOverview?.style.display !== 'none';
      this.btnToggleInspector.classList.toggle('active', isOverview);
      this.btnToggleInspector.setAttribute('aria-expanded', String(this._inspectorOpen));
    }
  }

  setHelpPopoverOpen(open) {
    if (!this.helpPopoverEl || !this.btnHelp) return;
    const isOpen = Boolean(open);
    this.helpPopoverEl.classList.toggle('open', isOpen);
    this.helpPopoverEl.setAttribute('aria-hidden', String(!isOpen));
    this.btnHelp.classList.toggle('active', isOpen);
    this.btnHelp.setAttribute('aria-expanded', String(isOpen));
  }

  toggleHelpPopover() {
    this.setHelpPopoverOpen(!this.helpPopoverEl?.classList.contains('open'));
  }

  showEmptyState(isEmpty) {
    if (this.emptyOverlay) this.emptyOverlay.style.display = isEmpty ? 'flex' : 'none';
    if (this.toolbarEl) this.toolbarEl.style.visibility = isEmpty ? 'hidden' : 'visible';
    if (this.floatingDockEl) this.floatingDockEl.style.display = isEmpty ? 'none' : 'flex';
    if (isEmpty) {
      this.canvasMountEl.innerHTML = '';
      this.clearSelection();
      this.updateOverviewPanel();
    }
  }

  renderSidebar() {
    if (!this.listEl) return;
    this.listEl.innerHTML = '';

    const visibleCount = this.roadmaps.filter(r => r.is_visible === 1).length;
    if (this.sidebarCountEl) {
      this.sidebarCountEl.textContent = `${visibleCount}/${this.roadmaps.length} hiện`;
    }

    this.roadmaps.forEach((rm, index) => {
      const parsed = parseRoadmapData(rm.kind, rm.data_json);
      const prog = computeRoadmapProgress(rm.kind, parsed);
      const isVisible = rm.is_visible === 1;

      const row = document.createElement('div');
      row.className = `studio-rm-item ${rm.id === this.activeRoadmapId ? 'active' : ''} ${!isVisible ? 'is-hidden' : ''}`;
      row.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        this.selectRoadmap(rm.id);
      });

      const icon = document.createElement('span');
      icon.className = 'studio-rm-kind-icon';
      icon.innerHTML = iconSvg(rm.kind === 'timeline' ? 'timeline' : 'roadmap', 'ico ico-sm');
      icon.title = rm.kind === 'timeline' ? 'Timeline' : 'Sơ đồ khối';
      row.appendChild(icon);

      const title = document.createElement('span');
      title.className = 'studio-rm-item-title';
      title.textContent = rm.title || 'Lộ trình';
      title.title = rm.title || 'Lộ trình';
      row.appendChild(title);

      const progChip = document.createElement('span');
      progChip.className = 'studio-rm-progress-chip';
      progChip.textContent = `${prog.done}/${prog.total}`;
      row.appendChild(progChip);

      const rowTools = document.createElement('div');
      rowTools.className = 'studio-rm-row-tools';

      const hoverActions = document.createElement('div');
      hoverActions.className = 'studio-rm-hover-actions';

      const btnUp = document.createElement('button');
      btnUp.type = 'button';
      btnUp.className = 'studio-mini-btn';
      btnUp.innerHTML = iconSvg('chevron-up', 'ico ico-xs');
      btnUp.title = 'Di chuyển lên';
      btnUp.disabled = index === 0;
      btnUp.addEventListener('click', (e) => {
        e.stopPropagation();
        this.moveRoadmap(index, -1);
      });

      const btnDown = document.createElement('button');
      btnDown.type = 'button';
      btnDown.className = 'studio-mini-btn';
      btnDown.innerHTML = iconSvg('chevron-down', 'ico ico-xs');
      btnDown.title = 'Di chuyển xuống';
      btnDown.disabled = index === this.roadmaps.length - 1;
      btnDown.addEventListener('click', (e) => {
        e.stopPropagation();
        this.moveRoadmap(index, 1);
      });

      const btnDel = document.createElement('button');
      btnDel.type = 'button';
      btnDel.className = 'studio-mini-btn danger';
      btnDel.innerHTML = iconSvg('trash', 'ico ico-xs');
      btnDel.title = 'Xóa lộ trình';
      btnDel.addEventListener('click', (e) => {
        e.stopPropagation();
        this.deleteRoadmap(rm);
      });

      hoverActions.appendChild(btnUp);
      hoverActions.appendChild(btnDown);
      hoverActions.appendChild(btnDel);

      const btnVis = document.createElement('button');
      btnVis.type = 'button';
      btnVis.className = `studio-vis-btn ${!isVisible ? 'is-hidden' : ''}`;
      btnVis.innerHTML = iconSvg(isVisible ? 'eye' : 'eye-off', 'ico ico-xs');
      btnVis.title = isVisible
        ? 'Đang hiện trên TodoLite (nhấp để ẩn)'
        : 'Đang ẩn khỏi TodoLite (nhấp để hiện)';
      btnVis.setAttribute('aria-label', btnVis.title);
      btnVis.setAttribute('aria-pressed', String(isVisible));
      btnVis.addEventListener('click', async (e) => {
        e.stopPropagation();
        await this.updateRoadmapMeta(rm.id, rm.title, isVisible ? 0 : 1);
      });

      rowTools.appendChild(hoverActions);
      rowTools.appendChild(btnVis);
      row.appendChild(rowTools);
      this.listEl.appendChild(row);
    });
  }

  async selectRoadmap(id, { skipFlush = false } = {}) {
    if (!skipFlush) {
      await this.flushPendingSave();
    }
    const rm = this.roadmaps.find(r => r.id === id);
    if (!rm) return;

    this.activeRoadmapId = rm.id;
    this.currentData = parseRoadmapData(rm.kind, rm.data_json);
    this.setConnectMode(false);
    this.clearSelection();
    this.showEmptyState(false);

    if (this.titleInput) this.titleInput.value = rm.title || '';
    if (this.kindBadge) {
      this.kindBadge.textContent = rm.kind === 'timeline' ? 'Timeline' : 'Sơ đồ khối';
      this.kindBadge.className = `studio-kind-badge ${rm.kind === 'timeline' ? 'timeline' : ''}`;
    }

    const isTimeline = rm.kind === 'timeline';
    if (this.flowchartTools) this.flowchartTools.style.display = isTimeline ? 'none' : 'flex';
    if (this.timelineTools) this.timelineTools.style.display = isTimeline ? 'flex' : 'none';

    if (isTimeline) {
      this.tlStartPicker.setValue(this.currentData.startDate, { silent: true });
      this.tlEndPicker.setValue(this.currentData.endDate, { silent: true });
    }
    RoadmapDatePicker.closeActive();

    this.renderSidebar();
    this.updateOverviewPanel();
    this.renderer.render(rm.kind, this.currentData, { preserveViewport: false });
    requestAnimationFrame(() => {
      this.renderer.fitToView();
      this.updateZoomLabel(this.renderer.getZoom());
    });
  }

  updateZoomLabel(zoom) {
    if (this.zoomLabelEl) {
      this.zoomLabelEl.textContent = `${Math.round((zoom || 1) * 100)}%`;
    }
  }

  /* ----------------------------------------------------------------------
   * CREATE / DELETE / REORDER / META
   * ---------------------------------------------------------------------- */
  openCreateModal() {
    if (!this.createModal) return;
    if (this.createTitleInput) this.createTitleInput.value = '';
    if (this.createVisibleCheck) this.createVisibleCheck.checked = true;
    this.createModal.classList.add('open');
    this.createModal.setAttribute('aria-hidden', 'false');
    setTimeout(() => this.createTitleInput?.focus(), 60);
  }

  closeCreateModal() {
    if (!this.createModal) return;
    this.createModal.classList.remove('open');
    this.createModal.setAttribute('aria-hidden', 'true');
  }

  async submitCreateModal() {
    const title = (this.createTitleInput?.value || '').trim() || 'Lộ trình mới';
    const checkedRadio = this.createModal?.querySelector('input[name="create-rm-kind"]:checked');
    const kind = checkedRadio?.value === 'timeline' ? 'timeline' : 'flowchart';
    const isVisible = this.createVisibleCheck?.checked ? 1 : 0;
    const starterData = kind === 'timeline' ? createDefaultTimelineData() : createDefaultFlowchartData();

    try {
      await this.flushPendingSave();
      const created = await Bridge.invoke('create_roadmap', {
        title,
        kind,
        is_visible: isVisible,
        data_json: JSON.stringify(starterData)
      });
      this.closeCreateModal();
      await this.loadRoadmaps(created?.id);
      if (created?.id) this.scheduleDriveSync(created.id);
      this.showToast(`Đã tạo lộ trình "${title}"`);
    } catch (err) {
      console.error('Failed to create roadmap:', err);
      this.showToast('Không thể tạo lộ trình: ' + err.message, 'error');
    }
  }

  async updateRoadmapMeta(id, title, isVisible) {
    try {
      const updated = await Bridge.invoke('update_roadmap_meta', {
        id,
        title,
        is_visible: isVisible
      });
      const idx = this.roadmaps.findIndex(r => r.id === id);
      if (idx !== -1 && updated) {
        this.roadmaps[idx] = updated;
      }
      this.renderSidebar();
      if (id === this.activeRoadmapId) {
        this.updateOverviewPanel();
      }
      this.scheduleDriveSync(id);
    } catch (err) {
      console.error('Failed to update roadmap meta:', err);
      this.showToast('Lỗi cập nhật thông tin lộ trình.', 'error');
    }
  }

  async moveRoadmap(index, delta) {
    const target = index + delta;
    if (target < 0 || target >= this.roadmaps.length) return;
    const copy = [...this.roadmaps];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    const items = copy.map((rm, idx) => ({ id: rm.id, sort_order: idx }));
    copy.forEach((rm, idx) => { rm.sort_order = idx; });
    this.roadmaps = copy;
    this.renderSidebar();

    try {
      await Bridge.invoke('reorder_roadmaps', { items });
    } catch (err) {
      console.error('Failed to reorder roadmaps:', err);
      this.showToast('Không thể sắp xếp thứ tự.', 'error');
    }
  }

  async deleteRoadmap(rm) {
    const ok = await this.confirmAction(`Bạn có chắc muốn xóa vĩnh viễn lộ trình "${rm.title}"?`);
    if (!ok) return;

    if (this._pendingSaveId === rm.id && this._saveTimer) {
      clearTimeout(this._saveTimer);
      this._saveTimer = null;
      this._pendingSaveId = null;
    }

    try {
      this.cancelDriveSyncFor(rm.id);
      await Bridge.invoke('delete_roadmap', { id: rm.id });
      await this.handleRoadmapDeletedDriveSync(rm);
      this.showToast(`Đã xóa "${rm.title}"`);
      await this.loadRoadmaps();
    } catch (err) {
      console.error('Failed to delete roadmap:', err);
      this.showToast('Lỗi khi xóa lộ trình.', 'error');
    }
  }

  /* ----------------------------------------------------------------------
   * DIAGRAM EDITING & AUTO-SAVE
   * ---------------------------------------------------------------------- */
  scheduleAutoSave() {
    const rm = this.getActiveRoadmap();
    if (!rm || !this.currentData) return;
    const targetId = rm.id;
    const dataJson = JSON.stringify(this.currentData);
    rm.data_json = dataJson;

    this._pendingSaveId = targetId;
    if (this.saveStatusEl) {
      this.saveStatusEl.textContent = 'Đang lưu...';
      this.saveStatusEl.classList.add('saving');
    }

    if (this._saveTimer) clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => {
      this._saveTimer = null;
      this.persistRoadmapData(targetId, dataJson);
    }, 350);
  }

  async flushPendingSave() {
    if (this._saveTimer) {
      clearTimeout(this._saveTimer);
      this._saveTimer = null;
    }
    if (this._pendingSaveId) {
      const rm = this.roadmaps.find(r => r.id === this._pendingSaveId);
      const idToSave = this._pendingSaveId;
      this._pendingSaveId = null;
      if (rm) {
        await this.persistRoadmapData(idToSave, rm.data_json);
      }
    }
  }

  async persistRoadmapData(id, dataJson) {
    this._pendingSaveId = null;
    try {
      const updated = await Bridge.invoke('update_roadmap_data', {
        id,
        data_json: dataJson
      });
      const idx = this.roadmaps.findIndex(r => r.id === id);
      if (idx !== -1 && updated) {
        this.roadmaps[idx] = updated;
      }
      if (this.saveStatusEl) {
        this.saveStatusEl.textContent = 'Đã lưu';
        this.saveStatusEl.classList.remove('saving');
      }
      this.scheduleDriveSync(id);
    } catch (err) {
      console.error('Auto-save failed:', err);
      if (this.saveStatusEl) {
        this.saveStatusEl.textContent = 'Lỗi lưu!';
      }
    }
  }

  /* ----------------------------------------------------------------------
   * FLOWCHART ACTIONS (DẠNG 1)
   * ---------------------------------------------------------------------- */
  addFlowchartNode() {
    const rm = this.getActiveRoadmap();
    if (!rm || rm.kind !== 'flowchart' || !this.currentData) return;

    const nodes = this.currentData.nodes || [];
    const last = nodes[nodes.length - 1];
    const x = last ? Math.round((last.x + 216) / 12) * 12 : 84;
    const y = last ? last.y : 120;

    const newNode = {
      id: 'n-' + Date.now(),
      title: `Khung ${nodes.length + 1}`,
      description: '',
      x,
      y,
      color: ROADMAP_COLORS[nodes.length % ROADMAP_COLORS.length],
      status: 'todo'
    };

    this.currentData.nodes.push(newNode);
    this.renderer.render('flowchart', this.currentData, { preserveViewport: true });
    this.selectItem('node', newNode.id);
    this.updateOverviewPanel();
    this.scheduleAutoSave();
  }

  toggleConnectMode() {
    this.setConnectMode(!this.connectMode);
  }

  setConnectMode(enabled) {
    this.connectMode = Boolean(enabled);
    this.renderer.setConnectMode(this.connectMode);
    if (this.btnToggleConnect) {
      this.btnToggleConnect.classList.toggle('active', this.connectMode);
    }
    if (this.connectBanner) {
      this.connectBanner.style.display = this.connectMode ? 'inline-flex' : 'none';
    }
  }

  handleNodeMoved(nodeId, x, y) {
    const node = (this.currentData?.nodes || []).find(n => n.id === nodeId);
    if (!node) return;
    node.x = x;
    node.y = y;
    this.scheduleAutoSave();
  }

  handleConnectNodes(fromId, toId) {
    if (!this.currentData || fromId === toId) return;
    const edges = this.currentData.edges || [];
    const exists = edges.some(e => e.from === fromId && e.to === toId);
    if (exists) {
      this.showToast('Hai khung này đã có đường nối theo hướng đó rồi.', 'error');
      return;
    }

    const newEdge = {
      id: 'e-' + Date.now(),
      from: fromId,
      to: toId,
      arrow: true,
      label: ''
    };
    edges.push(newEdge);
    this.currentData.edges = edges;
    this.setConnectMode(false);
    this.renderer.render('flowchart', this.currentData, { preserveViewport: true });
    this.selectItem('edge', newEdge.id);
    this.scheduleAutoSave();
  }

  /* ----------------------------------------------------------------------
   * TIMELINE ACTIONS (DẠNG 2)
   * ---------------------------------------------------------------------- */
  handleTimelineRangeChange() {
    const rm = this.getActiveRoadmap();
    if (!rm || rm.kind !== 'timeline' || !this.currentData) return;

    const nextStart = this.tlStartPicker.getValue();
    const nextEnd = this.tlEndPicker.getValue();
    const startMs = parseUtcDate(nextStart);
    const endMs = parseUtcDate(nextEnd);

    if (startMs === null || endMs === null || endMs <= startMs) {
      this.showToast('Ngày kết thúc phải lớn hơn ngày bắt đầu.', 'error');
      this.tlStartPicker.setValue(this.currentData.startDate, { silent: true });
      this.tlEndPicker.setValue(this.currentData.endDate, { silent: true });
      return;
    }

    this.currentData.startDate = nextStart;
    this.currentData.endDate = nextEnd;
    this.renderer.render('timeline', this.currentData, { preserveViewport: true });
    this.scheduleAutoSave();
  }

  addTimelineMilestone() {
    const rm = this.getActiveRoadmap();
    if (!rm || rm.kind !== 'timeline' || !this.currentData) return;

    const startMs = parseUtcDate(this.currentData.startDate) ?? Date.now();
    const endMs = parseUtcDate(this.currentData.endDate) ?? (startMs + 86400000 * 30);
    const midMs = Math.round((startMs + endMs) / 2);
    const dt = new Date(midMs);
    const yyyy = dt.getUTCFullYear();
    const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(dt.getUTCDate()).padStart(2, '0');

    const milestones = this.currentData.milestones || [];
    const newMs = {
      id: 'm-' + Date.now(),
      date: `${yyyy}-${mm}-${dd}`,
      title: `Mốc ${milestones.length + 1}`,
      description: '',
      color: ROADMAP_COLORS[milestones.length % ROADMAP_COLORS.length],
      status: 'todo'
    };

    milestones.push(newMs);
    this.currentData.milestones = milestones;
    this.renderer.render('timeline', this.currentData, { preserveViewport: true });
    this.selectItem('milestone', newMs.id);
    this.updateOverviewPanel();
    this.scheduleAutoSave();
  }

  cycleNodeStatus(nodeId) {
    if (!this.currentData) return;
    const node = (this.currentData.nodes || []).find(n => n.id === nodeId);
    if (!node) return;
    const order = ['todo', 'doing', 'done'];
    const curIdx = order.indexOf(node.status || 'todo');
    node.status = order[(curIdx + 1) % order.length];
    this.renderer.patchNode(node);
    if (this.selectedType === 'node' && this.selectedId === node.id) {
      this.syncStatusButtons(this.nodeStatusGroup, node.status);
    }
    this.syncSidebarProgressChip();
    this.updateOverviewPanel();
    this.scheduleAutoSave();
  }

  cycleMilestoneStatus(msId) {
    if (!this.currentData) return;
    const ms = (this.currentData.milestones || []).find(m => m.id === msId);
    if (!ms) return;
    const order = ['todo', 'doing', 'done'];
    const curIdx = order.indexOf(ms.status || 'todo');
    ms.status = order[(curIdx + 1) % order.length];
    this.renderer.patchMilestone(ms);
    if (this.selectedType === 'milestone' && this.selectedId === ms.id) {
      this.syncStatusButtons(this.msStatusGroup, ms.status);
    }
    this.syncSidebarProgressChip();
    this.updateOverviewPanel();
    this.scheduleAutoSave();
  }

  editNodeTitleQuick(nodeId) {
    this.selectItem('node', nodeId);
    requestAnimationFrame(() => {
      this.nodeTitleInput?.focus();
      this.nodeTitleInput?.select();
    });
  }

  editMilestoneTitleQuick(msId) {
    this.selectItem('milestone', msId);
    requestAnimationFrame(() => {
      this.msTitleInput?.focus();
      this.msTitleInput?.select();
    });
  }

  syncSidebarProgressChip() {
    const rm = this.getActiveRoadmap();
    if (!rm || !this.currentData) return;
    const prog = computeRoadmapProgress(rm.kind, this.currentData);
    const activeChip = this.listEl?.querySelector('.studio-rm-item.active .studio-rm-progress-chip');
    if (activeChip) {
      activeChip.textContent = `${prog.done}/${prog.total}`;
    }
  }

  /* ----------------------------------------------------------------------
   * SELECTION & INSPECTOR
   * ---------------------------------------------------------------------- */
  selectItem(type, id) {
    this.selectedType = type;
    this.selectedId = id;
    this.renderer.setSelection(type, id);

    this.panelOverview.style.display = 'none';
    this.panelNode.style.display = 'none';
    this.panelEdge.style.display = 'none';
    this.panelMilestone.style.display = 'none';

    if (type === 'node') {
      const node = (this.currentData?.nodes || []).find(n => n.id === id);
      if (!node) return this.clearSelection();
      this.panelNode.style.display = 'flex';
      this.nodeTitleInput.value = node.title || '';
      this.nodeDescInput.value = node.description || '';
      this.syncStatusButtons(this.nodeStatusGroup, node.status || 'todo');
      this.syncColorSwatches(this.nodeColorsEl, node.color || ROADMAP_COLORS[0]);
      this.setInspectorOpen(true);
    } else if (type === 'edge') {
      const edge = this.getSelectedEdge();
      if (!edge) return this.clearSelection();
      this.panelEdge.style.display = 'flex';
      this.edgeLabelInput.value = edge.label || '';
      this.edgeStyleGroup?.querySelectorAll('.insp-status-btn').forEach(btn => {
        const isArrow = btn.dataset.arrow === 'true';
        btn.classList.toggle('active', (edge.arrow !== false) === isArrow);
      });
      this.setInspectorOpen(true);
    } else if (type === 'milestone') {
      const ms = (this.currentData?.milestones || []).find(m => m.id === id);
      if (!ms) return this.clearSelection();
      this.panelMilestone.style.display = 'flex';
      this.msDatePicker.setValue(ms.date || '', { silent: true });
      this.msTitleInput.value = ms.title || '';
      this.msDescInput.value = ms.description || '';
      this.syncStatusButtons(this.msStatusGroup, ms.status || 'todo');
      this.syncColorSwatches(this.msColorsEl, ms.color || ROADMAP_COLORS[0]);
      this.setInspectorOpen(true);
    } else {
      this.clearSelection();
    }
  }

  clearSelection({ closeInspector = true } = {}) {
    this.selectedType = null;
    this.selectedId = null;
    this.renderer.setSelection(null, null);
    RoadmapDatePicker.closeActive();

    this.panelNode.style.display = 'none';
    this.panelEdge.style.display = 'none';
    this.panelMilestone.style.display = 'none';
    this.panelOverview.style.display = 'flex';
    this.updateOverviewPanel();
    if (closeInspector) {
      this.setInspectorOpen(false);
    } else if (this.btnToggleInspector) {
      this.btnToggleInspector.classList.toggle('active', this._inspectorOpen);
    }
  }

  updateOverviewPanel() {
    const rm = this.getActiveRoadmap();
    if (!rm || !this.currentData) {
      if (this.ovKindEl) this.ovKindEl.textContent = '—';
      if (this.ovVisibleCheck) this.ovVisibleCheck.checked = false;
      if (this.ovProgressBar) this.ovProgressBar.style.width = '0%';
      if (this.ovProgressText) this.ovProgressText.textContent = '0/0';
      if (this.ovNoteInput) {
        this.ovNoteInput.value = '';
        this.ovNoteInput.disabled = true;
      }
      if (this.ovNoteCountEl) this.ovNoteCountEl.textContent = '0 ký tự';
      if (this.inspectorNoteDot) this.inspectorNoteDot.style.display = 'none';
      return;
    }

    if (this.ovKindEl) {
      this.ovKindEl.textContent = rm.kind === 'timeline'
        ? 'Thanh Timeline ngang'
        : 'Sơ đồ khối (Flowchart)';
    }
    if (this.ovVisibleCheck) {
      this.ovVisibleCheck.checked = rm.is_visible === 1;
    }
    const prog = computeRoadmapProgress(rm.kind, this.currentData);
    if (this.ovProgressBar) this.ovProgressBar.style.width = `${prog.percent}%`;
    if (this.ovProgressText) this.ovProgressText.textContent = `${prog.done}/${prog.total} xong`;

    const noteVal = this.currentData.note || '';
    if (this.ovNoteInput) {
      this.ovNoteInput.disabled = false;
      if (this.ovNoteInput.value !== noteVal) {
        this.ovNoteInput.value = noteVal;
      }
    }
    if (this.ovNoteCountEl) {
      this.ovNoteCountEl.textContent = `${noteVal.length} ký tự`;
    }
    if (this.inspectorNoteDot) {
      this.inspectorNoteDot.style.display = noteVal.trim() ? 'block' : 'none';
    }
  }

  syncStatusButtons(groupEl, status) {
    groupEl?.querySelectorAll('.insp-status-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.status === status);
    });
  }

  syncColorSwatches(gridEl, activeColor) {
    gridEl?.querySelectorAll('.insp-color-swatch').forEach(sw => {
      sw.classList.toggle('active', sw.dataset.color?.toLowerCase() === (activeColor || '').toLowerCase());
    });
  }

  updateSelectedNode(patch) {
    if (this.selectedType !== 'node' || !this.selectedId || !this.currentData) return;
    const node = (this.currentData.nodes || []).find(n => n.id === this.selectedId);
    if (!node) return;
    Object.assign(node, patch);

    if (patch.status !== undefined) {
      this.syncStatusButtons(this.nodeStatusGroup, node.status);
      this.syncSidebarProgressChip();
      this.updateOverviewPanel();
    }
    if (patch.color !== undefined) this.syncColorSwatches(this.nodeColorsEl, node.color);

    this.renderer.patchNode(node);
    this.scheduleAutoSave();
  }

  getSelectedEdge() {
    if (this.selectedType !== 'edge' || !this.selectedId || !this.currentData) return null;
    return (this.currentData.edges || []).find(e => e.id === this.selectedId) || null;
  }

  updateSelectedEdge(patch) {
    const edge = this.getSelectedEdge();
    if (!edge) return;
    Object.assign(edge, patch);

    if (patch.arrow !== undefined) {
      this.edgeStyleGroup?.querySelectorAll('.insp-status-btn').forEach(btn => {
        const isArrow = btn.dataset.arrow === 'true';
        btn.classList.toggle('active', (edge.arrow !== false) === isArrow);
      });
    }

    this.renderer.patchEdge(edge);
    this.scheduleAutoSave();
  }

  updateSelectedMilestone(patch) {
    if (this.selectedType !== 'milestone' || !this.selectedId || !this.currentData) return;
    const ms = (this.currentData.milestones || []).find(m => m.id === this.selectedId);
    if (!ms) return;
    Object.assign(ms, patch);

    if (patch.status !== undefined) {
      this.syncStatusButtons(this.msStatusGroup, ms.status);
      this.syncSidebarProgressChip();
      this.updateOverviewPanel();
    }
    if (patch.color !== undefined) this.syncColorSwatches(this.msColorsEl, ms.color);

    if (patch.date !== undefined) {
      // Date affects horizontal position & anti-overlap lanes
      this.renderer.render('timeline', this.currentData, { preserveViewport: true });
      this.renderer.setSelection('milestone', ms.id);
    } else {
      this.renderer.patchMilestone(ms);
    }
    this.scheduleAutoSave();
  }

  deleteSelectedItem() {
    if (!this.selectedType || !this.selectedId || !this.currentData) return;
    const rm = this.getActiveRoadmap();
    if (!rm) return;

    if (this.selectedType === 'node') {
      const id = this.selectedId;
      this.currentData.nodes = (this.currentData.nodes || []).filter(n => n.id !== id);
      this.currentData.edges = (this.currentData.edges || []).filter(e => e.from !== id && e.to !== id);
    } else if (this.selectedType === 'edge') {
      const id = this.selectedId;
      this.currentData.edges = (this.currentData.edges || []).filter(e => e.id !== id);
    } else if (this.selectedType === 'milestone') {
      const id = this.selectedId;
      this.currentData.milestones = (this.currentData.milestones || []).filter(m => m.id !== id);
    }

    this.clearSelection();
    this.renderer.render(rm.kind, this.currentData, { preserveViewport: true });
    this.updateOverviewPanel();
    this.scheduleAutoSave();
  }

  /* ----------------------------------------------------------------------
   * EXPORT & IMPORT ROADMAP
   * ---------------------------------------------------------------------- */
  openExportModal() {
    const rm = this.getActiveRoadmap();
    if (!rm || !this.currentData || !this.exportModal) {
      this.showToast('Vui lòng chọn một lộ trình để xuất.', 'error');
      return;
    }
    this.switchExportTab('image');
    this.refreshExportPreview();
    this.exportModal.classList.add('open');
    this.exportModal.setAttribute('aria-hidden', 'false');
  }

  closeExportModal() {
    if (!this.exportModal) return;
    this.exportModal.classList.remove('open');
    this.exportModal.setAttribute('aria-hidden', 'true');
  }

  switchExportTab(tabName) {
    const isImg = tabName !== 'text';
    this.exportModal?.querySelectorAll('.export-tab-btn').forEach(btn => {
      const active = (btn.dataset.exportTab === 'image') === isImg;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    if (this.exportImgWrap) this.exportImgWrap.style.display = isImg ? 'flex' : 'none';
    if (this.exportTextWrap) this.exportTextWrap.style.display = isImg ? 'none' : 'flex';
  }

  refreshExportPreview() {
    const rm = this.getActiveRoadmap();
    if (!rm || !this.currentData) return;
    const theme = document.documentElement.getAttribute('data-theme') || 'light';

    this._exportMarkdownText = exportRoadmapToMarkdown(rm, this.currentData);
    if (this.exportTextEl) {
      this.exportTextEl.value = this._exportMarkdownText;
    }

    try {
      this._exportPngDataUrl = renderRoadmapToPngDataUrl(rm, this.currentData, theme);
      if (this.exportImgEl) {
        this.exportImgEl.src = this._exportPngDataUrl;
      }
    } catch (err) {
      console.error('Failed to render roadmap PNG preview:', err);
      this._exportPngDataUrl = null;
      this.showToast('Không thể tạo ảnh xem trước.', 'error');
    }
  }

  async exportAsPng() {
    const rm = this.getActiveRoadmap();
    if (!rm || !this.currentData) return;
    if (!this._exportPngDataUrl) {
      this.refreshExportPreview();
    }
    if (!this._exportPngDataUrl) return;

    const defaultName = `${sanitizeFilename(rm.title)}.png`;
    try {
      const savedPath = await Bridge.saveFileWithDialog({
        default_name: defaultName,
        filter_name: 'Ảnh PNG',
        extensions: ['png'],
        content_base64: this._exportPngDataUrl
      });
      if (savedPath) {
        this.showToast(`Đã lưu ảnh lộ trình: ${defaultName}`);
      }
    } catch (err) {
      console.error('Export PNG failed:', err);
      this.showToast('Lỗi khi lưu ảnh PNG: ' + err.message, 'error');
    }
  }

  async exportAsMarkdown() {
    const rm = this.getActiveRoadmap();
    if (!rm || !this.currentData) return;
    const md = this._exportMarkdownText || exportRoadmapToMarkdown(rm, this.currentData);
    const defaultName = `${sanitizeFilename(rm.title)}.md`;
    try {
      const savedPath = await Bridge.saveFileWithDialog({
        default_name: defaultName,
        filter_name: 'Văn bản Markdown',
        extensions: ['md'],
        content_text: md
      });
      if (savedPath) {
        this.showToast(`Đã lưu văn bản lộ trình: ${defaultName}`);
      }
    } catch (err) {
      console.error('Export Markdown failed:', err);
      this.showToast('Lỗi khi lưu văn bản: ' + err.message, 'error');
    }
  }

  async exportAsPlainText() {
    const rm = this.getActiveRoadmap();
    if (!rm || !this.currentData) return;
    const txt = exportRoadmapToPlainText(rm, this.currentData);
    const defaultName = `${sanitizeFilename(rm.title)}.txt`;
    try {
      const savedPath = await Bridge.saveFileWithDialog({
        default_name: defaultName,
        filter_name: 'Văn bản thuần (.txt)',
        extensions: ['txt'],
        content_text: txt
      });
      if (savedPath) {
        this.showToast(`Đã lưu tệp văn bản: ${defaultName}`);
      }
    } catch (err) {
      console.error('Export TXT failed:', err);
      this.showToast('Lỗi khi lưu tệp văn bản: ' + err.message, 'error');
    }
  }

  async exportAsDrawio() {
    const rm = this.getActiveRoadmap();
    if (!rm || !this.currentData) return;
    const xml = exportRoadmapToDrawio(rm, this.currentData);
    const defaultName = `${sanitizeFilename(rm.title)}.drawio`;
    try {
      const savedPath = await Bridge.saveFileWithDialog({
        default_name: defaultName,
        filter_name: 'Sơ đồ diagrams.net (.drawio)',
        extensions: ['drawio'],
        content_text: xml
      });
      if (savedPath) {
        this.showToast(`Đã lưu sơ đồ: ${defaultName}`);
      }
    } catch (err) {
      console.error('Export Draw.io failed:', err);
      this.showToast('Lỗi khi lưu tệp .drawio: ' + err.message, 'error');
    }
  }

  async copyExportMarkdown() {
    const rm = this.getActiveRoadmap();
    if (!rm || !this.currentData) return;
    const md = this._exportMarkdownText || exportRoadmapToMarkdown(rm, this.currentData);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(md);
      } else if (this.exportTextEl) {
        this.switchExportTab('text');
        this.exportTextEl.select();
        document.execCommand('copy');
      }
      this.showToast('Đã sao chép tóm tắt lộ trình vào clipboard!');
    } catch (err) {
      console.error('Copy failed:', err);
      this.showToast('Không thể sao chép văn bản.', 'error');
    }
  }

  async exportAsJson() {
    const rm = this.getActiveRoadmap();
    if (!rm || !this.currentData) return;
    const jsonStr = exportRoadmapToJson(rm, this.currentData);
    const defaultName = `${sanitizeFilename(rm.title)}.json`;
    try {
      const savedPath = await Bridge.saveFileWithDialog({
        default_name: defaultName,
        filter_name: 'Tệp Lộ Trình JSON',
        extensions: ['json'],
        content_text: jsonStr
      });
      if (savedPath) {
        this.showToast(`Đã xuất tệp dữ liệu: ${defaultName}`);
      }
    } catch (err) {
      console.error('Export JSON failed:', err);
      this.showToast('Lỗi khi xuất tệp JSON: ' + err.message, 'error');
    }
  }

  openImportModal() {
    if (!this.importModal) return;
    this._parsedImport = null;
    if (this.importFileStatus) this.importFileStatus.textContent = 'Chưa chọn tệp';
    if (this.importRawInput) this.importRawInput.value = '';
    if (this.importTitleInput) this.importTitleInput.value = '';
    if (this.importSingleTitleWrap) this.importSingleTitleWrap.style.display = 'none';
    if (this.importVisibleCheck) this.importVisibleCheck.checked = true;
    if (this.btnImportSubmit) this.btnImportSubmit.disabled = true;
    if (this._copyPromptTimer) {
      clearTimeout(this._copyPromptTimer);
      this._copyPromptTimer = null;
    }
    if (this.btnImportCopyPrompt) {
      this.btnImportCopyPrompt.classList.remove('is-copied');
      this.btnImportCopyPrompt.innerHTML = `${iconSvg('sparkles', 'ico ico-sm')}<span>Copy Prompt cho AI</span>`;
    }
    this.renderImportPreviewEmpty();

    this.importModal.classList.add('open');
    this.importModal.setAttribute('aria-hidden', 'false');
    setTimeout(() => this.importRawInput?.focus(), 60);
  }

  async copyAiImportPrompt() {
    const promptText = buildAiRoadmapPrompt();
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(promptText);
      } else {
        const temp = document.createElement('textarea');
        temp.value = promptText;
        temp.setAttribute('readonly', '');
        temp.style.position = 'fixed';
        temp.style.left = '-9999px';
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        temp.remove();
      }

      if (this.btnImportCopyPrompt) {
        this.btnImportCopyPrompt.classList.add('is-copied');
        this.btnImportCopyPrompt.innerHTML = `${iconSvg('check', 'ico ico-sm')}<span>Đã copy Prompt</span>`;
        if (this._copyPromptTimer) clearTimeout(this._copyPromptTimer);
        this._copyPromptTimer = setTimeout(() => {
          if (this.btnImportCopyPrompt) {
            this.btnImportCopyPrompt.classList.remove('is-copied');
            this.btnImportCopyPrompt.innerHTML = `${iconSvg('sparkles', 'ico ico-sm')}<span>Copy Prompt cho AI</span>`;
          }
          this._copyPromptTimer = null;
        }, 2200);
      }

      this.showToast('Đã sao chép Prompt! Dán vào Gemini/ChatGPT kèm lộ trình rồi dán JSON trả về vào đây.');
    } catch (err) {
      console.error('Copy AI prompt failed:', err);
      this.showToast('Không thể sao chép Prompt.', 'error');
    }
  }

  closeImportModal() {
    if (!this.importModal) return;
    this.importModal.classList.remove('open');
    this.importModal.setAttribute('aria-hidden', 'true');
  }

  renderImportPreviewEmpty() {
    if (!this.importPreviewBox) return;
    this.importPreviewBox.className = 'import-preview-card is-empty';
    this.importPreviewBox.innerHTML = '<span>Chọn tệp hoặc dán nội dung để xem trước lộ trình sẽ nạp.</span>';
  }

  async pickImportFile() {
    try {
      const content = await Bridge.openFileWithDialog({
        title: 'Chọn tệp Lộ Trình (.json, .md, .txt)',
        filter_name: 'Tệp Lộ Trình',
        extensions: ['json', 'md', 'txt']
      });
      if (content === null || content === undefined) return;
      if (this.importFileStatus) {
        this.importFileStatus.textContent = `Đã đọc tệp (${content.length} ký tự)`;
      }
      if (this.importRawInput) {
        this.importRawInput.value = content;
      }
      this.handleImportTextChange();
    } catch (err) {
      console.error('Failed to pick import file:', err);
      this.showToast('Không thể đọc tệp đã chọn: ' + err.message, 'error');
    }
  }

  handleImportTextChange() {
    const raw = this.importRawInput?.value || '';
    if (!raw.trim()) {
      this._parsedImport = null;
      if (this.importSingleTitleWrap) this.importSingleTitleWrap.style.display = 'none';
      if (this.btnImportSubmit) this.btnImportSubmit.disabled = true;
      this.renderImportPreviewEmpty();
      return;
    }

    try {
      const parsed = parseImportedRoadmap(raw);
      this._parsedImport = parsed;
      const items = parsed.items || [];

      if (this.btnImportSubmit) this.btnImportSubmit.disabled = items.length === 0;

      if (items.length === 1) {
        if (this.importSingleTitleWrap) this.importSingleTitleWrap.style.display = 'flex';
        if (this.importTitleInput) this.importTitleInput.value = items[0].title || 'Lộ trình đã nạp';
      } else {
        if (this.importSingleTitleWrap) this.importSingleTitleWrap.style.display = 'none';
      }

      if (this.importPreviewBox) {
        this.importPreviewBox.className = 'import-preview-card';
        this.importPreviewBox.innerHTML = '';

        const headerDiv = document.createElement('div');
        const strong = document.createElement('strong');
        strong.textContent = items.length === 1
          ? `✓ Sẵn sàng nạp: "${items[0].title}"`
          : `✓ Sẵn sàng nạp ${items.length} lộ trình`;
        headerDiv.appendChild(strong);
        this.importPreviewBox.appendChild(headerDiv);

        const metaDiv = document.createElement('div');
        metaDiv.className = 'import-preview-meta';
        if (items.length === 1) {
          const it = items[0];
          const kindTxt = it.kind === 'timeline' ? 'Dạng 2: Timeline' : 'Dạng 1: Sơ đồ khối';
          const countTxt = it.kind === 'timeline'
            ? `${(it.data.milestones || []).length} cột mốc`
            : `${(it.data.nodes || []).length} khung, ${(it.data.edges || []).length} đường nối`;
          const noteTxt = (it.data.note || '').trim() ? 'Có ghi chú tổng' : 'Không có ghi chú tổng';

          [kindTxt, countTxt, noteTxt].forEach(txt => {
            const sp = document.createElement('span');
            sp.textContent = txt;
            metaDiv.appendChild(sp);
          });
        } else {
          const names = items.slice(0, 3).map(it => it.title).join(', ');
          const extra = items.length > 3 ? ` và ${items.length - 3} lộ trình khác` : '';
          metaDiv.textContent = `Bao gồm: ${names}${extra}`;
        }
        this.importPreviewBox.appendChild(metaDiv);
      }
    } catch (err) {
      this._parsedImport = null;
      if (this.importSingleTitleWrap) this.importSingleTitleWrap.style.display = 'none';
      if (this.btnImportSubmit) this.btnImportSubmit.disabled = true;
      if (this.importPreviewBox) {
        this.importPreviewBox.className = 'import-preview-card is-error';
        this.importPreviewBox.textContent = `✕ ${err.message}`;
      }
    }
  }

  async submitImportModal() {
    if (!this._parsedImport || !this._parsedImport.items?.length) return;
    const isVisible = this.importVisibleCheck?.checked ? 1 : 0;
    const items = this._parsedImport.items;

    try {
      await this.flushPendingSave();
      let lastCreatedId = null;
      let lastCreatedTitle = '';
      const createdIds = [];
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const title = items.length === 1
          ? ((this.importTitleInput?.value || '').trim() || item.title || 'Lộ trình đã nạp')
          : (item.title || `Lộ trình ${i + 1}`);
        lastCreatedTitle = title;
        const created = await Bridge.invoke('create_roadmap', {
          title,
          kind: item.kind,
          is_visible: isVisible,
          data_json: JSON.stringify(item.data)
        });
        if (created?.id) {
          lastCreatedId = created.id;
          createdIds.push(created.id);
        }
      }

      this.closeImportModal();
      await this.loadRoadmaps(lastCreatedId);
      createdIds.forEach((cid) => this.scheduleDriveSync(cid));
      this.showToast(
        items.length === 1
          ? `Đã nạp thành công lộ trình "${lastCreatedTitle}"`
          : `Đã nạp thành công ${items.length} lộ trình`
      );
    } catch (err) {
      console.error('Failed to import roadmap:', err);
      this.showToast('Lỗi khi nạp lộ trình: ' + err.message, 'error');
    }
  }

  /* ----------------------------------------------------------------------
   * GOOGLE DRIVE FOR DESKTOP SYNC
   * ---------------------------------------------------------------------- */
  loadDriveConfig() {
    const defaults = {
      enabled: false,
      directory: '',
      autoSync: true,
      timelineFormat: 'drawio_txt',
      includePng: false,
      deleteOnRemove: false,
      lastSyncAt: null
    };
    try {
      const raw = localStorage.getItem(GDRIVE_CONFIG_STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return {
        ...defaults,
        ...parsed,
        enabled: Boolean(parsed.enabled && parsed.directory),
        directory: typeof parsed.directory === 'string' ? parsed.directory : ''
      };
    } catch {
      return defaults;
    }
  }

  saveDriveConfig() {
    try {
      localStorage.setItem(GDRIVE_CONFIG_STORAGE_KEY, JSON.stringify(this._gdriveConfig));
    } catch (err) {
      console.warn('Failed to persist Google Drive config:', err);
    }
  }

  loadDriveManifest() {
    try {
      const raw = localStorage.getItem(GDRIVE_MANIFEST_STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  saveDriveManifest() {
    try {
      localStorage.setItem(GDRIVE_MANIFEST_STORAGE_KEY, JSON.stringify(this._gdriveManifest));
    } catch (err) {
      console.warn('Failed to persist Google Drive manifest:', err);
    }
  }

  async verifyDriveDirectoryOnStartup() {
    this.refreshDriveStatusUi();
    if (!this._gdriveConfig.enabled || !this._gdriveConfig.directory) return;
    try {
      const exists = await Bridge.checkDirectoryExists(this._gdriveConfig.directory);
      if (!exists) {
        this._driveSyncState = 'error';
        this._driveSyncMessage = 'Không tìm thấy thư mục Drive. Hãy kiểm tra Google Drive for Desktop đã bật chưa.';
        this.refreshDriveStatusUi();
      }
    } catch {
      // Ignore startup check failures
    }
  }

  refreshDriveStatusUi() {
    const cfg = this._gdriveConfig;
    const isConnected = Boolean(cfg.enabled && cfg.directory);

    if (this.btnGdrive && this.gdriveSidebarDot && this.gdriveSidebarLabel) {
      this.btnGdrive.classList.remove('is-connected', 'is-warning');
      this.gdriveSidebarDot.className = 'gdrive-status-dot';

      let labelText = 'Drive chưa kết nối';
      let dotState = '';
      if (!isConnected) {
        labelText = 'Drive chưa kết nối';
      } else if (this._driveSyncState === 'syncing') {
        this.btnGdrive.classList.add('is-connected');
        this.gdriveSidebarDot.classList.add('syncing');
        labelText = 'Drive · Đang đồng bộ...';
        dotState = 'syncing';
      } else if (this._driveSyncState === 'error') {
        this.btnGdrive.classList.add('is-warning');
        this.gdriveSidebarDot.classList.add('error');
        labelText = 'Drive · Chưa sẵn sàng';
        dotState = 'error';
      } else {
        this.btnGdrive.classList.add('is-connected');
        this.gdriveSidebarDot.classList.add('connected');
        labelText = cfg.autoSync ? 'Drive · Tự đồng bộ' : 'Drive · Đã kết nối';
        dotState = 'connected';
      }

      this.gdriveSidebarLabel.textContent = labelText;
      this.btnGdrive.title = labelText;
      if (this.gdriveFooterStatus) this.gdriveFooterStatus.textContent = labelText;
      if (this.gdriveFooterDot) {
        this.gdriveFooterDot.className = `gdrive-footer-dot ${dotState}`.trim();
      }
    }

    if (this.gdriveDirDisplay) {
      if (isConnected) {
        this.gdriveDirDisplay.textContent = cfg.directory;
        this.gdriveDirDisplay.classList.remove('is-empty');
      } else {
        this.gdriveDirDisplay.textContent = 'Chưa chọn thư mục đồng bộ';
        this.gdriveDirDisplay.classList.add('is-empty');
      }
    }

    if (this.btnGdriveOpenDir) this.btnGdriveOpenDir.disabled = !isConnected;
    if (this.btnGdriveSyncNow) this.btnGdriveSyncNow.disabled = !isConnected || this.roadmaps.length === 0;
    if (this.btnGdriveDisconnect) this.btnGdriveDisconnect.style.display = isConnected ? 'inline-flex' : 'none';

    if (this.gdriveAutoSyncCheck) this.gdriveAutoSyncCheck.checked = Boolean(cfg.autoSync);
    if (this.gdriveTimelineFormatSelect) this.gdriveTimelineFormatSelect.value = cfg.timelineFormat || 'drawio_txt';
    if (this.gdriveIncludePngCheck) this.gdriveIncludePngCheck.checked = Boolean(cfg.includePng);
    if (this.gdriveDeleteOnRemoveCheck) this.gdriveDeleteOnRemoveCheck.checked = Boolean(cfg.deleteOnRemove);

    if (this.gdriveSyncStatusBox) {
      this.gdriveSyncStatusBox.className = 'gdrive-sync-status-box';
      if (!isConnected) {
        this.gdriveSyncStatusBox.textContent = 'Trạng thái: Chưa kết nối thư mục Google Drive.';
      } else if (this._driveSyncState === 'error') {
        this.gdriveSyncStatusBox.classList.add('is-error');
        this.gdriveSyncStatusBox.textContent = this._driveSyncMessage || 'Lỗi đồng bộ Google Drive.';
      } else if (this._driveSyncState === 'syncing') {
        this.gdriveSyncStatusBox.textContent = 'Đang đồng bộ tệp vào thư mục Google Drive...';
      } else {
        this.gdriveSyncStatusBox.classList.add('is-ok');
        if (this._driveSyncMessage) {
          this.gdriveSyncStatusBox.textContent = this._driveSyncMessage;
        } else if (cfg.lastSyncAt) {
          const dt = new Date(cfg.lastSyncAt);
          const hh = String(dt.getHours()).padStart(2, '0');
          const mm = String(dt.getMinutes()).padStart(2, '0');
          const dd = String(dt.getDate()).padStart(2, '0');
          const mo = String(dt.getMonth() + 1).padStart(2, '0');
          this.gdriveSyncStatusBox.textContent = `Đã kết nối • Đồng bộ gần nhất lúc ${hh}:${mm} (${dd}/${mo}).`;
        } else {
          this.gdriveSyncStatusBox.textContent = 'Đã kết nối thư mục Google Drive. Bấm "Đồng bộ tất cả ngay" để xuất lần đầu.';
        }
      }
    }
  }

  openGdriveModal() {
    if (!this.gdriveModal) return;
    this.refreshDriveStatusUi();
    this.gdriveModal.classList.add('open');
    this.gdriveModal.setAttribute('aria-hidden', 'false');
  }

  closeGdriveModal() {
    if (!this.gdriveModal) return;
    this.gdriveModal.classList.remove('open');
    this.gdriveModal.setAttribute('aria-hidden', 'true');
  }

  async pickGdriveDirectory() {
    try {
      let defaultPath = this._gdriveConfig.directory || '';
      if (!defaultPath) {
        defaultPath = (await Bridge.detectGoogleDriveDirectory()) || '';
      }
      const picked = await Bridge.pickExportDirectory(defaultPath);
      if (!picked) return;

      this._gdriveConfig.directory = picked;
      this._gdriveConfig.enabled = true;
      this._driveSyncState = 'idle';
      this._driveSyncMessage = '';
      this.saveDriveConfig();
      this.refreshDriveStatusUi();

      if (this.roadmaps.length > 0) {
        await this.syncAllRoadmapsToDrive({ silent: false });
      } else {
        this.showToast('Đã kết nối thư mục Google Drive!');
      }
    } catch (err) {
      console.error('Failed to pick Google Drive directory:', err);
      this.showToast('Không thể chọn thư mục Google Drive: ' + err.message, 'error');
    }
  }

  async openGdriveDirectory() {
    if (!this._gdriveConfig.directory) return;
    try {
      await Bridge.openExportDirectory(this._gdriveConfig.directory);
    } catch (err) {
      console.error('Failed to open Drive folder:', err);
      this.showToast('Không thể mở thư mục Google Drive.', 'error');
    }
  }

  disconnectGdrive() {
    if (this._driveSyncTimer) {
      clearTimeout(this._driveSyncTimer);
      this._driveSyncTimer = null;
    }
    this._pendingDriveSyncIds.clear();
    this._gdriveConfig.enabled = false;
    this._gdriveConfig.directory = '';
    this._gdriveConfig.lastSyncAt = null;
    this._driveSyncState = 'idle';
    this._driveSyncMessage = '';
    this.saveDriveConfig();
    this.refreshDriveStatusUi();
    this.showToast('Đã ngắt kết nối thư mục Google Drive.');
  }

  getDriveFolderName(rm) {
    const base = sanitizeFolderName(rm?.title || 'Lộ trình');
    const lowerBase = base.toLowerCase();
    const sameBaseCount = this.roadmaps.filter(
      (item) => sanitizeFolderName(item?.title || 'Lộ trình').toLowerCase() === lowerBase
    ).length;
    if (sameBaseCount > 1 && rm?.id) {
      const suffix = sanitizeFilename(String(rm.id).slice(-6)) || '1';
      return `${base} (${suffix})`;
    }
    return base;
  }

  getDriveManifestEntry(roadmapId) {
    const raw = this._gdriveManifest?.[roadmapId];
    if (!raw) return { folder: null, files: [] };
    if (Array.isArray(raw)) {
      return { folder: null, files: raw };
    }
    return {
      folder: typeof raw.folder === 'string' && raw.folder.trim() ? raw.folder : null,
      files: Array.isArray(raw.files) ? raw.files : []
    };
  }

  getDriveBaseFilename(rm) {
    const base = sanitizeFilename(rm?.title || 'lo-trinh');
    const sameBaseCount = this.roadmaps.filter((item) => sanitizeFilename(item?.title || 'lo-trinh') === base).length;
    if (sameBaseCount > 1 && rm?.id) {
      const suffix = sanitizeFilename(String(rm.id).slice(-6)) || '1';
      return `${base}-${suffix}`;
    }
    return base;
  }

  buildDriveTargetFiles(rm, dataObj) {
    const base = this.getDriveBaseFilename(rm);
    const kind = rm?.kind === 'timeline' ? 'timeline' : 'flowchart';
    const files = [];

    if (kind === 'flowchart') {
      files.push({
        filename: `${base}.drawio`,
        binary: false,
        content: exportRoadmapToDrawio(rm, dataObj)
      });
    } else {
      const fmt = this._gdriveConfig.timelineFormat || 'drawio_txt';
      if (fmt === 'drawio' || fmt === 'drawio_txt') {
        files.push({
          filename: `${base}.drawio`,
          binary: false,
          content: exportRoadmapToDrawio(rm, dataObj)
        });
      }
      if (fmt === 'txt' || fmt === 'drawio_txt') {
        files.push({
          filename: `${base}.txt`,
          binary: false,
          content: exportRoadmapToPlainText(rm, dataObj)
        });
      }
      if (fmt === 'md') {
        files.push({
          filename: `${base}.md`,
          binary: false,
          content: exportRoadmapToMarkdown(rm, dataObj)
        });
      }
    }

    if (this._gdriveConfig.includePng) {
      const theme = document.documentElement.getAttribute('data-theme') || 'light';
      files.push({
        filename: `${base}.png`,
        binary: true,
        content: renderRoadmapToPngDataUrl(rm, dataObj, theme)
      });
    }

    return files;
  }

  async syncSingleRoadmapToDrive(rm) {
    const cfg = this._gdriveConfig;
    if (!cfg.enabled || !cfg.directory || !rm) return false;

    const dirExists = await Bridge.checkDirectoryExists(cfg.directory);
    if (!dirExists) {
      throw new Error('Không tìm thấy thư mục Google Drive. Hãy kiểm tra ổ Drive trên máy.');
    }

    const folderName = this.getDriveFolderName(rm);
    const subDir = await Bridge.ensureExportSubdirectory(cfg.directory, folderName);

    const dataObj = parseRoadmapData(rm.kind, rm.data_json);
    const targetFiles = this.buildDriveTargetFiles(rm, dataObj);

    for (const file of targetFiles) {
      if (file.binary) {
        await Bridge.saveExportedBinaryFile(subDir, file.filename, file.content);
      } else {
        await Bridge.saveExportedFileStrict(subDir, file.filename, file.content);
      }
    }

    const newNames = new Set(targetFiles.map((f) => f.filename));
    const prev = this.getDriveManifestEntry(rm.id);

    if (prev.folder === folderName) {
      // Same folder: remove only stale files inside this roadmap's folder
      for (const oldName of prev.files) {
        if (!newNames.has(oldName)) {
          try {
            await Bridge.deleteExportedFile(subDir, oldName);
          } catch (delErr) {
            console.warn(`Could not remove stale Drive file "${oldName}":`, delErr);
          }
        }
      }
    } else if (prev.files.length > 0) {
      // Migrating from flat root or renamed folder: clean up old files & old empty folder
      let oldTargetDir = cfg.directory;
      if (prev.folder) {
        try {
          oldTargetDir = await Bridge.resolveExistingSubdirectory(cfg.directory, prev.folder);
        } catch {
          oldTargetDir = null;
        }
      }
      if (oldTargetDir) {
        for (const oldName of prev.files) {
          try {
            await Bridge.deleteExportedFile(oldTargetDir, oldName);
          } catch (delErr) {
            console.warn(`Could not remove old Drive file "${oldName}":`, delErr);
          }
        }
      }
      if (prev.folder) {
        try {
          await Bridge.removeEmptyDirectory(cfg.directory, prev.folder);
        } catch (dirErr) {
          console.warn(`Could not remove old empty folder "${prev.folder}":`, dirErr);
        }
      }
    }

    this._gdriveManifest[rm.id] = {
      folder: folderName,
      files: Array.from(newNames)
    };
    this.saveDriveManifest();
    return true;
  }

  scheduleDriveSync(roadmapId) {
    const cfg = this._gdriveConfig;
    if (!cfg.enabled || !cfg.directory || !cfg.autoSync || !roadmapId) return;

    this._pendingDriveSyncIds.add(roadmapId);
    if (this._driveSyncTimer) clearTimeout(this._driveSyncTimer);
    this._driveSyncTimer = setTimeout(() => {
      this._driveSyncTimer = null;
      this.flushPendingDriveSync();
    }, 700);
  }

  cancelDriveSyncFor(roadmapId) {
    this._pendingDriveSyncIds.delete(roadmapId);
  }

  async flushPendingDriveSync() {
    if (this._driveSyncTimer) {
      clearTimeout(this._driveSyncTimer);
      this._driveSyncTimer = null;
    }
    if (this._pendingDriveSyncIds.size === 0) return;
    const cfg = this._gdriveConfig;
    if (!cfg.enabled || !cfg.directory) {
      this._pendingDriveSyncIds.clear();
      return;
    }

    const ids = Array.from(this._pendingDriveSyncIds);
    this._pendingDriveSyncIds.clear();

    this._driveSyncState = 'syncing';
    this._driveSyncMessage = '';
    this.refreshDriveStatusUi();

    try {
      for (const id of ids) {
        const rm = this.roadmaps.find((r) => r.id === id);
        if (rm) {
          await this.syncSingleRoadmapToDrive(rm);
        }
      }
      this._gdriveConfig.lastSyncAt = new Date().toISOString();
      this.saveDriveConfig();
      this._driveSyncState = 'idle';
      this._driveSyncMessage = '';
      this.refreshDriveStatusUi();
    } catch (err) {
      console.error('Google Drive auto-sync failed:', err);
      this._driveSyncState = 'error';
      this._driveSyncMessage = err.message || 'Lỗi khi đồng bộ lên Google Drive.';
      this.refreshDriveStatusUi();
    }
  }

  async syncAllRoadmapsToDrive({ silent = false } = {}) {
    const cfg = this._gdriveConfig;
    if (!cfg.enabled || !cfg.directory) return;

    await this.flushPendingSave();
    this._pendingDriveSyncIds.clear();
    if (this._driveSyncTimer) {
      clearTimeout(this._driveSyncTimer);
      this._driveSyncTimer = null;
    }

    this._driveSyncState = 'syncing';
    this._driveSyncMessage = '';
    this.refreshDriveStatusUi();

    try {
      const dirExists = await Bridge.checkDirectoryExists(cfg.directory);
      if (!dirExists) {
        throw new Error('Không tìm thấy thư mục Google Drive. Hãy kiểm tra Google Drive for Desktop.');
      }

      let totalFiles = 0;
      for (const rm of this.roadmaps) {
        const dataObj = parseRoadmapData(rm.kind, rm.data_json);
        totalFiles += this.buildDriveTargetFiles(rm, dataObj).length;
        await this.syncSingleRoadmapToDrive(rm);
      }

      this._gdriveConfig.lastSyncAt = new Date().toISOString();
      this.saveDriveConfig();
      this._driveSyncState = 'idle';
      this._driveSyncMessage = `Đã đồng bộ ${this.roadmaps.length} lộ trình (${totalFiles} tệp) vào Google Drive.`;
      this.refreshDriveStatusUi();

      if (!silent) {
        this.showToast(`Đã đồng bộ ${this.roadmaps.length} lộ trình lên Google Drive!`);
      }
    } catch (err) {
      console.error('Sync all roadmaps to Drive failed:', err);
      this._driveSyncState = 'error';
      this._driveSyncMessage = err.message || 'Không thể đồng bộ lên Google Drive.';
      this.refreshDriveStatusUi();
      if (!silent) {
        this.showToast(this._driveSyncMessage, 'error');
      }
    }
  }

  async handleRoadmapDeletedDriveSync(rm) {
    if (!rm) return;
    const prev = this.getDriveManifestEntry(rm.id);
    const cfg = this._gdriveConfig;

    if (cfg.enabled && cfg.directory && cfg.deleteOnRemove && prev.files.length > 0) {
      try {
        const dirExists = await Bridge.checkDirectoryExists(cfg.directory);
        if (dirExists) {
          const targetDir = prev.folder
            ? await Bridge.resolveExistingSubdirectory(cfg.directory, prev.folder)
            : cfg.directory;
          if (targetDir) {
            for (const fname of prev.files) {
              try {
                await Bridge.deleteExportedFile(targetDir, fname);
              } catch (err) {
                console.warn(`Failed to delete Drive file "${fname}":`, err);
              }
            }
          }
          if (prev.folder) {
            await Bridge.removeEmptyDirectory(cfg.directory, prev.folder);
          }
        }
      } catch (err) {
        console.warn('Could not clean up Drive files after roadmap deletion:', err);
      }
    }

    delete this._gdriveManifest[rm.id];
    this.saveDriveManifest();
  }

  /* ----------------------------------------------------------------------
   * CONFIRMATION & TOAST
   * ---------------------------------------------------------------------- */
  confirmAction(message) {
    if (!this.confirmModal || !this.confirmMsgEl) return Promise.resolve(false);
    this.confirmMsgEl.textContent = message;
    this.confirmModal.classList.add('open');
    this.confirmModal.setAttribute('aria-hidden', 'false');
    return new Promise(resolve => {
      this._confirmResolve = resolve;
    });
  }

  resolveConfirm(answer) {
    if (this.confirmModal) {
      this.confirmModal.classList.remove('open');
      this.confirmModal.setAttribute('aria-hidden', 'true');
    }
    if (this._confirmResolve) {
      const fn = this._confirmResolve;
      this._confirmResolve = null;
      fn(Boolean(answer));
    }
  }

  showToast(message, type = 'info') {
    const toast = document.getElementById('studio-toast');
    const text = document.getElementById('studio-toast-text');
    if (!toast || !text) return;
    text.textContent = message;
    toast.className = `studio-toast show ${type}`;
    if (this._toastTimer) clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      toast.classList.remove('show');
    }, 2800);
  }
}

function startRoadmapStudio() {
  if (!window.roadmapStudio) {
    window.roadmapStudio = new RoadmapStudioApp();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startRoadmapStudio);
} else {
  startRoadmapStudio();
}
