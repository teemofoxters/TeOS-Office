(() => {
  const F = window.TexcelFormulas;
  const ROWS = 40;
  const COLS = 18;
  const $ = (id) => document.getElementById(id);

  const state = {
    theme: 'hybrid-light',
    lang: 'ru',
    filePath: null,
    dirty: false,
    title: 'Таблица',
    sheets: [{ name: 'Лист 1', cells: {} }],
    activeSheet: 0,
    selR: 0,
    selC: 0,
    rangeEndR: 0,
    rangeEndC: 0,
    filterText: '',
    computed: {}
  };

  const addr = (r, c) => `${F.idxToCol(c)}${r + 1}`;
  const curSheet = () => state.sheets[state.activeSheet];
  const setDirty = (v) => { state.dirty = v; $('dirtyDot').classList.toggle('show', v); };

  function renderThemeDrawer() {
    const body = $('tdBody');
    const list = window.TERD_THEMES || [];
    const grp = (title, items) => `<div><div class="td-group-title">${title}</div><div class="td-grid">${
      items.map((th) => `<button class="td-card ${state.theme === th.id ? 'active' : ''}" data-pick-theme="${th.id}">
        <div class="td-swatches">${th.colors.map((c) => `<i style="background:${c}"></i>`).join('')}</div>
        <div class="td-row"><span class="td-name">${th.name}</span><span class="td-badge">${th.badge}</span></div>
      </button>`).join('')
    }</div></div>`;
    body.innerHTML = grp('Project 366', list.filter((x) => x.group === 'office')) + grp('TeOS Eras (15)', list.filter((x) => x.group === 'teos'));
    body.querySelectorAll('[data-pick-theme]').forEach((b) => {
      b.onclick = () => {
        state.theme = b.dataset.pickTheme;
        document.body.dataset.theme = state.theme;
        renderThemeDrawer();
        window.office366API.savePrefs({ theme: state.theme });
      };
    });
  }

  function recalc() {
    const sh = curSheet();
    state.computed = F.evaluateSheet(sh.cells || {});
    for (const [k, v] of Object.entries(state.computed)) {
      if (sh.cells[k]) sh.cells[k].val = v;
    }
  }

  function getRangeBounds() {
    return {
      r1: Math.min(state.selR, state.rangeEndR),
      r2: Math.max(state.selR, state.rangeEndR),
      c1: Math.min(state.selC, state.rangeEndC),
      c2: Math.max(state.selC, state.rangeEndC)
    };
  }

  function updateStatusAgg() {
    const { r1, r2, c1, c2 } = getRangeBounds();
    const nums = [];
    for (let r = r1; r <= r2; r++) {
      for (let c = c1; c <= c2; c++) {
        const v = state.computed[addr(r, c)];
        if (v !== '' && v !== undefined && Number.isFinite(Number(v))) nums.push(Number(v));
      }
    }
    const sum = nums.reduce((a, b) => a + b, 0);
    const avg = nums.length ? sum / nums.length : 0;
    $('txStatusAgg').textContent = `COUNT: ${nums.length} · SUM: ${Number(sum.toFixed(2))} · AVG: ${Number(avg.toFixed(2))}`;
  }

  function syncFormulaBar() {
    const ref = addr(state.selR, state.selC);
    const cell = curSheet().cells[ref];
    $('cellAddr').textContent = ref;
    $('formulaInput').value = cell ? (cell.raw ?? '') : '';
    $('inspFmt').value = cell?.fmt || 'auto';
    if (cell?.fg) $('inspFg').value = cell.fg;
    if (cell?.bg) $('inspBg').value = cell.bg;
    updateStatusAgg();
  }

  function renderSheetTabs() {
    const wrap = $('sheetTabs');
    wrap.innerHTML = '';
    state.sheets.forEach((sh, i) => {
      const btn = document.createElement('button');
      btn.className = `tx-sheet-tab ${i === state.activeSheet ? 'active' : ''}`;
      btn.textContent = sh.name;
      btn.onclick = () => { state.activeSheet = i; recalc(); renderGrid(); renderSheetTabs(); syncFormulaBar(); };
      wrap.appendChild(btn);
    });
  }

  function renderGrid() {
    recalc();
    const sh = curSheet();
    const tbl = $('sheetGrid');
    tbl.className = 'tx-grid' + ($('chkZebra').checked ? ' zebra' : '') + ($('chkHeaderRow').checked ? ' hdr-row' : '');
    const { r1, r2, c1, c2 } = getRangeBounds();
    const flt = (state.filterText || '').trim().toLowerCase();

    let html = '<thead><tr><th class="corner"></th>';
    for (let c = 0; c < COLS; c++) html += `<th>${F.idxToCol(c)}</th>`;
    html += '</tr></thead><tbody>';
    for (let r = 0; r < ROWS; r++) {
      if (flt && r > 0) {
        let match = false;
        for (let c = 0; c < COLS; c++) {
          const v = String(state.computed[addr(r, c)] ?? '').toLowerCase();
          if (v.includes(flt)) { match = true; break; }
        }
        if (!match) continue;
      }
      html += `<tr><th>${r + 1}</th>`;
      for (let c = 0; c < COLS; c++) {
        const ref = addr(r, c);
        const cell = sh.cells[ref];
        const val = state.computed[ref];
        const disp = F.formatDisplayValue(val, cell?.fmt || 'auto');
        const isSel = r === state.selR && c === state.selC;
        const inRng = (r1 !== r2 || c1 !== c2) && r >= r1 && r <= r2 && c >= c1 && c <= c2;
        const isNum = val !== '' && val !== undefined && Number.isFinite(Number(val));
        const styles = [];
        if (cell?.bold) styles.push('font-weight:700');
        if (cell?.italic) styles.push('font-style:italic');
        if (cell?.align) styles.push(`text-align:${cell.align}`);
        if (cell?.fg) styles.push(`color:${cell.fg}`);
        if (cell?.bg) styles.push(`background:${cell.bg}`);
        html += `<td data-r="${r}" data-c="${c}" class="${isSel ? 'selected' : ''} ${inRng ? 'in-range' : ''} ${isNum ? 'num' : ''}" style="${styles.join(';')}">${String(disp).replace(/</g, '&lt;')}</td>`;
      }
      html += '</tr>';
    }
    html += '</tbody>';
    tbl.innerHTML = html;

    tbl.querySelectorAll('td').forEach((td) => {
      td.onmousedown = (e) => {
        const r = Number(td.dataset.r), c = Number(td.dataset.c);
        if (e.shiftKey) {
          state.rangeEndR = r; state.rangeEndC = c;
        } else {
          state.selR = r; state.selC = c;
          state.rangeEndR = r; state.rangeEndC = c;
        }
        renderGrid();
        syncFormulaBar();
      };
      td.ondblclick = () => {
        $('formulaInput').focus();
        $('formulaInput').select();
      };
    });
  }

  function setCellProp(prop, val) {
    const sh = curSheet();
    const { r1, r2, c1, c2 } = getRangeBounds();
    for (let r = r1; r <= r2; r++) {
      for (let c = c1; c <= c2; c++) {
        const ref = addr(r, c);
        if (!sh.cells[ref]) sh.cells[ref] = { raw: '' };
        sh.cells[ref][prop] = val;
      }
    }
    setDirty(true);
    renderGrid();
    syncFormulaBar();
  }

  function renderChart(type = 'bar') {
    const { r1, r2, c1, c2 } = getRangeBounds();
    const items = [];
    for (let r = r1; r <= r2; r++) {
      const label = String(state.computed[addr(r, c1)] ?? `R${r + 1}`);
      const valCol = c2 > c1 ? c2 : c1;
      const v = Number(state.computed[addr(r, valCol)]);
      if (Number.isFinite(v)) items.push({ label: label.slice(0, 10), value: Math.max(0, v) });
    }
    if (!items.length) {
      for (let r = 1; r <= 6; r++) {
        const lbl = state.computed[addr(r, 0)];
        const v = Number(state.computed[addr(r, 1)]);
        if (lbl && Number.isFinite(v)) items.push({ label: String(lbl).slice(0, 10), value: Math.max(0, v) });
      }
    }
    if (!items.length) return;
    const colors = ['#217346', '#2B579A', '#F97316', '#8B5CF6', '#0EA5E9', '#EC4899'];
    const maxVal = Math.max(...items.map((x) => x.value), 1);
    let svg = '';
    if (type === 'bar') {
      const bw = Math.max(18, Math.floor(320 / items.length) - 8);
      svg = `<svg viewBox="0 0 390 190" width="388" height="190" xmlns="http://www.w3.org/2000/svg">`;
      items.forEach((it, i) => {
        const h = Math.round((it.value / maxVal) * 140);
        const x = 32 + i * (bw + 8), y = 158 - h;
        svg += `<rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="5" fill="${colors[i % colors.length]}"/>`;
        svg += `<text x="${x + bw / 2}" y="${y - 4}" text-anchor="middle" font-size="10" fill="#334155">${it.value}</text>`;
        svg += `<text x="${x + bw / 2}" y="176" text-anchor="middle" font-size="10" fill="#64748b">${it.label}</text>`;
      });
      svg += `<line x1="22" y1="158" x2="378" y2="158" stroke="#cbd5e1"/></svg>`;
    } else if (type === 'line') {
      const step = items.length > 1 ? 320 / (items.length - 1) : 0;
      const pts = items.map((it, i) => [35 + i * step, 155 - Math.round((it.value / maxVal) * 130)]);
      svg = `<svg viewBox="0 0 390 190" width="388" height="190"><polyline fill="none" stroke="#217346" stroke-width="3" points="${pts.map((p) => p.join(',')).join(' ')}"/>`;
      pts.forEach(([x, y], i) => {
        svg += `<circle cx="${x}" cy="${y}" r="4.5" fill="#F97316"/><text x="${x}" y="${y - 8}" text-anchor="middle" font-size="10" fill="#334155">${items[i].value}</text><text x="${x}" y="176" text-anchor="middle" font-size="10" fill="#64748b">${items[i].label}</text>`;
      });
      svg += `</svg>`;
    } else {
      const sum = items.reduce((a, b) => a + b.value, 0) || 1;
      const r = 56, cx = 92, cy = 92, circ = 2 * Math.PI * r;
      let acc = 0;
      svg = `<svg viewBox="0 0 388 186" width="388" height="186">`;
      items.forEach((it, i) => {
        const len = (it.value / sum) * circ;
        svg += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${colors[i % colors.length]}" stroke-width="24" stroke-dasharray="${len} ${circ}" stroke-dashoffset="${-acc}" transform="rotate(-90 ${cx} ${cy})"/>`;
        acc += len;
        svg += `<rect x="190" y="${26 + i * 22}" width="10" height="10" rx="2" fill="${colors[i % colors.length]}"/><text x="206" y="${35 + i * 22}" font-size="11" fill="#334155">${it.label}: ${it.value}</text>`;
      });
      svg += `</svg>`;
    }
    $('chartTitle').textContent = `${type.toUpperCase()} Chart`;
    $('chartSvgWrap').innerHTML = svg;
    $('chartCard').classList.remove('hidden');
  }

  function sortCol(asc = true) {
    const sh = curSheet();
    const col = state.selC;
    const rows = [];
    let maxR = 0;
    for (const ref of Object.keys(sh.cells)) {
      const p = F.parseRef(ref);
      if (p && p.r > maxR) maxR = p.r;
    }
    for (let r = 1; r <= maxR; r++) {
      const rowMap = {};
      for (let c = 0; c < COLS; c++) {
        const ref = addr(r, c);
        if (sh.cells[ref]) rowMap[c] = sh.cells[ref];
      }
      const key = state.computed[addr(r, col)] ?? '';
      if (Object.keys(rowMap).length) rows.push({ key, rowMap });
    }
    rows.sort((a, b) => {
      const na = Number(a.key), nb = Number(b.key);
      const cmp = (Number.isFinite(na) && Number.isFinite(nb)) ? na - nb : String(a.key).localeCompare(String(b.key));
      return asc ? cmp : -cmp;
    });
    const newCells = {};
    for (let c = 0; c < COLS; c++) {
      const h = addr(0, c);
      if (sh.cells[h]) newCells[h] = sh.cells[h];
    }
    rows.forEach((entry, idx) => {
      for (const [c, data] of Object.entries(entry.rowMap)) {
        newCells[addr(idx + 1, Number(c))] = data;
      }
    });
    sh.cells = newCells;
    setDirty(true);
    renderGrid();
  }

  function applyTemplate(id) {
    const tpl = window.TEXCEL_TEMPLATES.find((x) => x.id === id) || window.TEXCEL_TEMPLATES[0];
    state.title = tpl.title.ru;
    state.sheets = JSON.parse(JSON.stringify(tpl.sheets));
    state.activeSheet = 0;
    state.selR = 0; state.selC = 0; state.rangeEndR = 0; state.rangeEndC = 0;
    state.filePath = null;
    $('wbTitle').value = state.title;
    $('startOverlay').classList.add('hidden');
    setDirty(false);
    renderSheetTabs();
    renderGrid();
    syncFormulaBar();
  }

  async function saveWb(forceExt = null, saveAs = false) {
    recalc();
    const res = await window.office366API.saveFile({
      appId: 'texcel',
      filePath: state.filePath,
      forceExt,
      saveAs,
      docState: { title: $('wbTitle').value.trim() || 'Workbook', sheets: state.sheets, activeSheet: state.activeSheet }
    });
    if (res && res.ok && !forceExt) { state.filePath = res.filePath; setDirty(false); }
  }

  async function openWb(filePath = null) {
    const res = filePath
      ? await window.office366API.openPath(filePath)
      : await window.office366API.openDialog({ appId: 'texcel' });
    if (res && res.ok && res.doc?.sheets) {
      state.filePath = res.filePath;
      state.title = res.doc.title || 'Workbook';
      state.sheets = res.doc.sheets;
      state.activeSheet = 0;
      $('wbTitle').value = state.title;
      $('startOverlay').classList.add('hidden');
      $('backstage').classList.add('hidden');
      setDirty(false);
      renderSheetTabs();
      renderGrid();
      syncFormulaBar();
    }
  }

  function renderTemplates() {
    const grid = $('tplGrid');
    grid.innerHTML = '';
    window.TEXCEL_TEMPLATES.forEach((tpl) => {
      const card = document.createElement('div');
      card.className = 'tx-tpl-card';
      card.innerHTML = `<b>${tpl.title[state.lang] || tpl.title.en}</b><small>${tpl.desc[state.lang] || tpl.desc.en}</small>`;
      card.onclick = () => applyTemplate(tpl.id);
      grid.appendChild(card);
    });
  }

  function wire() {
    $('btnLauncher').onclick = () => window.office366API.openLauncher();
    $('bsLauncher').onclick = () => window.office366API.openLauncher();
    $('btnSave').onclick = () => saveWb();
    $('btnOpen').onclick = () => openWb();
    $('wbTitle').oninput = () => { state.title = $('wbTitle').value; setDirty(true); };

    $('formulaInput').onkeydown = (e) => {
      if (e.key === 'Enter') {
        const ref = addr(state.selR, state.selC);
        const sh = curSheet();
        sh.cells[ref] = { ...(sh.cells[ref] || {}), raw: $('formulaInput').value };
        setDirty(true);
        state.selR = Math.min(ROWS - 1, state.selR + 1);
        state.rangeEndR = state.selR; state.rangeEndC = state.selC;
        renderGrid(); syncFormulaBar();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        const ref = addr(state.selR, state.selC);
        curSheet().cells[ref] = { ...(curSheet().cells[ref] || {}), raw: $('formulaInput').value };
        setDirty(true);
        state.selC = Math.min(COLS - 1, state.selC + 1);
        state.rangeEndR = state.selR; state.rangeEndC = state.selC;
        renderGrid(); syncFormulaBar();
      }
    };

    const doSum = () => {
      const { r1, r2, c1 } = getRangeBounds();
      const targetRef = addr(Math.min(ROWS - 1, r2 + 1), c1);
      const expr = `=SUM(${addr(r1, c1)}:${addr(r2, c1)})`;
      curSheet().cells[targetRef] = { ...(curSheet().cells[targetRef] || {}), raw: expr, bold: true };
      state.selR = Math.min(ROWS - 1, r2 + 1); state.rangeEndR = state.selR; state.rangeEndC = c1;
      setDirty(true); renderGrid(); syncFormulaBar();
    };
    $('pillAutoSum').onclick = doSum;
    $('pillChart').onclick = () => renderChart('bar');
    $('rbChartBar').onclick = () => renderChart('bar');
    $('rbChartLine').onclick = () => renderChart('line');
    $('rbChartPie').onclick = () => renderChart('pie');
    $('rbHideChart').onclick = () => $('chartCard').classList.add('hidden');
    $('closeChartBtn').onclick = () => $('chartCard').classList.add('hidden');
    $('pillSortAsc').onclick = () => sortCol(true); $('rbSortAsc').onclick = () => sortCol(true);
    $('pillSortDesc').onclick = () => sortCol(false); $('rbSortDesc').onclick = () => sortCol(false);
    $('pillCurrency').onclick = () => setCellProp('fmt', 'currency');
    $('pillPercent').onclick = () => setCellProp('fmt', 'percent');
    $('rbFmtAuto').onclick = () => setCellProp('fmt', 'auto');
    $('rbFmtCur').onclick = () => setCellProp('fmt', 'currency');
    $('rbFmtPct').onclick = () => setCellProp('fmt', 'percent');
    $('rbFmtNum').onclick = () => setCellProp('fmt', 'number');
    $('inspFmt').onchange = (e) => setCellProp('fmt', e.target.value);
    $('inspFg').oninput = (e) => setCellProp('fg', e.target.value);
    $('inspBg').oninput = (e) => setCellProp('bg', e.target.value);
    $('inspClearBg').onclick = () => setCellProp('bg', '');
    const toggleBold = () => {
      const ref = addr(state.selR, state.selC);
      setCellProp('bold', !curSheet().cells[ref]?.bold);
    };
    $('rbBold').onclick = toggleBold; $('inspBold').onclick = toggleBold;
    $('rbItalic').onclick = () => { const ref = addr(state.selR, state.selC); setCellProp('italic', !curSheet().cells[ref]?.italic); };
    $('rbAlignL').onclick = () => setCellProp('align', 'left');
    $('rbAlignC').onclick = () => setCellProp('align', 'center');
    $('rbAlignR').onclick = () => setCellProp('align', 'right');
    $('rbClearCell').onclick = () => { delete curSheet().cells[addr(state.selR, state.selC)]; setDirty(true); renderGrid(); syncFormulaBar(); };
    $('filterInput').oninput = (e) => { state.filterText = e.target.value; renderGrid(); };
    $('chkZebra').onchange = renderGrid;
    $('chkHeaderRow').onchange = renderGrid;

    document.querySelectorAll('.tx-rb.fn').forEach((b) => {
      b.onclick = () => {
        $('formulaInput').value = `=${b.dataset.fn}(`;
        $('formulaInput').focus();
      };
    });

    const addSheet = () => {
      state.sheets.push({ name: `Лист ${state.sheets.length + 1}`, cells: {} });
      state.activeSheet = state.sheets.length - 1;
      setDirty(true); renderSheetTabs(); renderGrid(); syncFormulaBar();
    };
    $('pillAddSheet').onclick = addSheet;
    $('btnBarAddSheet').onclick = addSheet;

    document.querySelectorAll('.tx-tab').forEach((tab) => {
      tab.onclick = () => {
        document.querySelectorAll('.tx-tab').forEach((t) => t.classList.remove('active'));
        document.querySelectorAll('.tx-rpanel').forEach((p) => p.classList.remove('active'));
        tab.classList.add('active');
        document.querySelector(`.tx-rpanel[data-panel="${tab.dataset.tab}"]`).classList.add('active');
      };
    });

    $('btnToggleInsp').onclick = () => $('txInspector').classList.toggle('hidden');
    $('btnThemes').onclick = () => { renderThemeDrawer(); $('themeDrawer').classList.toggle('hidden'); };
    $('tdCloseBtn').onclick = () => $('themeDrawer').classList.add('hidden');
    $('btnFile').onclick = () => $('backstage').classList.remove('hidden');
    $('bsBack').onclick = () => $('backstage').classList.add('hidden');
    $('bsNew').onclick = () => { $('backstage').classList.add('hidden'); $('startOverlay').classList.remove('hidden'); };
    $('bsOpen').onclick = () => openWb();
    $('bsSave').onclick = () => { $('backstage').classList.add('hidden'); saveWb(); };
    $('bsExpXlsx').onclick = () => saveWb('xlsx', true);
    $('cardXlsx').onclick = () => saveWb('xlsx', true);
    $('btnQuickXlsx').onclick = () => saveWb('xlsx', true);
    $('bsExpCsv').onclick = () => saveWb('csv', true);
    $('cardCsv').onclick = () => saveWb('csv', true);
    $('btnQuickCsv').onclick = () => saveWb('csv', true);
    $('cardTexc').onclick = () => saveWb('texc', true);
    $('bsExpPdf').onclick = () => { $('backstage').classList.add('hidden'); window.office366API.exportPdf({ title: state.title, landscape: true }); };
    $('startOpenBtn').onclick = () => openWb();
    $('startCloseBtn').onclick = () => $('startOverlay').classList.add('hidden');

    window.office366API.onPrefsChanged((prefs) => {
      if (prefs.theme) { state.theme = prefs.theme; document.body.dataset.theme = state.theme; renderThemeDrawer(); }
      if (prefs.lang) state.lang = prefs.lang;
    });
    window.office366API.onHandoff((h) => {
      if (h?.filePath) openWb(h.filePath);
      else if (h?.templateId) applyTemplate(h.templateId);
    });
    window.addEventListener('keydown', (e) => {
      if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
      if (!$('startOverlay').classList.contains('hidden') || !$('backstage').classList.contains('hidden')) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); state.selR = Math.min(ROWS - 1, state.selR + 1); state.rangeEndR = state.selR; state.rangeEndC = state.selC; renderGrid(); syncFormulaBar(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); state.selR = Math.max(0, state.selR - 1); state.rangeEndR = state.selR; state.rangeEndC = state.selC; renderGrid(); syncFormulaBar(); }
      else if (e.key === 'ArrowRight' || e.key === 'Tab') { e.preventDefault(); state.selC = Math.min(COLS - 1, state.selC + 1); state.rangeEndR = state.selR; state.rangeEndC = state.selC; renderGrid(); syncFormulaBar(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); state.selC = Math.max(0, state.selC - 1); state.rangeEndR = state.selR; state.rangeEndC = state.selC; renderGrid(); syncFormulaBar(); }
      else if (e.key === 'Backspace' || e.key === 'Delete') { delete curSheet().cells[addr(state.selR, state.selC)]; setDirty(true); renderGrid(); syncFormulaBar(); }
      else if (e.key === 'Enter') { $('formulaInput').focus(); }
      else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
        $('formulaInput').value = e.key;
        $('formulaInput').focus();
      }
    });
    window.office366API.onMenuAction((a) => {
      if (a === 'save') saveWb();
      else if (a === 'save-as') saveWb(null, true);
      else if (a === 'open') openWb();
      else if (a === 'new') $('startOverlay').classList.remove('hidden');
      else if (a === 'export-pdf') window.office366API.exportPdf({ title: state.title, landscape: true });
    });
  }

  async function init() {
    if (window.office366API.platform === 'darwin') document.body.classList.add('platform-darwin');
    const saved = await window.office366API.getState();
    if (saved?.prefs?.theme) state.theme = saved.prefs.theme;
    if (saved?.prefs?.lang) state.lang = saved.prefs.lang;
    document.body.dataset.theme = state.theme;
    renderTemplates();
    wire();
    applyTemplate('budget');
    $('startOverlay').classList.remove('hidden');

    const payload = await window.office366API.getInitPayload();
    if (payload?.filePath) await openWb(payload.filePath);
    else if (payload?.templateId) applyTemplate(payload.templateId);
  }

  init();
})();
