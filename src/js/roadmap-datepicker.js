/**
 * TodoLite - Custom Vietnamese 3-Level Date Picker (Days -> Months -> Years)
 * Replaces native <input type="date"> with an intuitive, theme-aware popover.
 */

const WEEKDAYS_VN = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function pad2(n) {
  return String(n).padStart(2, '0');
}

function toIsoDate(year, month1, day) {
  return `${year}-${pad2(month1)}-${pad2(day)}`;
}

function parseIsoParts(isoStr) {
  if (typeof isoStr !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(year, month - 1, day);
  if (
    dt.getFullYear() !== year ||
    dt.getMonth() !== month - 1 ||
    dt.getDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

function formatDisplayDate(isoStr) {
  const p = parseIsoParts(isoStr);
  if (!p) return '';
  return `${pad2(p.day)}/${pad2(p.month)}/${p.year}`;
}

function getTodayParts() {
  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate()
  };
}

export class RoadmapDatePicker {
  static activeInstance = null;

  static closeActive() {
    if (RoadmapDatePicker.activeInstance) {
      RoadmapDatePicker.activeInstance.close();
    }
  }

  constructor(mountEl, options = {}) {
    this.mountEl = mountEl;
    this.onChange = options.onChange || null;
    this.ariaLabel = options.ariaLabel || 'Chọn ngày';
    this.placeholder = options.placeholder || 'Chọn ngày...';
    this.quickMode = options.quickMode || 'default'; // 'default' | 'start' | 'end'

    const initialParts = parseIsoParts(options.value) || getTodayParts();
    this.value = options.value && parseIsoParts(options.value) ? options.value : '';
    this.viewYear = initialParts.year;
    this.viewMonth = initialParts.month;
    this.viewMode = 'days'; // 'days' | 'months' | 'years'
    this.isOpen = false;

    this.triggerBtn = null;
    this.labelSpan = null;
    this.popoverEl = null;

    this._onDocPointerDown = this._handleDocPointerDown.bind(this);
    this._onWindowResize = () => {
      if (this.isOpen) this._positionPopover();
    };

    this._buildTrigger();
    this._updateTriggerLabel();
  }

  _buildTrigger() {
    if (!this.mountEl) return;
    this.mountEl.innerHTML = '';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'rm-dp-trigger';
    btn.setAttribute('aria-label', this.ariaLabel);
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-expanded', 'false');

    const textSpan = document.createElement('span');
    textSpan.className = 'rm-dp-trigger-text';

    const iconWrap = document.createElement('span');
    iconWrap.className = 'rm-dp-trigger-icon';
    iconWrap.setAttribute('aria-hidden', 'true');
    iconWrap.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>`;

    btn.appendChild(textSpan);
    btn.appendChild(iconWrap);
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.isOpen) {
        this.close();
      } else {
        this.open();
      }
    });

    this.triggerBtn = btn;
    this.labelSpan = textSpan;
    this.mountEl.appendChild(btn);
  }

  _updateTriggerLabel() {
    if (!this.labelSpan || !this.triggerBtn) return;
    const formatted = formatDisplayDate(this.value);
    if (formatted) {
      this.labelSpan.textContent = formatted;
      this.triggerBtn.classList.remove('is-placeholder');
    } else {
      this.labelSpan.textContent = this.placeholder;
      this.triggerBtn.classList.add('is-placeholder');
    }
  }

  getValue() {
    return this.value;
  }

  setValue(isoStr, { silent = true } = {}) {
    const parts = parseIsoParts(isoStr);
    this.value = parts ? toIsoDate(parts.year, parts.month, parts.day) : '';
    if (parts) {
      this.viewYear = parts.year;
      this.viewMonth = parts.month;
    }
    this._updateTriggerLabel();
    if (this.isOpen) {
      this._renderPopoverContent();
    }
    if (!silent && this.onChange && this.value) {
      this.onChange(this.value);
    }
  }

  open() {
    if (this.isOpen || !this.triggerBtn) return;
    if (RoadmapDatePicker.activeInstance && RoadmapDatePicker.activeInstance !== this) {
      RoadmapDatePicker.activeInstance.close();
    }

    const parts = parseIsoParts(this.value) || getTodayParts();
    this.viewYear = parts.year;
    this.viewMonth = parts.month;
    this.viewMode = 'days';

    if (!this.popoverEl) {
      this.popoverEl = document.createElement('div');
      this.popoverEl.className = 'rm-dp-popover';
      this.popoverEl.setAttribute('role', 'dialog');
      this.popoverEl.setAttribute('aria-label', this.ariaLabel);
      this.popoverEl.addEventListener('pointerdown', (e) => e.stopPropagation());
    }

    document.body.appendChild(this.popoverEl);
    this.isOpen = true;
    RoadmapDatePicker.activeInstance = this;
    this.triggerBtn.classList.add('is-open');
    this.triggerBtn.setAttribute('aria-expanded', 'true');

    this._renderPopoverContent();
    this._positionPopover();

    requestAnimationFrame(() => {
      this.popoverEl?.classList.add('open');
    });

    document.addEventListener('pointerdown', this._onDocPointerDown);
    window.addEventListener('resize', this._onWindowResize);
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    if (RoadmapDatePicker.activeInstance === this) {
      RoadmapDatePicker.activeInstance = null;
    }
    this.triggerBtn?.classList.remove('is-open');
    this.triggerBtn?.setAttribute('aria-expanded', 'false');

    if (this.popoverEl) {
      this.popoverEl.classList.remove('open');
      this.popoverEl.remove();
    }

    document.removeEventListener('pointerdown', this._onDocPointerDown);
    window.removeEventListener('resize', this._onWindowResize);
  }

  destroy() {
    this.close();
    if (this.mountEl) {
      this.mountEl.innerHTML = '';
    }
    this.popoverEl = null;
  }

  _handleDocPointerDown(e) {
    if (!this.isOpen) return;
    if (this.triggerBtn?.contains(e.target)) return;
    if (this.popoverEl?.contains(e.target)) return;
    this.close();
  }

  _positionPopover() {
    if (!this.triggerBtn || !this.popoverEl) return;
    const tr = this.triggerBtn.getBoundingClientRect();
    const popW = 264;
    const popH = this.popoverEl.offsetHeight || 310;
    const margin = 8;

    let left = tr.left;
    if (left + popW > window.innerWidth - margin) {
      left = Math.max(margin, tr.right - popW);
    }
    if (left < margin) left = margin;

    let top = tr.bottom + 6;
    if (top + popH > window.innerHeight - margin) {
      const aboveTop = tr.top - popH - 6;
      top = aboveTop >= margin ? aboveTop : Math.max(margin, window.innerHeight - popH - margin);
    }

    this.popoverEl.style.left = `${Math.round(left)}px`;
    this.popoverEl.style.top = `${Math.round(top)}px`;
  }

  _selectIso(isoStr) {
    const parts = parseIsoParts(isoStr);
    if (!parts) return;
    this.value = toIsoDate(parts.year, parts.month, parts.day);
    this.viewYear = parts.year;
    this.viewMonth = parts.month;
    this._updateTriggerLabel();
    this.close();
    if (this.onChange) {
      this.onChange(this.value);
    }
  }

  _renderPopoverContent() {
    if (!this.popoverEl) return;
    this.popoverEl.innerHTML = '';

    const header = document.createElement('div');
    header.className = 'rm-dp-header';

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'rm-dp-nav-btn';
    prevBtn.textContent = '‹';
    prevBtn.title = 'Trước';

    const titleBtn = document.createElement('button');
    titleBtn.type = 'button';
    titleBtn.className = 'rm-dp-title-btn';

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'rm-dp-nav-btn';
    nextBtn.textContent = '›';
    nextBtn.title = 'Sau';

    if (this.viewMode === 'days') {
      titleBtn.textContent = `Tháng ${this.viewMonth}, ${this.viewYear} ▾`;
      titleBtn.title = 'Chọn nhanh Tháng';
      titleBtn.addEventListener('click', () => {
        this.viewMode = 'months';
        this._renderPopoverContent();
      });
      prevBtn.addEventListener('click', () => {
        if (this.viewMonth === 1) {
          this.viewMonth = 12;
          this.viewYear -= 1;
        } else {
          this.viewMonth -= 1;
        }
        this._renderPopoverContent();
      });
      nextBtn.addEventListener('click', () => {
        if (this.viewMonth === 12) {
          this.viewMonth = 1;
          this.viewYear += 1;
        } else {
          this.viewMonth += 1;
        }
        this._renderPopoverContent();
      });
    } else if (this.viewMode === 'months') {
      titleBtn.textContent = `${this.viewYear} ▾`;
      titleBtn.title = 'Chọn nhanh Năm';
      titleBtn.addEventListener('click', () => {
        this.viewMode = 'years';
        this._renderPopoverContent();
      });
      prevBtn.addEventListener('click', () => {
        this.viewYear -= 1;
        this._renderPopoverContent();
      });
      nextBtn.addEventListener('click', () => {
        this.viewYear += 1;
        this._renderPopoverContent();
      });
    } else {
      const startYear = Math.floor(this.viewYear / 12) * 12;
      titleBtn.textContent = `${startYear} – ${startYear + 11}`;
      titleBtn.classList.add('is-static');
      prevBtn.addEventListener('click', () => {
        this.viewYear -= 12;
        this._renderPopoverContent();
      });
      nextBtn.addEventListener('click', () => {
        this.viewYear += 12;
        this._renderPopoverContent();
      });
    }

    header.appendChild(prevBtn);
    header.appendChild(titleBtn);
    header.appendChild(nextBtn);
    this.popoverEl.appendChild(header);

    if (this.viewMode === 'days') {
      this._renderDaysGrid();
    } else if (this.viewMode === 'months') {
      this._renderMonthsGrid();
    } else {
      this._renderYearsGrid();
    }

    // Quick Footer
    const footer = document.createElement('div');
    footer.className = 'rm-dp-footer';

    const todayBtn = document.createElement('button');
    todayBtn.type = 'button';
    todayBtn.className = 'rm-dp-quick-btn primary';
    todayBtn.textContent = 'Hôm nay';
    todayBtn.addEventListener('click', () => {
      const t = getTodayParts();
      this._selectIso(toIsoDate(t.year, t.month, t.day));
    });
    footer.appendChild(todayBtn);

    const quickGroup = document.createElement('div');
    quickGroup.className = 'rm-dp-quick-group';

    if (this.quickMode === 'start' || this.quickMode === 'default') {
      const jan1Btn = document.createElement('button');
      jan1Btn.type = 'button';
      jan1Btn.className = 'rm-dp-quick-btn';
      jan1Btn.textContent = 'Đầu năm';
      jan1Btn.title = `01/01/${this.viewYear}`;
      jan1Btn.addEventListener('click', () => {
        this._selectIso(toIsoDate(this.viewYear, 1, 1));
      });
      quickGroup.appendChild(jan1Btn);
    }

    if (this.quickMode === 'end' || this.quickMode === 'default') {
      const dec31Btn = document.createElement('button');
      dec31Btn.type = 'button';
      dec31Btn.className = 'rm-dp-quick-btn';
      dec31Btn.textContent = 'Cuối năm';
      dec31Btn.title = `31/12/${this.viewYear}`;
      dec31Btn.addEventListener('click', () => {
        this._selectIso(toIsoDate(this.viewYear, 12, 31));
      });
      quickGroup.appendChild(dec31Btn);
    }

    footer.appendChild(quickGroup);
    this.popoverEl.appendChild(footer);
    this._positionPopover();
  }

  _renderDaysGrid() {
    const weekdays = document.createElement('div');
    weekdays.className = 'rm-dp-weekdays';
    WEEKDAYS_VN.forEach((lbl, idx) => {
      const sp = document.createElement('span');
      sp.textContent = lbl;
      if (idx >= 5) sp.className = 'is-weekend';
      weekdays.appendChild(sp);
    });
    this.popoverEl.appendChild(weekdays);

    const grid = document.createElement('div');
    grid.className = 'rm-dp-grid is-days';

    const firstDayOfMonth = new Date(this.viewYear, this.viewMonth - 1, 1);
    const startOffset = (firstDayOfMonth.getDay() + 6) % 7; // Monday = 0, Sunday = 6
    const daysInMonth = new Date(this.viewYear, this.viewMonth, 0).getDate();
    const prevMonthDays = new Date(this.viewYear, this.viewMonth - 1, 0).getDate();

    const today = getTodayParts();
    const todayIso = toIsoDate(today.year, today.month, today.day);
    const selectedIso = this.value;

    for (let i = 0; i < 42; i++) {
      let cellYear = this.viewYear;
      let cellMonth = this.viewMonth;
      let cellDay = 1;
      let isOutside = false;

      if (i < startOffset) {
        isOutside = true;
        cellDay = prevMonthDays - startOffset + 1 + i;
        if (this.viewMonth === 1) {
          cellMonth = 12;
          cellYear -= 1;
        } else {
          cellMonth -= 1;
        }
      } else if (i >= startOffset + daysInMonth) {
        isOutside = true;
        cellDay = i - (startOffset + daysInMonth) + 1;
        if (this.viewMonth === 12) {
          cellMonth = 1;
          cellYear += 1;
        } else {
          cellMonth += 1;
        }
      } else {
        cellDay = i - startOffset + 1;
      }

      const iso = toIsoDate(cellYear, cellMonth, cellDay);
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'rm-dp-cell';
      if (isOutside) cell.classList.add('is-outside');
      if (iso === todayIso) cell.classList.add('is-today');
      if (iso === selectedIso) cell.classList.add('is-selected');
      cell.textContent = String(cellDay);
      cell.title = formatDisplayDate(iso);

      cell.addEventListener('click', () => {
        this._selectIso(iso);
      });
      grid.appendChild(cell);
    }

    this.popoverEl.appendChild(grid);
  }

  _renderMonthsGrid() {
    const grid = document.createElement('div');
    grid.className = 'rm-dp-grid is-months';

    const today = getTodayParts();
    const sel = parseIsoParts(this.value);

    for (let m = 1; m <= 12; m++) {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'rm-dp-cell is-wide';
      cell.textContent = `Thg ${m}`;

      if (today.year === this.viewYear && today.month === m) {
        cell.classList.add('is-today');
      }
      if (sel && sel.year === this.viewYear && sel.month === m) {
        cell.classList.add('is-selected');
      }

      cell.addEventListener('click', () => {
        this.viewMonth = m;
        this.viewMode = 'days';
        this._renderPopoverContent();
      });
      grid.appendChild(cell);
    }

    this.popoverEl.appendChild(grid);
  }

  _renderYearsGrid() {
    const grid = document.createElement('div');
    grid.className = 'rm-dp-grid is-years';

    const startYear = Math.floor(this.viewYear / 12) * 12;
    const today = getTodayParts();
    const sel = parseIsoParts(this.value);

    for (let i = 0; i < 12; i++) {
      const y = startYear + i;
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'rm-dp-cell is-wide';
      cell.textContent = String(y);

      if (today.year === y) cell.classList.add('is-today');
      if (sel && sel.year === y) cell.classList.add('is-selected');

      cell.addEventListener('click', () => {
        this.viewYear = y;
        this.viewMode = 'months';
        this._renderPopoverContent();
      });
      grid.appendChild(cell);
    }

    this.popoverEl.appendChild(grid);
  }
}
