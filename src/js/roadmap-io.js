/**
 * TodoLite - Roadmap Export & Import Utilities
 * Supports Markdown/Text summary, lossless JSON, high-DPI Canvas PNG rendering,
 * and smart multi-format Roadmap Import parsing.
 */

import {
  ROADMAP_COLORS,
  ROADMAP_STATUS_META,
  parseRoadmapData,
  computeRoadmapProgress,
  parseUtcDate,
  formatDateVN
} from './roadmap-renderer.js';

export function sanitizeFilename(title) {
  const normalized = String(title || 'lo-trinh')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9\s_-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .toLowerCase();
  return normalized || 'lo-trinh';
}

export function sanitizeFolderName(title) {
  let clean = String(title || 'Lộ trình')
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.\s]+$/g, '');
  if (!clean) clean = 'Lộ trình';
  if (/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(\..*)?$/i.test(clean)) {
    clean = `${clean}_`;
  }
  return clean;
}

function getStatusCheckbox(status) {
  if (status === 'done') return '[x]';
  if (status === 'doing') return '[~]';
  return '[ ]';
}

function getStatusLabel(status) {
  return ROADMAP_STATUS_META[status]?.label || 'Chưa làm';
}

function formatNowVN() {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

export function exportRoadmapToMarkdown(roadmap, data) {
  const title = (roadmap?.title || 'Lộ trình chưa đặt tên').trim();
  const kind = roadmap?.kind === 'timeline' ? 'timeline' : 'flowchart';
  const normalized = parseRoadmapData(kind, data);
  const progress = computeRoadmapProgress(kind, normalized);

  const lines = [];
  lines.push(`# ${title}`);
  lines.push('');
  lines.push(`- **Loại lộ trình:** ${kind === 'timeline' ? 'Dạng 2: Thanh Timeline' : 'Dạng 1: Sơ đồ khối'}`);
  lines.push(`- **Tiến độ:** ${progress.done}/${progress.total} hoàn thành (${progress.percent}%)`);
  if (kind === 'timeline') {
    lines.push(`- **Khoảng thời gian:** ${formatDateVN(normalized.startDate, true)} → ${formatDateVN(normalized.endDate, true)}`);
  }
  lines.push(`- **Xuất lúc:** ${formatNowVN()}`);

  const note = (normalized.note || '').trim();
  if (note) {
    lines.push('');
    lines.push('## Ghi chú tổng quan');
    lines.push(note);
  }

  if (kind === 'timeline') {
    lines.push('');
    lines.push('## Các cột mốc thời gian');
    const sorted = [...(normalized.milestones || [])].sort((a, b) => {
      const ma = parseUtcDate(a.date) ?? 0;
      const mb = parseUtcDate(b.date) ?? 0;
      return ma - mb;
    });

    if (sorted.length === 0) {
      lines.push('_Chưa có cột mốc nào._');
    } else {
      sorted.forEach((ms) => {
        const box = getStatusCheckbox(ms.status);
        const statusTxt = getStatusLabel(ms.status);
        const dateStr = formatDateVN(ms.date, true);
        lines.push(`- ${box} **${dateStr} — ${ms.title || 'Mốc mới'}** _(${statusTxt})_`);
        const desc = (ms.description || '').trim();
        if (desc) {
          desc.split(/\r?\n/).forEach((dLine) => {
            lines.push(`  > ${dLine}`);
          });
        }
      });
    }
  } else {
    lines.push('');
    lines.push('## Các bước thực hiện');
    const nodes = normalized.nodes || [];
    const nodeById = new Map(nodes.map((n) => [n.id, n]));

    if (nodes.length === 0) {
      lines.push('_Chưa có khung nào._');
    } else {
      nodes.forEach((node) => {
        const box = getStatusCheckbox(node.status);
        const statusTxt = getStatusLabel(node.status);
        lines.push(`- ${box} **${node.title || 'Khung mới'}** _(${statusTxt})_`);
        const desc = (node.description || '').trim();
        if (desc) {
          desc.split(/\r?\n/).forEach((dLine) => {
            lines.push(`  > ${dLine}`);
          });
        }
      });
    }

    const edges = normalized.edges || [];
    if (edges.length > 0) {
      lines.push('');
      lines.push('## Luồng kết nối');
      edges.forEach((edge) => {
        const fromTitle = nodeById.get(edge.from)?.title || edge.from;
        const toTitle = nodeById.get(edge.to)?.title || edge.to;
        const lbl = (edge.label || '').trim();
        const arrowEnd = edge.arrow !== false ? '▶' : '─';
        const connector = lbl ? `──(${lbl})──${arrowEnd}` : `─────${arrowEnd}`;
        lines.push(`- **${fromTitle}** ${connector} **${toTitle}**`);
      });
    }
  }

  return lines.join('\n');
}

export function exportRoadmapToPlainText(roadmap, data) {
  const title = (roadmap?.title || 'Lộ trình chưa đặt tên').trim();
  const kind = roadmap?.kind === 'timeline' ? 'timeline' : 'flowchart';
  const normalized = parseRoadmapData(kind, data);
  const progress = computeRoadmapProgress(kind, normalized);

  const lines = [];
  const divider = '============================================================';
  lines.push(divider);
  lines.push(`LỘ TRÌNH : ${title}`);
  lines.push(`Loại     : ${kind === 'timeline' ? 'Dạng 2 - Thanh Timeline' : 'Dạng 1 - Sơ đồ khối'}`);
  lines.push(`Tiến độ  : ${progress.done}/${progress.total} hoàn thành (${progress.percent}%)`);
  if (kind === 'timeline') {
    lines.push(`Thời gian: ${formatDateVN(normalized.startDate, true)}  →  ${formatDateVN(normalized.endDate, true)}`);
  }
  lines.push(`Cập nhật : ${formatNowVN()}`);
  lines.push(divider);

  const note = (normalized.note || '').trim();
  if (note) {
    lines.push('');
    lines.push('[ GHI CHÚ TỔNG QUAN ]');
    lines.push(note);
  }

  const statusTag = (status) => {
    if (status === 'done') return '[✓ Đã xong]';
    if (status === 'doing') return '[~ Đang làm]';
    return '[  Chưa làm]';
  };

  if (kind === 'timeline') {
    lines.push('');
    lines.push('[ CÁC CỘT MỐC THỜI GIAN ]');
    const sorted = [...(normalized.milestones || [])].sort((a, b) => {
      const ma = parseUtcDate(a.date) ?? 0;
      const mb = parseUtcDate(b.date) ?? 0;
      return ma - mb;
    });

    if (sorted.length === 0) {
      lines.push('(Chưa có cột mốc nào)');
    } else {
      sorted.forEach((ms, idx) => {
        const dateStr = formatDateVN(ms.date, true);
        lines.push('');
        lines.push(`${idx + 1}. ${statusTag(ms.status)} ${dateStr} — ${ms.title || 'Mốc mới'}`);
        const desc = (ms.description || '').trim();
        if (desc) {
          desc.split(/\r?\n/).forEach((dLine) => {
            lines.push(`     ${dLine}`);
          });
        }
      });
    }
  } else {
    lines.push('');
    lines.push('[ CÁC BƯỚC THỰC HIỆN ]');
    const nodes = normalized.nodes || [];
    const nodeById = new Map(nodes.map((n) => [n.id, n]));

    if (nodes.length === 0) {
      lines.push('(Chưa có khung nào)');
    } else {
      nodes.forEach((node, idx) => {
        lines.push('');
        lines.push(`${idx + 1}. ${statusTag(node.status)} ${node.title || 'Khung mới'}`);
        const desc = (node.description || '').trim();
        if (desc) {
          desc.split(/\r?\n/).forEach((dLine) => {
            lines.push(`     ${dLine}`);
          });
        }
      });
    }

    const edges = normalized.edges || [];
    if (edges.length > 0) {
      lines.push('');
      lines.push('[ LUỒNG KẾT NỐI ]');
      edges.forEach((edge) => {
        const fromTitle = nodeById.get(edge.from)?.title || edge.from;
        const toTitle = nodeById.get(edge.to)?.title || edge.to;
        const lbl = (edge.label || '').trim();
        const arrowEnd = edge.arrow !== false ? '▶' : '─';
        const connector = lbl ? `──(${lbl})──${arrowEnd}` : `─────${arrowEnd}`;
        lines.push(`- ${fromTitle} ${connector} ${toTitle}`);
      });
    }
  }

  lines.push('');
  return lines.join('\n');
}

function escapeXmlAttr(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getDrawioStatusBadgeHtml(status) {
  if (status === 'done') {
    return '<span style="color:#059669;font-size:11px;font-weight:600;">● Đã xong</span>';
  }
  if (status === 'doing') {
    return '<span style="color:#d97706;font-size:11px;font-weight:600;">◐ Đang làm</span>';
  }
  return '<span style="color:#64748b;font-size:11px;font-weight:600;">○ Chưa làm</span>';
}

function getDrawioTintFill(accentHex) {
  const map = {
    '#f59e0b': '#fffbeb',
    '#3b82f6': '#eff6ff',
    '#10b981': '#ecfdf5',
    '#8b5cf6': '#f5f3ff',
    '#ef4444': '#fef2f2',
    '#06b6d4': '#ecfeff',
    '#ec4899': '#fdf2f8'
  };
  return map[String(accentHex || '').toLowerCase()] || '#ffffff';
}

function estimateCardHeight(title, desc, baseHeight = 84) {
  const titleLines = Math.max(1, Math.ceil(String(title || '').length / 22));
  const cleanDesc = String(desc || '').trim();
  if (!cleanDesc) return Math.max(baseHeight, 56 + titleLines * 18);
  const descLines = cleanDesc
    .split(/\r?\n/)
    .reduce((acc, line) => acc + Math.max(1, Math.ceil(line.length / 26)), 0);
  return Math.min(220, Math.max(baseHeight, 52 + titleLines * 18 + descLines * 15));
}

export function exportRoadmapToDrawio(roadmap, data) {
  const title = (roadmap?.title || 'Lộ trình chưa đặt tên').trim();
  const kind = roadmap?.kind === 'timeline' ? 'timeline' : 'flowchart';
  const normalized = parseRoadmapData(kind, data);
  const progress = computeRoadmapProgress(kind, normalized);
  const modified = new Date().toISOString();
  const diagramId = sanitizeFilename(roadmap?.id || title);
  const diagramName = escapeXmlAttr(title.slice(0, 60));

  const cells = [];
  let nextId = 2;
  const allocId = (prefix = 'c') => `${prefix}-${nextId++}`;

  const pushVertex = ({ id, value, style, x, y, w, h, parent = '1' }) => {
    cells.push(
      `        <mxCell id="${escapeXmlAttr(id)}" value="${escapeXmlAttr(value)}" style="${escapeXmlAttr(style)}" vertex="1" parent="${escapeXmlAttr(parent)}">` +
      `<mxGeometry x="${Math.round(x)}" y="${Math.round(y)}" width="${Math.round(w)}" height="${Math.round(h)}" as="geometry" />` +
      `</mxCell>`
    );
  };

  const pushEdge = ({ id, value = '', style, source, target, sx, sy, tx, ty, parent = '1' }) => {
    const srcAttr = source ? ` source="${escapeXmlAttr(source)}"` : '';
    const tgtAttr = target ? ` target="${escapeXmlAttr(target)}"` : '';
    if (source && target) {
      cells.push(
        `        <mxCell id="${escapeXmlAttr(id)}" value="${escapeXmlAttr(value)}" style="${escapeXmlAttr(style)}" edge="1" parent="${escapeXmlAttr(parent)}"${srcAttr}${tgtAttr}>` +
        `<mxGeometry relative="1" as="geometry" />` +
        `</mxCell>`
      );
    } else {
      cells.push(
        `        <mxCell id="${escapeXmlAttr(id)}" value="${escapeXmlAttr(value)}" style="${escapeXmlAttr(style)}" edge="1" parent="${escapeXmlAttr(parent)}"${srcAttr}${tgtAttr}>` +
        `<mxGeometry relative="1" as="geometry">` +
        `<mxPoint x="${Math.round(sx)}" y="${Math.round(sy)}" as="sourcePoint" />` +
        `<mxPoint x="${Math.round(tx)}" y="${Math.round(ty)}" as="targetPoint" />` +
        `</mxGeometry>` +
        `</mxCell>`
      );
    }
  };

  const noteText = (normalized.note || '').trim();
  const fontStack = 'Inter,Segoe UI,Arial,sans-serif';

  if (kind === 'flowchart') {
    const nodes = normalized.nodes || [];
    const edges = normalized.edges || [];

    let minX = 48;
    let minY = 60;
    let maxX = 640;
    if (nodes.length > 0) {
      minX = Math.min(...nodes.map((n) => n.x));
      minY = Math.min(...nodes.map((n) => n.y));
      maxX = Math.max(...nodes.map((n) => n.x + 196));
    }

    const headerW = Math.max(520, maxX - minX);
    const noteLinesCount = noteText ? Math.min(5, noteText.split(/\r?\n/).length + 1) : 0;
    const headerH = noteText ? 66 + noteLinesCount * 16 : 56;
    const headerY = minY - headerH - 36;

    const noteHtml = noteText
      ? `<br/><span style="color:#475569;font-size:11px;">${escapeHtml(noteText).replace(/\r?\n/g, '<br/>')}</span>`
      : '';
    const headerHtml =
      `<div style="text-align:left;">` +
      `<b style="font-size:15px;color:#0f172a;">${escapeHtml(title)}</b> ` +
      `<span style="color:#64748b;font-size:11px;">(Dạng 1: Sơ đồ khối • Tiến độ ${progress.done}/${progress.total} - ${progress.percent}%)</span>` +
      `${noteHtml}</div>`;

    pushVertex({
      id: allocId('hdr'),
      value: headerHtml,
      style: `rounded=1;whiteSpace=wrap;html=1;fillColor=#f8fafc;strokeColor=#cbd5e1;strokeWidth=1;arcSize=12;spacing=12;align=left;verticalAlign=middle;fontFamily=${fontStack};`,
      x: minX,
      y: headerY,
      w: headerW,
      h: headerH
    });

    const nodeCellIdMap = new Map();
    nodes.forEach((node) => {
      const cellId = allocId('node');
      nodeCellIdMap.set(node.id, cellId);
      const color = node.color || ROADMAP_COLORS[0];
      const fill = getDrawioTintFill(color);
      const desc = (node.description || '').trim();
      const descHtml = desc
        ? `<br/><span style="color:#475569;font-size:11px;">${escapeHtml(desc).replace(/\r?\n/g, '<br/>')}</span>`
        : '';
      const labelHtml =
        `<b style="font-size:13px;color:#0f172a;">${escapeHtml(node.title || 'Khung mới')}</b><br/>` +
        `${getDrawioStatusBadgeHtml(node.status)}${descHtml}`;

      const cardH = estimateCardHeight(node.title, desc, 84);
      pushVertex({
        id: cellId,
        value: labelHtml,
        style: `rounded=1;whiteSpace=wrap;html=1;fillColor=${fill};strokeColor=${color};strokeWidth=2;arcSize=12;shadow=1;align=left;verticalAlign=top;spacing=10;fontFamily=${fontStack};`,
        x: node.x,
        y: node.y,
        w: 192,
        h: cardH
      });
    });

    edges.forEach((edge) => {
      const source = nodeCellIdMap.get(edge.from);
      const target = nodeCellIdMap.get(edge.to);
      if (!source || !target) return;
      const hasArrow = edge.arrow !== false;
      const label = (edge.label || '').trim();
      pushEdge({
        id: allocId('edge'),
        value: label ? escapeHtml(label) : '',
        style:
          `edgeStyle=orthogonalEdgeStyle;rounded=1;orthogonalLoop=1;jettySize=auto;html=1;` +
          `strokeWidth=2;strokeColor=#64748b;fontSize=11;fontColor=#334155;` +
          `labelBackgroundColor=#ffffff;fontFamily=${fontStack};` +
          `endArrow=${hasArrow ? 'classic' : 'none'};endFill=${hasArrow ? '1' : '0'};`,
        source,
        target
      });
    });
  } else {
    // Timeline diagram in .drawio
    const milestones = [...(normalized.milestones || [])].sort((a, b) => {
      const ma = parseUtcDate(a.date) ?? 0;
      const mb = parseUtcDate(b.date) ?? 0;
      return ma - mb;
    });

    const startMs = parseUtcDate(normalized.startDate) ?? Date.UTC(new Date().getFullYear(), 0, 1);
    const rawEndMs = parseUtcDate(normalized.endDate) ?? Date.UTC(new Date().getFullYear() + 1, 0, 1);
    const endMs = rawEndMs > startMs ? rawEndMs : startMs + 86400000;
    const spanMs = endMs - startMs;

    const totalW = Math.min(2600, Math.max(1160, milestones.length * 195 + 280));
    const padX = 110;
    const startX = 40 + padX;
    const endX = 40 + totalW - padX;
    const usableW = endX - startX;

    const noteLinesCount = noteText ? Math.min(5, noteText.split(/\r?\n/).length + 1) : 0;
    const headerH = noteText ? 70 + noteLinesCount * 16 : 58;
    const headerY = 28;

    const noteHtml = noteText
      ? `<br/><span style="color:#475569;font-size:11px;">${escapeHtml(noteText).replace(/\r?\n/g, '<br/>')}</span>`
      : '';
    const rangeTxt = `${formatDateVN(normalized.startDate, true)} → ${formatDateVN(normalized.endDate, true)}`;
    const headerHtml =
      `<div style="text-align:left;">` +
      `<b style="font-size:15px;color:#0f172a;">${escapeHtml(title)}</b> ` +
      `<span style="color:#059669;font-size:11px;font-weight:600;">(${escapeHtml(rangeTxt)} • Tiến độ ${progress.done}/${progress.total} - ${progress.percent}%)</span>` +
      `${noteHtml}</div>`;

    pushVertex({
      id: allocId('hdr'),
      value: headerHtml,
      style: `rounded=1;whiteSpace=wrap;html=1;fillColor=#f8fafc;strokeColor=#cbd5e1;strokeWidth=1;arcSize=12;spacing=12;align=left;verticalAlign=middle;fontFamily=${fontStack};`,
      x: 40,
      y: headerY,
      w: totalW,
      h: headerH
    });

    const axisY = headerY + headerH + 260;

    // Main horizontal timeline axis
    pushEdge({
      id: allocId('axis'),
      value: '',
      style: `endArrow=classic;endFill=1;html=1;strokeWidth=4;strokeColor=#3b82f6;rounded=0;`,
      sx: startX,
      sy: axisY,
      tx: endX,
      ty: axisY
    });

    // Endpoint labels
    const drawEndpointPill = (ex, text) => {
      pushVertex({
        id: allocId('end'),
        value: `<b>${escapeHtml(text)}</b>`,
        style: `rounded=1;whiteSpace=wrap;html=1;fillColor=#ffffff;strokeColor=#94a3b8;strokeWidth=1;arcSize=50;fontSize=11;fontColor=#0f172a;fontFamily=${fontStack};`,
        x: ex - 44,
        y: axisY + 14,
        w: 88,
        h: 24
      });
    };
    drawEndpointPill(startX, formatDateVN(normalized.startDate, true));
    drawEndpointPill(endX, formatDateVN(normalized.endDate, true));

    // Month subticks
    const totalDays = spanMs / 86400000;
    const stepMonths = totalDays > 540 ? 3 : (totalDays > 120 ? 1 : 0);
    if (stepMonths > 0) {
      const startDt = new Date(startMs);
      let cursor = new Date(Date.UTC(startDt.getUTCFullYear(), startDt.getUTCMonth() + stepMonths, 1));
      while (cursor.getTime() < endMs - 86400000 * 12) {
        const ratio = (cursor.getTime() - startMs) / spanMs;
        if (ratio > 0.06 && ratio < 0.94) {
          const sx = startX + ratio * usableW;
          pushVertex({
            id: allocId('tick'),
            value: `T${cursor.getUTCMonth() + 1}`,
            style: `text;html=1;align=center;verticalAlign=middle;fontSize=10;fontStyle=1;fontColor=#64748b;fontFamily=${fontStack};`,
            x: sx - 16,
            y: axisY + 4,
            w: 32,
            h: 18
          });
        }
        cursor = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + stepMonths, 1));
      }
    }

    // Milestones with 4-lane anti-overlap staggering
    const lanes = { 'top-0': -Infinity, 'bottom-0': -Infinity, 'top-1': -Infinity, 'bottom-1': -Infinity };
    const evenOrder = ['top-0', 'bottom-0', 'top-1', 'bottom-1'];
    const oddOrder = ['bottom-0', 'top-0', 'bottom-1', 'top-1'];
    const cardW = 178;
    const minCardGap = 186;

    milestones.forEach((ms, index) => {
      const mMs = parseUtcDate(ms.date);
      const rawRatio = mMs !== null ? (mMs - startMs) / spanMs : 0.5;
      const clampedRatio = Math.max(0, Math.min(1, rawRatio));
      const mx = startX + clampedRatio * usableW;

      const pref = index % 2 === 0 ? evenOrder : oddOrder;
      let chosen = pref[0];
      let found = false;
      for (const ln of pref) {
        if (mx - lanes[ln] >= minCardGap) {
          chosen = ln;
          found = true;
          break;
        }
      }
      if (!found) {
        chosen = pref.reduce((best, cur) => (lanes[cur] < lanes[best] ? cur : best), pref[0]);
      }
      lanes[chosen] = mx;

      const [side, tierStr] = chosen.split('-');
      const tier = Number(tierStr);
      const color = ms.color || ROADMAP_COLORS[0];
      const fill = getDrawioTintFill(color);
      const desc = (ms.description || '').trim();
      const cardH = estimateCardHeight(ms.title, desc, 84);
      const stemLen = 46 + tier * 116;

      const cardY = side === 'top' ? axisY - stemLen - cardH : axisY + stemLen;
      const cardX = Math.max(40, Math.min(40 + totalW - cardW, mx - cardW / 2));

      const dotId = allocId('dot');
      pushVertex({
        id: dotId,
        value: '',
        style: `ellipse;whiteSpace=wrap;html=1;aspect=fixed;fillColor=#ffffff;strokeColor=${color};strokeWidth=3;`,
        x: mx - 7,
        y: axisY - 7,
        w: 14,
        h: 14
      });

      const descHtml = desc
        ? `<br/><span style="color:#475569;font-size:10.5px;">${escapeHtml(desc).replace(/\r?\n/g, '<br/>')}</span>`
        : '';
      const cardHtml =
        `<span style="color:${color};font-size:11px;font-weight:700;">${escapeHtml(formatDateVN(ms.date, true))}</span> ` +
        `${getDrawioStatusBadgeHtml(ms.status)}<br/>` +
        `<b style="font-size:12.5px;color:#0f172a;">${escapeHtml(ms.title || 'Mốc mới')}</b>${descHtml}`;

      const cardId = allocId('ms');
      pushVertex({
        id: cardId,
        value: cardHtml,
        style: `rounded=1;whiteSpace=wrap;html=1;fillColor=${fill};strokeColor=${color};strokeWidth=2;arcSize=12;shadow=1;align=left;verticalAlign=top;spacing=9;fontFamily=${fontStack};`,
        x: cardX,
        y: cardY,
        w: cardW,
        h: cardH
      });

      pushEdge({
        id: allocId('stem'),
        value: '',
        style: `endArrow=none;html=1;strokeWidth=2;strokeColor=${color};rounded=0;`,
        source: dotId,
        target: cardId
      });
    });
  }

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<mxfile host="TodoLite" modified="${escapeXmlAttr(modified)}" agent="TodoLite Lộ Trình Studio" version="24.0.0" type="device">`,
    `  <diagram id="${escapeXmlAttr(diagramId)}" name="${diagramName}">`,
    `    <mxGraphModel dx="1200" dy="800" grid="1" gridSize="12" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1169" pageHeight="827" math="0" shadow="0">`,
    `      <root>`,
    `        <mxCell id="0" />`,
    `        <mxCell id="1" parent="0" />`,
    ...cells,
    `      </root>`,
    `    </mxGraphModel>`,
    `  </diagram>`,
    `</mxfile>`
  ].join('\n');
}

export function exportRoadmapToJson(roadmap, data) {
  const kind = roadmap?.kind === 'timeline' ? 'timeline' : 'flowchart';
  const normalized = parseRoadmapData(kind, data);
  const payload = {
    format: 'todolite-roadmap',
    version: 1,
    exportedAt: new Date().toISOString(),
    roadmap: {
      title: roadmap?.title || 'Lộ trình',
      kind,
      is_visible: roadmap?.is_visible === 0 ? 0 : 1,
      data: normalized
    }
  };
  return JSON.stringify(payload, null, 2);
}

/* --------------------------------------------------------------------------
 * HIGH-DPI CANVAS PNG EXPORTER
 * -------------------------------------------------------------------------- */
function drawRoundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const out = [];
  const paragraphs = String(text || '').split(/\r?\n/);
  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      out.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let line = '';
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        line = candidate;
      } else {
        if (line) out.push(line);
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = '';
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
              out.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          line = chunk;
        } else {
          line = word;
        }
      }
    }
    if (line) out.push(line);
  }
  return out;
}

function getThemePalette(theme) {
  if (theme === 'light') {
    return {
      bg: '#f8fafc',
      surface: '#ffffff',
      surfaceAlt: '#f1f5f9',
      border: '#cbd5e1',
      borderSoft: '#e2e8f0',
      text: '#0f172a',
      textSecondary: '#475569',
      textMuted: '#64748b',
      dotGrid: 'rgba(148, 163, 184, 0.28)',
      edge: '#64748b',
      accent: '#f59e0b',
      accentSoft: 'rgba(245, 158, 11, 0.14)',
      badgeFlowBg: 'rgba(59, 130, 246, 0.12)',
      badgeFlowText: '#2563eb',
      badgeTlBg: 'rgba(16, 185, 129, 0.12)',
      badgeTlText: '#059669',
      noteBg: '#fffbeb',
      noteBorder: '#fcd34d',
      todayColor: '#ef4444'
    };
  }
  return {
    bg: '#0f1523',
    surface: '#1a2338',
    surfaceAlt: '#141c2f',
    border: 'rgba(148, 163, 184, 0.25)',
    borderSoft: 'rgba(148, 163, 184, 0.14)',
    text: '#f1f5f9',
    textSecondary: '#cbd5e1',
    textMuted: '#94a3b8',
    dotGrid: 'rgba(148, 163, 184, 0.16)',
    edge: '#94a3b8',
    accent: '#f59e0b',
    accentSoft: 'rgba(245, 158, 11, 0.16)',
    badgeFlowBg: 'rgba(59, 130, 246, 0.18)',
    badgeFlowText: '#60a5fa',
    badgeTlBg: 'rgba(16, 185, 129, 0.18)',
    badgeTlText: '#34d399',
    noteBg: 'rgba(245, 158, 11, 0.08)',
    noteBorder: 'rgba(245, 158, 11, 0.35)',
    todayColor: '#f87171'
  };
}

function intersectRectPoint(cx, cy, w, h, tx, ty, gap = 4) {
  const dx = tx - cx;
  const dy = ty - cy;
  if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) return { x: cx, y: cy };
  const halfW = w / 2 + gap;
  const halfH = h / 2 + gap;
  const sx = Math.abs(dx) > 0.001 ? halfW / Math.abs(dx) : Infinity;
  const sy = Math.abs(dy) > 0.001 ? halfH / Math.abs(dy) : Infinity;
  const s = Math.min(sx, sy);
  return { x: cx + dx * s, y: cy + dy * s };
}

export function renderRoadmapToPngDataUrl(roadmap, data, theme = 'dark') {
  const kind = roadmap?.kind === 'timeline' ? 'timeline' : 'flowchart';
  const title = (roadmap?.title || 'Lộ trình chưa đặt tên').trim();
  const normalized = parseRoadmapData(kind, data);
  const progress = computeRoadmapProgress(kind, normalized);
  const pal = getThemePalette(theme);

  const fontStack = 'Inter, "Segoe UI", system-ui, -apple-system, sans-serif';
  const padOuter = 36;

  // Measure layout dimensions first using a scratch context
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');

  // Determine diagram natural width & height
  const NODE_W = 186;
  const NODE_H = 82;
  let diagramW = 960;
  let diagramH = 380;
  let flowBounds = null;

  if (kind === 'flowchart') {
    const nodes = normalized.nodes || [];
    if (nodes.length > 0) {
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      nodes.forEach((n) => {
        minX = Math.min(minX, n.x);
        minY = Math.min(minY, n.y);
        maxX = Math.max(maxX, n.x + NODE_W);
        maxY = Math.max(maxY, n.y + NODE_H);
      });
      const innerPad = 48;
      flowBounds = { minX, minY, maxX, maxY, innerPad };
      diagramW = Math.max(880, Math.ceil(maxX - minX + innerPad * 2));
      diagramH = Math.max(320, Math.ceil(maxY - minY + innerPad * 2));
    } else {
      diagramW = 880;
      diagramH = 260;
    }
  } else {
    const msCount = (normalized.milestones || []).length;
    diagramW = Math.min(2000, Math.max(1020, msCount * 150 + 220));
    diagramH = 420;
  }

  const canvasW = Math.min(2200, Math.max(960, diagramW + padOuter * 2));
  const contentW = canvasW - padOuter * 2;

  // Compute Note block height
  const noteText = (normalized.note || '').trim();
  let noteLines = [];
  let noteBoxH = 0;
  if (noteText) {
    mCtx.font = `400 13.5px ${fontStack}`;
    const wrapped = wrapText(mCtx, noteText, contentW - 36);
    if (wrapped.length > 7) {
      noteLines = wrapped.slice(0, 7);
      noteLines[6] = noteLines[6].slice(0, Math.max(0, noteLines[6].length - 3)) + '...';
    } else {
      noteLines = wrapped;
    }
    noteBoxH = 36 + noteLines.length * 20 + 14;
  }

  const headerH = 84;
  const noteGap = noteBoxH > 0 ? 14 : 0;
  const diagramGap = 18;
  const footerH = 42;
  const canvasH = padOuter + headerH + noteGap + noteBoxH + diagramGap + diagramH + footerH;

  // Create HiDPI canvas (2x)
  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(canvasW * scale);
  canvas.height = Math.round(canvasH * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  // Background
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, canvasW, canvasH);

  // Header Card
  const headerY = padOuter;
  drawRoundRect(ctx, padOuter, headerY, contentW, headerH, 14);
  ctx.fillStyle = pal.surface;
  ctx.fill();
  ctx.strokeStyle = pal.borderSoft;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Header Title
  ctx.fillStyle = pal.text;
  ctx.font = `700 22px ${fontStack}`;
  ctx.textBaseline = 'middle';
  ctx.fillText(title, padOuter + 20, headerY + 30, contentW - 310);

  // Subtitle / Kind + Date Range
  const kindLabel = kind === 'timeline' ? 'Dạng 2: Timeline' : 'Dạng 1: Sơ đồ khối';
  ctx.font = `600 12px ${fontStack}`;
  const badgeW = ctx.measureText(kindLabel).width + 20;
  drawRoundRect(ctx, padOuter + 20, headerY + 49, badgeW, 22, 11);
  ctx.fillStyle = kind === 'timeline' ? pal.badgeTlBg : pal.badgeFlowBg;
  ctx.fill();
  ctx.fillStyle = kind === 'timeline' ? pal.badgeTlText : pal.badgeFlowText;
  ctx.fillText(kindLabel, padOuter + 30, headerY + 60);

  if (kind === 'timeline') {
    ctx.fillStyle = pal.textMuted;
    ctx.font = `500 12.5px ${fontStack}`;
    const rangeTxt = `${formatDateVN(normalized.startDate, true)}  →  ${formatDateVN(normalized.endDate, true)}`;
    ctx.fillText(rangeTxt, padOuter + 20 + badgeW + 14, headerY + 60);
  }

  // Progress Pill on Top Right
  const progX = padOuter + contentW - 250;
  const progY = headerY + 26;
  ctx.fillStyle = pal.textSecondary;
  ctx.font = `600 12.5px ${fontStack}`;
  const progText = `Tiến độ: ${progress.done}/${progress.total} (${progress.percent}%)`;
  ctx.fillText(progText, progX, progY);

  const trackW = 225;
  const trackY = headerY + 46;
  drawRoundRect(ctx, progX, trackY, trackW, 8, 4);
  ctx.fillStyle = pal.borderSoft;
  ctx.fill();
  if (progress.percent > 0) {
    const fillW = Math.max(8, (trackW * progress.percent) / 100);
    const grad = ctx.createLinearGradient(progX, 0, progX + trackW, 0);
    grad.addColorStop(0, '#f59e0b');
    grad.addColorStop(1, '#10b981');
    drawRoundRect(ctx, progX, trackY, fillW, 8, 4);
    ctx.fillStyle = grad;
    ctx.fill();
  }

  // General Note Box
  let curY = headerY + headerH;
  if (noteBoxH > 0) {
    curY += noteGap;
    drawRoundRect(ctx, padOuter, curY, contentW, noteBoxH, 12);
    ctx.fillStyle = pal.noteBg;
    ctx.fill();
    ctx.strokeStyle = pal.noteBorder;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = pal.accent;
    ctx.font = `700 12px ${fontStack}`;
    ctx.fillText('GHI CHÚ TỔNG QUAN', padOuter + 18, curY + 19);

    ctx.fillStyle = pal.textSecondary;
    ctx.font = `400 13.5px ${fontStack}`;
    noteLines.forEach((line, idx) => {
      ctx.fillText(line, padOuter + 18, curY + 40 + idx * 20);
    });
    curY += noteBoxH;
  }

  // Diagram Container
  const diagX = padOuter;
  const diagY = curY + diagramGap;
  drawRoundRect(ctx, diagX, diagY, contentW, diagramH, 14);
  ctx.fillStyle = pal.surfaceAlt;
  ctx.fill();
  ctx.strokeStyle = pal.borderSoft;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.save();
  drawRoundRect(ctx, diagX, diagY, contentW, diagramH, 14);
  ctx.clip();

  // Subtle dot grid
  ctx.fillStyle = pal.dotGrid;
  for (let gx = diagX + 20; gx < diagX + contentW; gx += 24) {
    for (let gy = diagY + 20; gy < diagY + diagramH; gy += 24) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (kind === 'flowchart') {
    const nodes = normalized.nodes || [];
    const edges = normalized.edges || [];
    if (nodes.length === 0) {
      ctx.fillStyle = pal.textMuted;
      ctx.font = `500 14px ${fontStack}`;
      ctx.textAlign = 'center';
      ctx.fillText('Sơ đồ chưa có khung nào.', diagX + contentW / 2, diagY + diagramH / 2);
      ctx.textAlign = 'left';
    } else {
      const contentSpanW = Math.max(1, flowBounds.maxX - flowBounds.minX);
      const contentSpanH = Math.max(1, flowBounds.maxY - flowBounds.minY);
      const offsetX = diagX + (contentW - contentSpanW) / 2 - flowBounds.minX;
      const offsetY = diagY + (diagramH - contentSpanH) / 2 - flowBounds.minY;
      const nodeMap = new Map(nodes.map((n) => [n.id, n]));

      // Draw edges
      edges.forEach((edge) => {
        const fromN = nodeMap.get(edge.from);
        const toN = nodeMap.get(edge.to);
        if (!fromN || !toN) return;

        const c1x = fromN.x + offsetX + NODE_W / 2;
        const c1y = fromN.y + offsetY + NODE_H / 2;
        const c2x = toN.x + offsetX + NODE_W / 2;
        const c2y = toN.y + offsetY + NODE_H / 2;

        const p1 = intersectRectPoint(c1x, c1y, NODE_W, NODE_H, c2x, c2y, 4);
        const p2 = intersectRectPoint(c2x, c2y, NODE_W, NODE_H, c1x, c1y, edge.arrow !== false ? 8 : 4);

        ctx.strokeStyle = pal.edge;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        if (edge.arrow !== false) {
          const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
          const headLen = 10;
          ctx.fillStyle = pal.edge;
          ctx.beginPath();
          ctx.moveTo(p2.x, p2.y);
          ctx.lineTo(p2.x - headLen * Math.cos(angle - Math.PI / 6), p2.y - headLen * Math.sin(angle - Math.PI / 6));
          ctx.lineTo(p2.x - headLen * Math.cos(angle + Math.PI / 6), p2.y - headLen * Math.sin(angle + Math.PI / 6));
          ctx.closePath();
          ctx.fill();
        }

        const lbl = (edge.label || '').trim();
        if (lbl) {
          const mx = (p1.x + p2.x) / 2;
          const my = (p1.y + p2.y) / 2;
          ctx.font = `600 11px ${fontStack}`;
          const disp = lbl.length > 20 ? lbl.slice(0, 19) + '…' : lbl;
          const lw = Math.max(38, ctx.measureText(disp).width + 16);
          drawRoundRect(ctx, mx - lw / 2, my - 11, lw, 22, 6);
          ctx.fillStyle = pal.surface;
          ctx.fill();
          ctx.strokeStyle = pal.border;
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.fillStyle = pal.textSecondary;
          ctx.textAlign = 'center';
          ctx.fillText(disp, mx, my);
          ctx.textAlign = 'left';
        }
      });

      // Draw nodes
      nodes.forEach((node) => {
        const nx = node.x + offsetX;
        const ny = node.y + offsetY;
        const color = node.color || ROADMAP_COLORS[0];

        drawRoundRect(ctx, nx, ny, NODE_W, NODE_H, 10);
        ctx.fillStyle = pal.surface;
        ctx.fill();
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Left color accent bar
        ctx.save();
        drawRoundRect(ctx, nx, ny, NODE_W, NODE_H, 10);
        ctx.clip();
        ctx.fillStyle = color;
        ctx.fillRect(nx, ny, 5, NODE_H);
        ctx.restore();

        // Title
        ctx.fillStyle = pal.text;
        ctx.font = `700 13px ${fontStack}`;
        ctx.fillText(node.title || 'Khung mới', nx + 14, ny + 22, NODE_W - 24);

        // Status pill
        const stInfo = ROADMAP_STATUS_META[node.status] || ROADMAP_STATUS_META.todo;
        const stLabel = `${stInfo.icon} ${stInfo.label}`;
        ctx.font = `600 10.5px ${fontStack}`;
        const stW = ctx.measureText(stLabel).width + 12;
        drawRoundRect(ctx, nx + 14, ny + 36, stW, 18, 9);
        ctx.fillStyle = node.status === 'done'
          ? 'rgba(16, 185, 129, 0.16)'
          : node.status === 'doing'
            ? 'rgba(245, 158, 11, 0.18)'
            : 'rgba(148, 163, 184, 0.16)';
        ctx.fill();
        ctx.fillStyle = node.status === 'done'
          ? '#10b981'
          : node.status === 'doing'
            ? '#f59e0b'
            : pal.textMuted;
        ctx.fillText(stLabel, nx + 20, ny + 45);

        // Description preview
        const desc = (node.description || '').trim().replace(/\s+/g, ' ');
        if (desc) {
          ctx.fillStyle = pal.textMuted;
          ctx.font = `400 11px ${fontStack}`;
          const shortDesc = desc.length > 28 ? desc.slice(0, 27) + '…' : desc;
          ctx.fillText(shortDesc, nx + 14, ny + 68, NODE_W - 24);
        }
      });
    }
  } else {
    // Timeline diagram
    const padX = 72;
    const usableW = contentW - padX * 2;
    const axisY = diagY + diagramH / 2;

    const startMs = parseUtcDate(normalized.startDate) ?? Date.UTC(new Date().getFullYear(), 0, 1);
    const rawEndMs = parseUtcDate(normalized.endDate) ?? Date.UTC(new Date().getFullYear() + 1, 0, 1);
    const endMs = rawEndMs > startMs ? rawEndMs : startMs + 86400000;
    const spanMs = endMs - startMs;

    // Axis line
    const axisGrad = ctx.createLinearGradient(diagX + padX, 0, diagX + padX + usableW, 0);
    axisGrad.addColorStop(0, '#f59e0b');
    axisGrad.addColorStop(0.5, '#3b82f6');
    axisGrad.addColorStop(1, '#10b981');
    ctx.strokeStyle = axisGrad;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(diagX + padX, axisY);
    ctx.lineTo(diagX + padX + usableW, axisY);
    ctx.stroke();

    // Endpoints
    const drawEndpoint = (ex, labelStr) => {
      ctx.strokeStyle = pal.text;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ex, axisY - 10);
      ctx.lineTo(ex, axisY + 10);
      ctx.stroke();

      ctx.font = `700 11px ${fontStack}`;
      const lw = ctx.measureText(labelStr).width + 14;
      drawRoundRect(ctx, ex - lw / 2, axisY + 15, lw, 20, 6);
      ctx.fillStyle = pal.surface;
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = pal.text;
      ctx.textAlign = 'center';
      ctx.fillText(labelStr, ex, axisY + 25);
      ctx.textAlign = 'left';
    };
    drawEndpoint(diagX + padX, formatDateVN(normalized.startDate, true));
    drawEndpoint(diagX + padX + usableW, formatDateVN(normalized.endDate, true));

    // Subticks
    const totalDays = spanMs / 86400000;
    const stepMonths = totalDays > 540 ? 3 : (totalDays > 120 ? 1 : 0);
    if (stepMonths > 0) {
      const startDt = new Date(startMs);
      let cursor = new Date(Date.UTC(startDt.getUTCFullYear(), startDt.getUTCMonth() + stepMonths, 1));
      while (cursor.getTime() < endMs - 86400000 * 12) {
        const ratio = (cursor.getTime() - startMs) / spanMs;
        if (ratio > 0.05 && ratio < 0.95) {
          const sx = diagX + padX + ratio * usableW;
          ctx.strokeStyle = pal.border;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(sx, axisY - 5);
          ctx.lineTo(sx, axisY + 5);
          ctx.stroke();
          ctx.fillStyle = pal.textMuted;
          ctx.font = `600 10px ${fontStack}`;
          ctx.textAlign = 'center';
          ctx.fillText(`T${cursor.getUTCMonth() + 1}`, sx, axisY + 15);
          ctx.textAlign = 'left';
        }
        cursor = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + stepMonths, 1));
      }
    }

    // Today line
    const now = new Date();
    const todayMs = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    if (todayMs >= startMs && todayMs <= endMs) {
      const tx = diagX + padX + ((todayMs - startMs) / spanMs) * usableW;
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = pal.todayColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(tx, diagY + 28);
      ctx.lineTo(tx, diagY + diagramH - 28);
      ctx.stroke();
      ctx.restore();

      ctx.font = `700 10px ${fontStack}`;
      const tW = 60;
      drawRoundRect(ctx, tx - tW / 2, diagY + 12, tW, 18, 9);
      ctx.fillStyle = pal.todayColor;
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText('Hôm nay', tx, diagY + 21);
      ctx.textAlign = 'left';
    }

    // Milestones with anti-overlap lanes
    const milestones = [...(normalized.milestones || [])].sort((a, b) => {
      const ma = parseUtcDate(a.date) ?? startMs;
      const mb = parseUtcDate(b.date) ?? startMs;
      return ma - mb;
    });

    const lanes = { 'top-0': -Infinity, 'bottom-0': -Infinity, 'top-1': -Infinity, 'bottom-1': -Infinity };
    const evenOrder = ['top-0', 'bottom-0', 'top-1', 'bottom-1'];
    const oddOrder = ['bottom-0', 'top-0', 'bottom-1', 'top-1'];
    const cardW = 152;
    const cardH = 68;
    const minCardGap = 156;

    milestones.forEach((ms, index) => {
      const mMs = parseUtcDate(ms.date);
      const rawRatio = mMs !== null ? (mMs - startMs) / spanMs : 0.5;
      const clampedRatio = Math.max(0, Math.min(1, rawRatio));
      const mx = diagX + padX + clampedRatio * usableW;

      const pref = index % 2 === 0 ? evenOrder : oddOrder;
      let chosen = pref[0];
      let found = false;
      for (const ln of pref) {
        if (mx - lanes[ln] >= minCardGap) {
          chosen = ln;
          found = true;
          break;
        }
      }
      if (!found) {
        chosen = pref.reduce((best, cur) => (lanes[cur] < lanes[best] ? cur : best), pref[0]);
      }
      lanes[chosen] = mx;

      const [side, tierStr] = chosen.split('-');
      const tier = Number(tierStr);
      const stemLen = 36 + tier * 78;
      const color = ms.color || ROADMAP_COLORS[0];

      // Stem
      const cardY = side === 'top' ? axisY - stemLen - cardH : axisY + stemLen;
      const stemEndY = side === 'top' ? cardY + cardH : cardY;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mx, axisY);
      ctx.lineTo(mx, stemEndY);
      ctx.stroke();

      // Axis dot
      ctx.beginPath();
      ctx.arc(mx, axisY, 6, 0, Math.PI * 2);
      ctx.fillStyle = pal.surface;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = color;
      ctx.stroke();

      // Card clamped horizontally inside diagram
      const cx = Math.max(diagX + 12, Math.min(diagX + contentW - cardW - 12, mx - cardW / 2));
      drawRoundRect(ctx, cx, cardY, cardW, cardH, 9);
      ctx.fillStyle = pal.surface;
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Top color strip on card
      ctx.save();
      drawRoundRect(ctx, cx, cardY, cardW, cardH, 9);
      ctx.clip();
      ctx.fillStyle = color;
      ctx.fillRect(cx, cardY, cardW, 3.5);
      ctx.restore();

      // Date & status dot
      ctx.fillStyle = color;
      ctx.font = `700 10.5px ${fontStack}`;
      ctx.fillText(formatDateVN(ms.date, true), cx + 10, cardY + 17);

      const stColor = ms.status === 'done' ? '#10b981' : ms.status === 'doing' ? '#f59e0b' : pal.textMuted;
      ctx.beginPath();
      ctx.arc(cx + cardW - 14, cardY + 17, 4, 0, Math.PI * 2);
      ctx.fillStyle = stColor;
      ctx.fill();

      // Title
      ctx.fillStyle = pal.text;
      ctx.font = `600 12px ${fontStack}`;
      ctx.fillText(ms.title || 'Mốc mới', cx + 10, cardY + 36, cardW - 20);

      // Desc snippet
      const desc = (ms.description || '').trim().replace(/\s+/g, ' ');
      if (desc) {
        ctx.fillStyle = pal.textMuted;
        ctx.font = `400 10.5px ${fontStack}`;
        const shortD = desc.length > 22 ? desc.slice(0, 21) + '…' : desc;
        ctx.fillText(shortD, cx + 10, cardY + 54, cardW - 20);
      }
    });
  }

  ctx.restore();

  // Footer
  const footerY = diagY + diagramH + 22;
  ctx.fillStyle = pal.textMuted;
  ctx.font = `500 11px ${fontStack}`;
  ctx.fillText(`Xuất lúc ${formatNowVN()}`, padOuter, footerY);
  ctx.textAlign = 'right';
  ctx.fillText('TodoLite — Lộ Trình Studio', padOuter + contentW, footerY);
  ctx.textAlign = 'left';

  return canvas.toDataURL('image/png');
}

/* --------------------------------------------------------------------------
 * SMART MULTI-FORMAT IMPORT PARSER (JSON / BACKUP / MARKDOWN)
 * -------------------------------------------------------------------------- */
function parseVnDateToIso(str) {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(str || '').trim());
  if (!m) return null;
  const dd = String(Number(m[1])).padStart(2, '0');
  const mm = String(Number(m[2])).padStart(2, '0');
  const yyyy = m[3];
  const iso = `${yyyy}-${mm}-${dd}`;
  return parseUtcDate(iso) !== null ? iso : null;
}

function normalizeImportedItem(rawObj, fallbackTitle = 'Lộ trình đã nạp') {
  if (!rawObj || typeof rawObj !== 'object') {
    throw new Error('Dữ liệu lộ trình không hợp lệ.');
  }

  let title = typeof rawObj.title === 'string' && rawObj.title.trim() ? rawObj.title.trim() : fallbackTitle;
  let kind = rawObj.kind === 'timeline' ? 'timeline' : (rawObj.kind === 'flowchart' ? 'flowchart' : null);
  let rawData = rawObj.data !== undefined ? rawObj.data : rawObj.data_json;

  if (rawData === undefined) {
    if (Array.isArray(rawObj.milestones) || rawObj.startDate || rawObj.endDate) {
      kind = 'timeline';
      rawData = rawObj;
    } else if (Array.isArray(rawObj.nodes) || Array.isArray(rawObj.edges)) {
      kind = 'flowchart';
      rawData = rawObj;
    }
  }

  if (typeof rawData === 'string') {
    try {
      rawData = JSON.parse(rawData);
    } catch {
      rawData = null;
    }
  }

  if (!kind) {
    if (rawData && (Array.isArray(rawData.milestones) || rawData.startDate)) {
      kind = 'timeline';
    } else {
      kind = 'flowchart';
    }
  }

  if (!rawData || typeof rawData !== 'object') {
    throw new Error('Không tìm thấy cấu trúc nodes/edges hoặc milestones hợp lệ.');
  }

  const normalizedData = parseRoadmapData(kind, rawData);
  return {
    title,
    kind,
    is_visible: rawObj.is_visible === 0 ? 0 : 1,
    data: normalizedData
  };
}

function parseMarkdownRoadmap(rawText) {
  const lines = rawText.split(/\r?\n/);
  let title = '';
  let explicitKind = null;
  let startDate = null;
  let endDate = null;
  let section = 'meta';
  const noteLines = [];
  const rawItems = [];
  const rawEdges = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!title && /^#\s+(.+)$/.test(trimmed)) {
      title = trimmed.replace(/^#\s+/, '').trim();
      continue;
    }

    if (/^##\s+(.+)$/.test(trimmed)) {
      const heading = trimmed.replace(/^##\s+/, '').toLowerCase();
      if (heading.includes('ghi chú')) {
        section = 'note';
      } else if (heading.includes('cột mốc') || heading.includes('timeline')) {
        section = 'items';
        explicitKind = 'timeline';
      } else if (heading.includes('các bước') || heading.includes('khung')) {
        section = 'items';
        if (!explicitKind) explicitKind = 'flowchart';
      } else if (heading.includes('kết nối') || heading.includes('luồng')) {
        section = 'edges';
        explicitKind = 'flowchart';
      } else {
        section = 'other';
      }
      continue;
    }

    if (section === 'meta') {
      if (trimmed.includes('Loại lộ trình') && trimmed.toLowerCase().includes('timeline')) {
        explicitKind = 'timeline';
      } else if (trimmed.includes('Khoảng thời gian')) {
        const rangeMatch = /(\d{1,2}\/\d{1,2}\/\d{4})\s*(?:→|->|-)\s*(\d{1,2}\/\d{1,2}\/\d{4})/.exec(trimmed);
        if (rangeMatch) {
          startDate = parseVnDateToIso(rangeMatch[1]);
          endDate = parseVnDateToIso(rangeMatch[2]);
        }
      }
      continue;
    }

    if (section === 'note') {
      noteLines.push(line);
      continue;
    }

    if (section === 'edges') {
      const edgeMatch = /^[-*]\s+\*\*(.+?)\*\*\s+──(?:\((.+?)\))?──+([▶─])\s+\*\*(.+?)\*\*/.exec(trimmed);
      if (edgeMatch) {
        rawEdges.push({
          fromTitle: edgeMatch[1].trim(),
          label: (edgeMatch[2] || '').trim(),
          arrow: edgeMatch[3] === '▶',
          toTitle: edgeMatch[4].trim()
        });
      }
      continue;
    }

    // Bullet items (in items section or general markdown checklists)
    const itemMatch = /^[-*]\s+(?:\[([ xX~\/])\]\s+)?(?:\*\*(.+?)\*\*|(.+?))(?:\s+_\(([^)]+)\)_)?$/.exec(trimmed);
    if (itemMatch && (section === 'items' || section === 'other' || itemMatch[1] !== undefined)) {
      const mark = (itemMatch[1] || ' ').toLowerCase();
      let status = 'todo';
      if (mark === 'x') status = 'done';
      else if (mark === '~' || mark === '/') status = 'doing';

      const statusText = (itemMatch[4] || '').toLowerCase();
      if (statusText.includes('đã xong')) status = 'done';
      else if (statusText.includes('đang làm')) status = 'doing';

      const rawLabel = (itemMatch[2] || itemMatch[3] || '').trim();
      if (!rawLabel || rawLabel.startsWith('Loại lộ trình:') || rawLabel.startsWith('Tiến độ:')) continue;

      const dateTitleMatch = /^(\d{1,2}\/\d{1,2}\/\d{4})\s*[—–-]\s*(.+)$/.exec(rawLabel);
      if (dateTitleMatch) {
        const iso = parseVnDateToIso(dateTitleMatch[1]);
        if (iso) explicitKind = 'timeline';
        rawItems.push({
          date: iso,
          title: dateTitleMatch[2].trim(),
          status,
          descLines: []
        });
      } else {
        rawItems.push({
          date: null,
          title: rawLabel,
          status,
          descLines: []
        });
      }
      continue;
    }

    // Indented description blockquote under last item
    if (/^\s*>\s?(.*)$/.test(line) && rawItems.length > 0 && (section === 'items' || section === 'other')) {
      const d = line.replace(/^\s*>\s?/, '');
      rawItems[rawItems.length - 1].descLines.push(d);
    }
  }

  const note = noteLines.join('\n').trim();
  if (!title && rawItems.length === 0 && !note) {
    throw new Error('Không nhận diện được cấu trúc lộ trình từ văn bản này.');
  }

  const finalTitle = title || 'Lộ trình đã nạp';
  const kind = explicitKind || (rawItems.some((it) => it.date) ? 'timeline' : 'flowchart');

  if (kind === 'timeline') {
    const year = new Date().getFullYear();
    const validDates = rawItems.map((it) => it.date).filter(Boolean).sort();
    const resolvedStart = startDate || validDates[0] || `${year}-01-01`;
    const resolvedEnd = endDate || (validDates[validDates.length - 1] > resolvedStart ? validDates[validDates.length - 1] : `${year + 1}-01-01`);
    const milestones = rawItems.map((it, idx) => ({
      id: `m-${Date.now()}-${idx}`,
      date: it.date || resolvedStart,
      title: it.title,
      description: it.descLines.join('\n').trim(),
      color: ROADMAP_COLORS[idx % ROADMAP_COLORS.length],
      status: it.status
    }));
    return {
      sourceFormat: 'markdown',
      items: [{
        title: finalTitle,
        kind: 'timeline',
        is_visible: 1,
        data: parseRoadmapData('timeline', { note, startDate: resolvedStart, endDate: resolvedEnd, milestones })
      }]
    };
  }

  // Flowchart auto-layout in clean rows of 3
  const nodes = rawItems.map((it, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    return {
      id: `n-${Date.now()}-${idx}`,
      title: it.title,
      description: it.descLines.join('\n').trim(),
      x: 60 + col * 240,
      y: 84 + row * 144,
      color: ROADMAP_COLORS[idx % ROADMAP_COLORS.length],
      status: it.status
    };
  });

  const idByTitle = new Map(nodes.map((n) => [n.title.toLowerCase(), n.id]));
  const edges = [];
  rawEdges.forEach((re, idx) => {
    const fromId = idByTitle.get(re.fromTitle.toLowerCase());
    const toId = idByTitle.get(re.toTitle.toLowerCase());
    if (fromId && toId && fromId !== toId) {
      edges.push({
        id: `e-${Date.now()}-${idx}`,
        from: fromId,
        to: toId,
        arrow: re.arrow,
        label: re.label
      });
    }
  });

  return {
    sourceFormat: 'markdown',
    items: [{
      title: finalTitle,
      kind: 'flowchart',
      is_visible: 1,
      data: parseRoadmapData('flowchart', { note, nodes, edges })
    }]
  };
}

export function buildAiRoadmapPrompt() {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  const todayIso = `${yyyy}-${mm}-${dd}`;

  return [
    'Hãy chuyển tài liệu lộ trình bên dưới thành DUY NHẤT 1 khối JSON hợp lệ để nạp vào ứng dụng TodoLite.',
    'Không viết thêm giải thích ngoài khối JSON.',
    '',
    'QUY TẮC CẤU TRÚC BẮT BUỘC:',
    '1) Chọn định dạng bao ngoài:',
    '   - Nếu tài liệu chỉ có 1 dạng lộ trình (Sơ đồ khối HOẶC Timeline): dùng `"format": "todolite-roadmap"`, `"version": 1`, `"roadmap": { ... }`.',
    '   - Nếu tài liệu vừa có sơ đồ mục tiêu/kiến thức vừa có kế hoạch theo tuần/tháng: dùng `"format": "todolite-backup"`, `"version": 1`, `"roadmaps": [ { ...flowchart... }, { ...timeline... } ]`.',
    '2) Thuộc tính mỗi roadmap:',
    '   - "title": string (tối đa 80 ký tự).',
    '   - "kind": "flowchart" hoặc "timeline".',
    '   - "is_visible": 1.',
    '3) Nếu "kind": "flowchart" (Sơ đồ khối):',
    '   - "data": { "note": string, "nodes": [...], "edges": [...] }.',
    '   - Mỗi node: { "id": "n-1", "title": string (<=50 ký tự), "description": string (chi tiết đầy đủ), "x": number, "y": number, "color": hex, "status": "todo"|"doing"|"done" }.',
    '   - Sắp xếp tọa độ (x, y) là bội số của 12 theo lưới ziczac để các khung không đè nhau và dây nối không cắt ngang khung:',
    '     + Cột cách nhau 276px: x = 48, 324, 600, 876.',
    '     + Hàng cách nhau 168px: y = 60, 228, 396, 564...',
    '     + Hàng chẵn đi trái->phải (48->324->600->876), xuống hàng lẻ đi phải->trái (876->600->324->48) để mũi tên chỉ nối các ô liền kề.',
    '   - Mỗi edge: { "id": "e-1", "from": nodeId, "to": nodeId, "arrow": true|false, "label": string (<=16 ký tự, có thể rỗng) }.',
    '4) Nếu "kind": "timeline" (Thanh thời gian):',
    `   - "data": { "note": string, "startDate": "YYYY-MM-DD", "endDate": "YYYY-MM-DD", "milestones": [...] } (nếu tài liệu dùng số tuần/tháng tương đối mà chưa có ngày cụ thể, lấy mốc bắt đầu từ hôm nay ${todayIso}).`,
    '   - Mỗi milestone: { "id": "m-1", "date": "YYYY-MM-DD", "title": string (<=50 ký tự), "description": string, "color": hex, "status": "todo"|"doing"|"done" }.',
    '   - Đảm bảo startDate < endDate và mọi milestone.date nằm trong khoảng [startDate, endDate].',
    '5) Chỉ dùng các mã màu hex sau: "#f59e0b", "#3b82f6", "#10b981", "#8b5cf6", "#ef4444", "#06b6d4", "#ec4899".',
    '',
    'MẪU JSON CHUẨN (ví dụ 1 roadmap):',
    '```json',
    '{',
    '  "format": "todolite-roadmap",',
    '  "version": 1,',
    '  "roadmap": {',
    '    "title": "Tên lộ trình ngắn gọn",',
    '    "kind": "flowchart",',
    '    "is_visible": 1,',
    '    "data": {',
    '      "note": "Ghi chú tổng quan, mục tiêu chung...",',
    '      "nodes": [',
    '        { "id": "n-1", "title": "Bước 1: Nền tảng", "description": "Chi tiết cần học/làm...", "x": 48, "y": 60, "color": "#f59e0b", "status": "todo" }',
    '      ],',
    '      "edges": []',
    '    }',
    '  }',
    '}',
    '```',
    '',
    '[DÁN NỘI DUNG HOẶC ĐÍNH KÈM FILE LỘ TRÌNH CỦA BẠN VÀO ĐÂY]'
  ].join('\n');
}

function extractJsonCandidate(trimmedText) {
  if (trimmedText.startsWith('{') || trimmedText.startsWith('[')) {
    return trimmedText;
  }

  // Support AI responses wrapped in ```json ... ``` or ``` ... ``` with optional surrounding prose
  const fenceRegex = /```(?:json|JSON)?\s*([\s\S]*?)```/g;
  let match;
  while ((match = fenceRegex.exec(trimmedText)) !== null) {
    const inner = (match[1] || '').trim();
    if (inner.startsWith('{') || inner.startsWith('[')) {
      return inner;
    }
  }
  return null;
}

export function parseImportedRoadmap(rawText) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) {
    throw new Error('Vui lòng chọn tệp hoặc dán nội dung lộ trình cần nạp.');
  }

  const jsonCandidate = extractJsonCandidate(trimmed);
  if (jsonCandidate !== null) {
    let parsed;
    try {
      parsed = JSON.parse(jsonCandidate);
    } catch (err) {
      throw new Error('JSON không đúng cú pháp: ' + err.message);
    }

    if (Array.isArray(parsed)) {
      if (parsed.length === 0) throw new Error('Danh sách lộ trình trống.');
      return {
        sourceFormat: 'json',
        items: parsed.map((obj, idx) => normalizeImportedItem(obj, `Lộ trình ${idx + 1}`))
      };
    }

    if (parsed && parsed.format === 'todolite-roadmap' && parsed.roadmap) {
      return {
        sourceFormat: 'todolite-roadmap',
        items: [normalizeImportedItem(parsed.roadmap)]
      };
    }

    if (parsed && Array.isArray(parsed.roadmaps)) {
      if (parsed.roadmaps.length === 0) {
        throw new Error('Tệp sao lưu này không chứa lộ trình nào.');
      }
      return {
        sourceFormat: 'todolite-backup',
        items: parsed.roadmaps.map((rm, idx) => normalizeImportedItem(rm, `Lộ trình ${idx + 1}`))
      };
    }

    return {
      sourceFormat: 'json',
      items: [normalizeImportedItem(parsed)]
    };
  }

  return parseMarkdownRoadmap(trimmed);
}
