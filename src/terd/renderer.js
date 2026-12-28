(() => {
  const PAPER_CM = {
    A4: { w: 21.0, h: 29.7 },
    Letter: { w: 21.59, h: 27.94 },
    A5: { w: 14.8, h: 21.0 },
    Legal: { w: 21.59, h: 35.56 }
  };

  const DOC_THEMES = {
    office: { font: 'Calibri', hColor: '#2B579A', accent: '#5B9BD5', bg: '#ffffff' },
    apple: { font: 'Helvetica Neue', hColor: '#1c1917', accent: '#F97316', bg: '#ffffff' },
    emerald: { font: 'Helvetica Neue', hColor: '#558B2F', accent: '#9CCC65', bg: '#ffffff' },
    mono: { font: 'SF Pro Text', hColor: '#111827', accent: '#4B5563', bg: '#ffffff' },
    violet: { font: 'Helvetica Neue', hColor: '#5B21B6', accent: '#8B5CF6', bg: '#ffffff' },
    serif: { font: 'Georgia', hColor: '#7C2D12', accent: '#B45309', bg: '#fffcf7' }
  };

  const CHROME_MODES = ['hybrid', 'pages', '2013'];
  const ALL_THEMES = () => window.TERD_THEMES || [];

  const state = {
    lang: 'ru',
    theme: 'hybrid-light',
    chromeMode: 'hybrid',
    viewMode: 'print',
    showRuler: true,
    showSidebar: false,
    showInspector: true,
    inspectorMode: 'format',
    zoom: 100,
    filePath: null,
    dirty: false,
    recents: [],
    selectedTemplateId: 'blank',
    selectedCat: 'all',
    painterStyle: null,
    page: {
      size: 'A4',
      orientation: 'portrait',
      margins: { top: 2, bottom: 2, left: 2, right: 2 },
      showHeader: true,
      showFooter: true,
      headerCm: 1.25,
      footerCm: 1.5,
      columns: 1,
      background: '#ffffff',
      border: 'none',
      watermark: '',
      numFormat: '1',
      hideFirst: false
    },
    comments: [],
    bookmarks: [],
    title: 'Без названия'
  };

  const $ = (id) => document.getElementById(id);
  const t = (path) => {
    const parts = path.split('.');
    let cur = window.TERD_I18N[state.lang] || window.TERD_I18N.ru;
    for (const p of parts) {
      if (cur && Object.prototype.hasOwnProperty.call(cur, p)) cur = cur[p];
      else return path;
    }
    return cur;
  };

  const toastEl = $('toast');
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2400);
  }

  function formatCm(n) {
    return Number(n).toFixed(2).replace('.', ',');
  }

  function setDirty(flag) {
    state.dirty = flag;
    $('unsavedDot').classList.toggle('show', flag);
    $('stSaveState').textContent = flag ? t('unsaved') : t('saved');
  }

  function savePrefs() {
    window.terdAPI.savePrefs({
      lang: state.lang,
      theme: state.theme,
      chromeMode: state.chromeMode,
      showRuler: state.showRuler,
      showInspector: state.showInspector,
      showSidebar: state.showSidebar
    });
  }

  function applyI18n() {
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      const val = t(key);
      if (typeof val === 'string') el.textContent = val;
    });
    $('startSearch').placeholder = t('start.searchPlaceholder');
    $('startLangSelect').value = state.lang;
    $('stLangToggle').textContent = t('status.langName');
    updateStats();
    renderStartCats();
    renderStartTemplates();
    if (!$('backstage').classList.contains('hidden')) {
      const active = document.querySelector('.bs-item.active');
      if (active && active.dataset.bs) renderBackstage(active.dataset.bs);
    }
  }

  function applyChromeAndTheme() {
    document.body.dataset.theme = state.theme;
    document.body.dataset.chrome = state.chromeMode;
    document.body.dataset.view = state.viewMode;
    const isLegacy = state.theme === 'teos-legacy';
    document.title = isLegacy ? 'linWord — linOS Office 1.0' : 'Terd — Tecrosoft Office 366';
    if ($('startBrandMark')) $('startBrandMark').textContent = isLegacy ? 'L' : 'T';
    if ($('startBrandName')) $('startBrandName').textContent = isLegacy ? 'linWord' : 'Terd';
    if ($('startBrandSub')) $('startBrandSub').textContent = isLegacy ? 'linOS 1.0 · One System. Every Era' : 'Tecrosoft Office 366';
    $('rulerBar').classList.toggle('hidden', !state.showRuler);
    $('sidebar').classList.toggle('hidden', !state.showSidebar);
    $('inspector').classList.toggle('hidden', !state.showInspector);
    $('chkRuler').checked = state.showRuler;
    $('chkSidebar').checked = state.showSidebar;
    $('chkInspector').checked = state.showInspector;
    $('btnToggleSidebar').classList.toggle('active', state.showSidebar);
    document.querySelectorAll('[data-view-mode]').forEach((b) => {
      b.classList.toggle('active', b.dataset.viewMode === state.viewMode);
    });
    renderThemeDrawer();
  }

  function renderThemeDrawer() {
    const body = $('tdBody');
    if (!body) return;
    const list = ALL_THEMES();
    const office = list.filter((th) => th.group === 'office');
    const teos = list.filter((th) => th.group === 'teos');
    const renderGroup = (label, items) => `
      <div>
        <div class="td-group-title">${label}</div>
        <div class="td-grid">
          ${items.map((th) => `
            <button class="td-card ${state.theme === th.id ? 'active' : ''}" data-pick-theme="${th.id}">
              <div class="td-swatches">${th.colors.map((c) => `<i style="background:${c}"></i>`).join('')}</div>
              <div class="td-row"><span class="td-name">${th.name}</span><span class="td-badge">${th.badge}</span></div>
            </button>
          `).join('')}
        </div>
      </div>`;
    body.innerHTML = renderGroup(t('themeDrawer.officeGroup'), office) + renderGroup(t('themeDrawer.teosGroup'), teos);
    body.querySelectorAll('[data-pick-theme]').forEach((btn) => {
      btn.onclick = () => {
        state.theme = btn.dataset.pickTheme;
        applyChromeAndTheme();
        savePrefs();
        const found = list.find((x) => x.id === state.theme);
        if (found) showToast(state.theme === 'teos-legacy' ? 'linOS 1.0 · One System. Every Era' : `Theme: ${found.name}`);
      };
    });
  }

  function applyPageSetup() {
    const p = state.page;
    const base = PAPER_CM[p.size] || PAPER_CM.A4;
    const w = p.orientation === 'landscape' ? base.h : base.w;
    const h = p.orientation === 'landscape' ? base.w : base.h;
    const sheet = $('pageSheet');
    sheet.style.width = `${w}cm`;
    sheet.style.minHeight = `${h}cm`;
    sheet.style.padding = `${p.margins.top}cm ${p.margins.right}cm ${p.margins.bottom}cm ${p.margins.left}cm`;
    sheet.style.backgroundColor = p.background || '#ffffff';
    sheet.dataset.border = p.border || 'none';
    $('watermarkLayer').textContent = p.watermark || '';
    $('pageHeader').classList.toggle('hidden', !p.showHeader);
    $('pageFooter').classList.toggle('hidden', !p.showFooter);
    $('editorBody').style.columnCount = String(p.columns || 1);

    // Sync inspector & layout controls
    $('inspPaperSize').value = p.size;
    $('layPaperSize').value = p.size;
    $('layColumns').value = String(p.columns || 1);
    $('inspColumns').value = String(p.columns || 1);
    $('mTop').value = p.margins.top;
    $('mBottom').value = p.margins.bottom;
    $('mLeft').value = p.margins.left;
    $('mRight').value = p.margins.right;
    $('docShowHeader').checked = p.showHeader;
    $('docShowFooter').checked = p.showFooter;
    $('docHeaderCm').value = p.headerCm;
    $('docFooterCm').value = p.footerCm;
    $('secBgSw').style.background = p.background || '#ffffff';
    $('secBgColor').value = p.background || '#ffffff';
    $('desPageColor').value = p.background || '#ffffff';
    $('secNumFormat').value = p.numFormat || '1';
    $('secHideFirst').checked = Boolean(p.hideFirst);
    document.querySelectorAll('.orient-card').forEach((c) => {
      c.classList.toggle('active', c.dataset.orient === p.orientation);
    });
    $('orientDimsLabel').textContent = `${formatCm(w)} × ${formatCm(h)} cm`;
    renderRuler(w, p.margins.left, p.margins.right);
  }

  function renderRuler(widthCm, mLeftCm, mRightCm) {
    const pxPerCm = 37.795;
    const totalPx = Math.round(widthCm * pxPerCm);
    const track = $('rulerTrack');
    track.style.width = `${totalPx}px`;
    const leftSh = `<div class="ruler-margin" style="left:0;width:${Math.round(mLeftCm * pxPerCm)}px;"></div>`;
    const rightSh = `<div class="ruler-margin" style="right:0;width:${Math.round(mRightCm * pxPerCm)}px;"></div>`;
    let ticks = '';
    const steps = Math.floor(widthCm * 2);
    for (let i = 0; i <= steps; i++) {
      const cm = i / 2;
      const x = Math.round(cm * pxPerCm);
      const isWhole = i % 2 === 0;
      ticks += `<span class="ruler-tick" style="left:${x}px;height:${isWhole ? 10 : 5}px;"></span>`;
      if (isWhole && cm > 0 && cm < widthCm) {
        ticks += `<span class="ruler-num" style="left:${x}px;">${cm}</span>`;
      }
    }
    track.innerHTML = leftSh + rightSh + ticks;
  }

  function setZoom(val) {
    state.zoom = Math.max(50, Math.min(200, Number(val) || 100));
    $('pageWrapper').style.transform = `scale(${state.zoom / 100})`;
    $('zoomSlider').value = state.zoom;
    $('zoomLabel').textContent = `${state.zoom}%`;
    const opt = Array.from($('zoomSelect').options).find((o) => Number(o.value) === state.zoom);
    if (opt) $('zoomSelect').value = String(state.zoom);
  }

  function exec(cmd, value = null) {
    $('editorBody').focus();
    document.execCommand(cmd, false, value);
    setDirty(true);
    updateStats();
    syncToolbarStates();
  }

  function getSelectedBlock() {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return null;
    let node = sel.anchorNode;
    const editor = $('editorBody');
    while (node && node !== editor) {
      if (node.nodeType === 1 && ['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'BLOCKQUOTE', 'LI'].includes(node.tagName)) {
        return node;
      }
      node = node.parentNode;
    }
    return null;
  }

  function applyParagraphStyle(styleKey) {
    if (styleKey === 'title') {
      exec('formatBlock', 'h1');
      const blk = getSelectedBlock();
      if (blk) { blk.style.fontSize = '30pt'; blk.style.fontWeight = '300'; }
    } else if (styleKey === 'p-tight') {
      exec('formatBlock', 'p');
      const blk = getSelectedBlock();
      if (blk) { blk.style.marginBottom = '2px'; blk.style.lineHeight = '1.15'; }
    } else {
      exec('formatBlock', styleKey);
    }
    document.querySelectorAll('.style-card').forEach((c) => c.classList.toggle('active', c.dataset.style === styleKey));
    if (['p', 'h1', 'h2', 'h3', 'blockquote'].includes(styleKey)) $('inspParaStyle').value = styleKey;
    renderOutline();
  }

  function syncToolbarStates() {
    ['bold', 'italic', 'underline', 'strikeThrough', 'justifyLeft', 'justifyCenter', 'justifyRight', 'justifyFull'].forEach((cmd) => {
      let active = false;
      try { active = document.queryCommandState(cmd); } catch {}
      document.querySelectorAll(`[data-cmd="${cmd}"]`).forEach((b) => b.classList.toggle('active', active));
    });
    const blk = getSelectedBlock();
    if (blk) {
      $('inspDropCap').checked = blk.classList.contains('terd-drop-cap');
    }
  }

  function updateStats() {
    const text = ($('editorBody').innerText || '').trim();
    const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
    const chars = text.replace(/\s/g, '').length;
    const sheetH = $('pageSheet').offsetHeight || 1122;
    const pages = Math.max(1, Math.ceil(($('editorBody').scrollHeight + 140) / sheetH));
    $('stPage').textContent = t('status.pageOf').replace('{p}', 1).replace('{t}', pages);
    $('stWords').textContent = t('status.words').replace('{n}', words);
    $('stChars').textContent = t('status.chars').replace('{n}', chars);
    renderOutline();
    renderPageThumbs(pages);
  }

  function renderOutline() {
    const cont = $('sidebarHeadings');
    const heads = Array.from($('editorBody').querySelectorAll('h1, h2, h3'));
    if (!heads.length) {
      cont.innerHTML = `<div class="bm-empty">${t('sidebar.noHeadings')}</div>`;
      return;
    }
    cont.innerHTML = '';
    heads.forEach((h, i) => {
      if (!h.id) h.id = `terd-h-${i}-${Date.now()}`;
      const div = document.createElement('div');
      const lvl = h.tagName.slice(1);
      div.className = `outline-item lvl-${lvl}`;
      div.textContent = h.innerText.trim() || `Heading ${lvl}`;
      div.onclick = () => h.scrollIntoView({ behavior: 'smooth', block: 'center' });
      cont.appendChild(div);
    });
  }

  function renderPageThumbs(pages) {
    const cont = $('sidebarPages');
    cont.innerHTML = '';
    const snippet = ($('editorBody').innerText || '').slice(0, 260);
    for (let i = 1; i <= pages; i++) {
      const th = document.createElement('div');
      th.className = 'page-thumb';
      th.textContent = i === 1 ? snippet : `Page ${i}`;
      th.onclick = () => {
        const scroll = $('canvasScroll');
        scroll.scrollTo({ top: (i - 1) * ($('pageSheet').offsetHeight || 1100) * (state.zoom / 100), behavior: 'smooth' });
      };
      cont.appendChild(th);
    }
  }

  function renderComments() {
    const cont = $('sidebarComments');
    cont.innerHTML = '';
    const addBtn = document.createElement('button');
    addBtn.className = 'insp-action-btn full';
    addBtn.style.marginBottom = '10px';
    addBtn.textContent = `+ ${t('sidebar.addComment')}`;
    addBtn.onclick = () => addComment();
    cont.appendChild(addBtn);

    if (!state.comments.length) {
      const empty = document.createElement('div');
      empty.className = 'bm-empty';
      empty.textContent = t('sidebar.noComments');
      cont.appendChild(empty);
      return;
    }
    state.comments.forEach((c, idx) => {
      const card = document.createElement('div');
      card.className = 'comment-card';
      card.innerHTML = `<div class="comment-meta"><span>${c.author || 'You'} · ${c.time}</span><button class="comment-del">✕</button></div><textarea rows="2" placeholder="${t('sidebar.commentPlaceholder')}"></textarea>`;
      const ta = card.querySelector('textarea');
      ta.value = c.text;
      ta.oninput = () => { c.text = ta.value; setDirty(true); };
      card.querySelector('.comment-del').onclick = () => { state.comments.splice(idx, 1); setDirty(true); renderComments(); };
      cont.appendChild(card);
    });
  }

  function addComment() {
    const selText = (window.getSelection()?.toString() || '').trim();
    state.comments.unshift({
      author: 'Teemo',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      text: selText ? `«${selText.slice(0, 60)}» — ` : ''
    });
    state.showSidebar = true;
    applyChromeAndTheme();
    document.querySelectorAll('.sb-tab').forEach((b) => b.classList.toggle('active', b.dataset.sb === 'comments'));
    $('sidebarHeadings').classList.add('hidden');
    $('sidebarPages').classList.add('hidden');
    $('sidebarComments').classList.remove('hidden');
    renderComments();
    setDirty(true);
  }

  function renderBookmarks() {
    const list = $('bookmarksList');
    if (!state.bookmarks.length) {
      list.innerHTML = `<div class="bm-empty"><div style="font-size:38px;opacity:0.28;margin-bottom:8px;">🔖</div>${t('inspector.noBookmarks')}</div>`;
      return;
    }
    list.innerHTML = '';
    state.bookmarks.forEach((bm, idx) => {
      const row = document.createElement('div');
      row.className = 'bm-item';
      row.innerHTML = `<span>🔖 ${bm.name}</span><button class="comment-del">✕</button>`;
      row.onclick = (e) => {
        if (e.target.classList.contains('comment-del')) return;
        const target = document.getElementById(bm.id);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      };
      row.querySelector('.comment-del').onclick = () => {
        state.bookmarks.splice(idx, 1);
        setDirty(true);
        renderBookmarks();
      };
      list.appendChild(row);
    });
  }

  function openPromptModal(title, defaultVal = '') {
    return new Promise((resolve) => {
      $('promptModalTitle').textContent = title;
      $('promptModalInput').value = defaultVal;
      $('promptModal').classList.remove('hidden');
      $('promptModalInput').focus();
      const finish = (val) => {
        $('promptModal').classList.add('hidden');
        $('promptOkBtn').onclick = null;
        $('promptCancelBtn').onclick = null;
        resolve(val);
      };
      $('promptOkBtn').onclick = () => finish($('promptModalInput').value);
      $('promptCancelBtn').onclick = () => finish(null);
      $('promptModalInput').onkeydown = (e) => {
        if (e.key === 'Enter') finish($('promptModalInput').value);
        if (e.key === 'Escape') finish(null);
      };
    });
  }

  function buildDocState() {
    return {
      title: $('docTitleInput').value.trim() || t('untitled'),
      html: $('editorBody').innerHTML,
      headerHtml: $('pageHeader').innerHTML,
      footerHtml: $('pageFooter').innerHTML,
      page: { ...state.page, margins: { ...state.page.margins } },
      comments: state.comments,
      bookmarks: state.bookmarks
    };
  }

  function loadDocIntoEditor(doc, filePath = null) {
    state.filePath = filePath;
    state.title = doc.title || t('untitled');
    $('docTitleInput').value = state.title;
    $('editorBody').innerHTML = doc.html || '<p><br></p>';
    $('pageHeader').innerHTML = doc.headerHtml || '';
    $('pageFooter').innerHTML = doc.footerHtml || '';
    if (doc.page) {
      state.page = {
        ...state.page,
        ...doc.page,
        margins: { ...state.page.margins, ...(doc.page.margins || {}) }
      };
    }
    state.comments = Array.isArray(doc.comments) ? doc.comments : [];
    state.bookmarks = Array.isArray(doc.bookmarks) ? doc.bookmarks : [];
    applyPageSetup();
    renderComments();
    renderBookmarks();
    setDirty(false);
    updateStats();
  }

  async function saveDocument(forceExt = null, saveAs = false) {
    const res = await window.terdAPI.saveFile({
      docState: buildDocState(),
      filePath: state.filePath,
      forceExt,
      saveAs
    });
    if (res && res.ok) {
      if (!forceExt) {
        state.filePath = res.filePath;
        setDirty(false);
      }
      if (res.recents) state.recents = res.recents;
      showToast(`${t('saved')}: ${res.filePath.split(/[\\/]/).pop()}`);
    } else if (res && res.error) {
      showToast(`Error: ${res.error}`);
    }
  }

  async function openDocumentDialog() {
    const res = await window.terdAPI.openDialog();
    if (res && res.ok) {
      loadDocIntoEditor(res.doc, res.filePath);
      if (res.recents) state.recents = res.recents;
      $('startScreen').classList.add('hidden');
      $('backstage').classList.add('hidden');
      showToast(`Opened: ${res.doc.title}`);
    } else if (res && res.error) {
      showToast(`Error: ${res.error}`);
    }
  }

  async function openRecent(filePath) {
    const res = await window.terdAPI.openPath(filePath);
    if (res && res.ok) {
      loadDocIntoEditor(res.doc, res.filePath);
      if (res.recents) state.recents = res.recents;
      $('startScreen').classList.add('hidden');
      $('backstage').classList.add('hidden');
    } else if (res && res.error) {
      showToast(`Error: ${res.error}`);
    }
  }

  function applyTemplate(tplId) {
    const tpl = window.TERD_TEMPLATES.find((x) => x.id === tplId) || window.TERD_TEMPLATES[0];
    loadDocIntoEditor({
      title: tpl.id === 'blank' ? t('untitled') : (tpl.title[state.lang] || tpl.title.en),
      html: tpl.html,
      page: { ...state.page, ...tpl.page, margins: { ...tpl.page.margins } },
      comments: [],
      bookmarks: []
    }, null);
    $('startScreen').classList.add('hidden');
    $('backstage').classList.add('hidden');
  }

  // Start Screen Rendering
  function renderStartCats() {
    const cats = ['all', 'recents', 'basic', 'cv', 'business', 'letters', 'reports', 'newsletters', 'certificates', 'cards', 'books'];
    const wrap = $('startCats');
    wrap.innerHTML = '';
    cats.forEach((cat) => {
      const btn = document.createElement('button');
      btn.className = `start-cat-btn ${state.selectedCat === cat ? 'active' : ''}`;
      btn.textContent = t(`start.cats.${cat}`);
      btn.onclick = () => {
        state.selectedCat = cat;
        renderStartCats();
        renderStartTemplates();
      };
      wrap.appendChild(btn);
    });
  }

  function renderStartTemplates() {
    const query = ($('startSearch').value || '').trim().toLowerCase();
    const recBlock = $('startRecentsBlock');
    const recList = $('startRecentsList');
    if (state.recents.length && (state.selectedCat === 'all' || state.selectedCat === 'recents')) {
      recBlock.classList.remove('hidden');
      recList.innerHTML = '';
      state.recents.slice(0, 6).forEach((r) => {
        const el = document.createElement('div');
        el.className = 'recent-item';
        el.innerHTML = `<div class="recent-title">📄 ${r.title}</div><div class="recent-path">${r.path}</div>`;
        el.onclick = () => openRecent(r.path);
        recList.appendChild(el);
      });
    } else {
      recBlock.classList.add('hidden');
    }

    $('startCatTitle').textContent = t(`start.cats.${state.selectedCat}`);
    const grid = $('templateGrid');
    grid.innerHTML = '';
    if (state.selectedCat === 'recents' && !state.recents.length) {
      grid.innerHTML = `<div style="color:#a69d9f;font-size:13px;">${t('start.emptyRecents')}</div>`;
      return;
    }
    const list = window.TERD_TEMPLATES.filter((tpl) => {
      if (state.selectedCat !== 'all' && state.selectedCat !== 'recents' && tpl.cat !== state.selectedCat) return false;
      if (query) {
        const nm = `${tpl.title.ru} ${tpl.title.en} ${tpl.cat}`.toLowerCase();
        if (!nm.includes(query)) return false;
      }
      return true;
    });
    list.forEach((tpl) => {
      const card = document.createElement('div');
      card.className = `tpl-card ${state.selectedTemplateId === tpl.id ? 'selected' : ''}`;
      card.innerHTML = `<div class="tpl-thumb">${tpl.preview}</div><div class="tpl-name">${tpl.title[state.lang] || tpl.title.en}</div>`;
      card.onclick = () => {
        state.selectedTemplateId = tpl.id;
        renderStartTemplates();
      };
      card.ondblclick = () => applyTemplate(tpl.id);
      grid.appendChild(card);
    });
  }

  // Office 2013 Backstage
  function renderBackstage(section) {
    document.querySelectorAll('.bs-item[data-bs]').forEach((b) => b.classList.toggle('active', b.dataset.bs === section));
    const main = $('bsMain');
    const text = ($('editorBody').innerText || '').trim();
    const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
    const chars = text.replace(/\s/g, '').length;

    if (section === 'info') {
      main.innerHTML = `<h1>${t('backstage.info')}</h1>
        <div class="bs-card" style="max-width:540px;cursor:default;">
          <h3>${t('backstage.properties')}</h3>
          <div class="bs-kv"><span>${t('appName')}</span><b>${state.title}</b></div>
          <div class="bs-kv"><span>${t('backstage.words')}</span><b>${words}</b></div>
          <div class="bs-kv"><span>${t('backstage.chars')}</span><b>${chars}</b></div>
          <div class="bs-kv"><span>${t('backstage.format')}</span><b>${state.page.size}</b></div>
          <div class="bs-kv"><span>${t('backstage.orientation')}</span><b>${t(`inspector.${state.page.orientation}`)}</b></div>
          <div class="bs-kv"><span>Path</span><b style="max-width:300px;overflow:hidden;text-overflow:ellipsis;">${state.filePath || '—'}</b></div>
        </div>`;
    } else if (section === 'new') {
      $('backstage').classList.add('hidden');
      $('startScreen').classList.remove('hidden');
      renderStartTemplates();
    } else if (section === 'open') {
      main.innerHTML = `<h1>${t('backstage.open')}</h1>
        <button class="btn-primary-orange" id="bsBrowseOpen" style="margin-bottom:18px;">📂 ${t('start.openOther')}</button>
        <div class="bs-grid">${state.recents.map((r) => `<div class="bs-card" data-open-path="${r.path}"><h3>${r.title}</h3><p>${r.path}</p></div>`).join('') || `<p>${t('start.emptyRecents')}</p>`}</div>`;
      $('bsBrowseOpen').onclick = openDocumentDialog;
      main.querySelectorAll('[data-open-path]').forEach((el) => {
        el.onclick = () => openRecent(el.dataset.openPath);
      });
    } else if (section === 'export') {
      main.innerHTML = `<h1>${t('backstage.exportTitle')}</h1>
        <div class="bs-grid">
          <div class="bs-card" id="expDocx"><h3>${t('backstage.exportDocx')}</h3><p>${t('backstage.exportDocxDesc')}</p><span class="bs-badge">OOXML</span></div>
          <div class="bs-card" id="expPdf"><h3>${t('backstage.exportPdf')}</h3><p>${t('backstage.exportPdfDesc')}</p><span class="bs-badge">PDF</span></div>
          <div class="bs-card" id="expTerd"><h3>${t('backstage.exportTerd')}</h3><p>${t('backstage.exportTerdDesc')}</p><span class="bs-badge">Native</span></div>
          <div class="bs-card" id="expHtml"><h3>${t('backstage.exportHtml')}</h3><p>Clean standalone HTML</p></div>
          <div class="bs-card" id="expMd"><h3>${t('backstage.exportMd')}</h3><p>Markdown text format</p></div>
          <div class="bs-card" id="expTxt"><h3>${t('backstage.exportTxt')}</h3><p>UTF-8 plain text</p></div>
        </div>`;
      $('expDocx').onclick = () => saveDocument('docx', true);
      $('expPdf').onclick = async () => {
        $('backstage').classList.add('hidden');
        const r = await window.terdAPI.exportPdf({ title: $('docTitleInput').value, page: state.page });
        if (r && r.ok) showToast(`PDF: ${r.filePath.split(/[\\/]/).pop()}`);
      };
      $('expTerd').onclick = () => saveDocument('terd', true);
      $('expHtml').onclick = () => saveDocument('html', true);
      $('expMd').onclick = () => saveDocument('md', true);
      $('expTxt').onclick = () => saveDocument('txt', true);
    } else if (section === 'account') {
      main.innerHTML = `<h1>${t('backstage.suiteTitle')}</h1>
        <p style="color:#64748b;margin-top:-10px;margin-bottom:20px;">${t('backstage.suiteSubtitle')}</p>
        <div class="bs-grid">
          <div class="bs-card" style="border:2px solid #2B579A;"><h3>Terd (Word)</h3><p>Hybrid Office 2013 + Apple Pages document editor with .docx & .pdf support.</p><span class="bs-badge">${t('backstage.activeApp')}</span></div>
          <div class="bs-card"><h3>TeroPoint (PowerPoint)</h3><p>Slides & Keynote-inspired presentations.</p><span class="bs-badge soon">${t('backstage.comingSoon')}</span></div>
          <div class="bs-card"><h3>Texcel (Excel)</h3><p>Spreadsheets & Numbers-inspired tables and formulas.</p><span class="bs-badge soon">${t('backstage.comingSoon')}</span></div>
        </div>`;
    } else if (section === 'options') {
      main.innerHTML = `<h1>${t('backstage.options')}</h1>
        <div class="bs-card" style="max-width:480px;cursor:default;display:flex;flex-direction:column;gap:14px;">
          <label style="display:flex;justify-content:space-between;align-items:center;"><span>${t('backstage.langLabel')}</span>
            <select id="optLang"><option value="ru">Русский</option><option value="en">English</option></select>
          </label>
          <label style="display:flex;justify-content:space-between;align-items:center;"><span>${t('backstage.themeLabel')}</span>
            <select id="optTheme">
              <optgroup label="${t('themeDrawer.officeGroup')}">
                ${ALL_THEMES().filter((x) => x.group === 'office').map((x) => `<option value="${x.id}">${x.name}</option>`).join('')}
              </optgroup>
              <optgroup label="${t('themeDrawer.teosGroup')}">
                ${ALL_THEMES().filter((x) => x.group === 'teos').map((x) => `<option value="${x.id}">${x.name}</option>`).join('')}
              </optgroup>
            </select>
          </label>
          <label style="display:flex;justify-content:space-between;align-items:center;"><span>${t('backstage.chromeLabel')}</span>
            <select id="optChrome">
              <option value="hybrid">Hybrid (Pill Bar + Ribbon)</option>
              <option value="pages">Apple Pages Only</option>
              <option value="2013">Office 2013 Ribbon Only</option>
            </select>
          </label>
        </div>`;
      $('optLang').value = state.lang;
      $('optTheme').value = state.theme;
      $('optChrome').value = state.chromeMode;
      $('optLang').onchange = (e) => { state.lang = e.target.value; applyI18n(); savePrefs(); };
      $('optTheme').onchange = (e) => { state.theme = e.target.value; applyChromeAndTheme(); savePrefs(); };
      $('optChrome').onchange = (e) => { state.chromeMode = e.target.value; applyChromeAndTheme(); savePrefs(); };
    }
  }

  // Interactive Table Picker (8x8)
  function initTablePicker() {
    const grid = $('tpGrid');
    grid.innerHTML = '';
    for (let r = 1; r <= 8; r++) {
      for (let c = 1; c <= 8; c++) {
        const cell = document.createElement('div');
        cell.className = 'tp-cell';
        cell.dataset.r = r;
        cell.dataset.c = c;
        cell.onmouseenter = () => {
          $('tpLabel').textContent = t('dialogs.tablePicker').replace('{r}', r).replace('{c}', c);
          grid.querySelectorAll('.tp-cell').forEach((el) => {
            el.classList.toggle('hot', Number(el.dataset.r) <= r && Number(el.dataset.c) <= c);
          });
        };
        cell.onclick = () => {
          let html = '<table><tr>';
          for (let j = 1; j <= c; j++) html += `<th>Col ${j}</th>`;
          html += '</tr>';
          for (let i = 2; i <= r; i++) {
            html += '<tr>' + '<td>&nbsp;</td>'.repeat(c) + '</tr>';
          }
          html += '</table><p><br></p>';
          exec('insertHTML', html);
          $('tablePickerPop').classList.add('hidden');
        };
        grid.appendChild(cell);
      }
    }
  }

  function togglePopover(popEl, anchorEl) {
    const wasHidden = popEl.classList.contains('hidden');
    document.querySelectorAll('.popover').forEach((p) => p.classList.add('hidden'));
    if (wasHidden) {
      const rect = anchorEl.getBoundingClientRect();
      popEl.style.left = `${Math.min(window.innerWidth - 200, Math.max(12, rect.left))}px`;
      popEl.style.top = `${rect.bottom + 6}px`;
      popEl.classList.remove('hidden');
    }
  }

  function insertSvgChart(type, title, rawData) {
    const items = rawData.split('\n').map((l) => l.trim()).filter(Boolean).map((line) => {
      const [label, val] = line.split(':');
      return { label: (label || 'Item').trim(), value: Math.max(0, Number(val) || 0) };
    });
    if (!items.length) return;
    const colors = ['#2B579A', '#F97316', '#10B981', '#8B5CF6', '#0EA5E9', '#EC4899'];
    const maxVal = Math.max(...items.map((x) => x.value), 1);
    let inner = '';
    if (type === 'bar') {
      const w = 440, h = 180, bw = Math.floor(360 / items.length) - 10;
      inner = `<svg viewBox="0 0 ${w} ${h + 36}" width="440" height="216" xmlns="http://www.w3.org/2000/svg">`;
      items.forEach((it, i) => {
        const bh = Math.round((it.value / maxVal) * (h - 24));
        const x = 44 + i * (bw + 10);
        const y = h - bh;
        inner += `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="6" fill="${colors[i % colors.length]}"/>`;
        inner += `<text x="${x + bw / 2}" y="${y - 6}" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">${it.value}</text>`;
        inner += `<text x="${x + bw / 2}" y="${h + 18}" text-anchor="middle" font-size="11" fill="#64748b">${it.label.slice(0, 8)}</text>`;
      });
      inner += `<line x1="36" y1="${h}" x2="418" y2="${h}" stroke="#cbd5e1"/></svg>`;
    } else if (type === 'line') {
      const w = 440, h = 180, step = items.length > 1 ? 360 / (items.length - 1) : 0;
      const pts = items.map((it, i) => [44 + i * step, h - Math.round((it.value / maxVal) * (h - 28))]);
      inner = `<svg viewBox="0 0 ${w} ${h + 36}" width="440" height="216" xmlns="http://www.w3.org/2000/svg">`;
      inner += `<polyline fill="none" stroke="#2B579A" stroke-width="3" points="${pts.map((p) => p.join(',')).join(' ')}"/>`;
      pts.forEach(([x, y], i) => {
        inner += `<circle cx="${x}" cy="${y}" r="5" fill="#F97316"/>`;
        inner += `<text x="${x}" y="${y - 10}" text-anchor="middle" font-size="11" fill="#334155">${items[i].value}</text>`;
        inner += `<text x="${x}" y="${h + 18}" text-anchor="middle" font-size="11" fill="#64748b">${items[i].label.slice(0, 8)}</text>`;
      });
      inner += `<line x1="36" y1="${h}" x2="418" y2="${h}" stroke="#cbd5e1"/></svg>`;
    } else {
      const sum = items.reduce((a, b) => a + b.value, 0) || 1;
      let acc = 0;
      const r = 68, cx = 110, cy = 96, circ = 2 * Math.PI * r;
      inner = `<svg viewBox="0 0 420 200" width="420" height="200" xmlns="http://www.w3.org/2000/svg">`;
      items.forEach((it, i) => {
        const len = (it.value / sum) * circ;
        inner += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${colors[i % colors.length]}" stroke-width="28" stroke-dasharray="${len} ${circ}" stroke-dashoffset="${-acc}" transform="rotate(-90 ${cx} ${cy})"/>`;
        acc += len;
        inner += `<rect x="224" y="${36 + i * 24}" width="12" height="12" rx="3" fill="${colors[i % colors.length]}"/>`;
        inner += `<text x="244" y="${46 + i * 24}" font-size="12" fill="#334155">${it.label}: ${it.value}</text>`;
      });
      inner += `</svg>`;
    }
    exec('insertHTML', `<div class="terd-chart-wrap" contenteditable="false"><div style="font-weight:700;color:#1e293b;margin-bottom:6px;">${title}</div>${inner}</div><p><br></p>`);
  }

  function wireEvents() {
    // Top bar & modes
    if ($('btnOpenLauncher')) $('btnOpenLauncher').onclick = () => window.office366API.openLauncher();
    $('btnToggleSidebar').onclick = () => { state.showSidebar = !state.showSidebar; applyChromeAndTheme(); savePrefs(); };
    $('qatSave').onclick = () => saveDocument();
    $('qatUndo').onclick = () => exec('undo');
    $('qatRedo').onclick = () => exec('redo');
    $('docTitleInput').oninput = () => { state.title = $('docTitleInput').value; setDirty(true); };
    $('btnShareExport').onclick = () => { $('backstage').classList.remove('hidden'); renderBackstage('export'); };
    $('btnCycleChrome').onclick = () => {
      state.chromeMode = CHROME_MODES[(CHROME_MODES.indexOf(state.chromeMode) + 1) % CHROME_MODES.length];
      applyChromeAndTheme(); savePrefs(); showToast(`Chrome: ${state.chromeMode.toUpperCase()}`);
    };
    $('btnCycleTheme').onclick = () => {
      renderThemeDrawer();
      $('themeDrawer').classList.toggle('hidden');
    };
    $('startThemeBtn').onclick = () => {
      renderThemeDrawer();
      $('themeDrawer').classList.toggle('hidden');
    };
    $('tdCloseBtn').onclick = () => $('themeDrawer').classList.add('hidden');

    // Inspector mode toggle
    $('btnInspectorFormat').onclick = () => {
      state.showInspector = true; state.inspectorMode = 'format';
      $('btnInspectorFormat').classList.add('active'); $('btnInspectorDoc').classList.remove('active');
      $('inspectorFormat').classList.add('active'); $('inspectorDoc').classList.remove('active');
      applyChromeAndTheme(); savePrefs();
    };
    $('btnInspectorDoc').onclick = () => {
      state.showInspector = true; state.inspectorMode = 'doc';
      $('btnInspectorDoc').classList.add('active'); $('btnInspectorFormat').classList.remove('active');
      $('inspectorDoc').classList.add('active'); $('inspectorFormat').classList.remove('active');
      applyChromeAndTheme(); savePrefs();
    };

    // Apple Pages top pill cluster
    $('pillAddPage').onclick = () => exec('insertHTML', '<div class="terd-page-break" contenteditable="false">— Page Break —</div><p><br></p>');
    $('pillInsertList').onclick = () => exec('insertUnorderedList');
    $('pillMedia').onclick = async () => {
      const res = await window.terdAPI.pickImage();
      if (res && res.ok) exec('insertHTML', `<img src="${res.dataUrl}" alt="${res.name}" /><p><br></p>`);
    };
    $('pillTable').onclick = (e) => togglePopover($('tablePickerPop'), e.currentTarget);
    $('pillChart').onclick = () => $('chartModal').classList.remove('hidden');
    $('pillTextBox').onclick = () => exec('insertHTML', '<div class="terd-textbox"><p>Text box content…</p></div><p><br></p>');
    $('pillShape').onclick = (e) => togglePopover($('shapesPickerPop'), e.currentTarget);
    $('pillLink').onclick = async () => {
      const url = await openPromptModal(t('dialogs.linkPrompt'), 'https://');
      if (url) exec('createLink', url);
    };
    $('pillComment').onclick = addComment;

    // Ribbon tabs & collapse
    document.querySelectorAll('.ribbon-tab').forEach((tab) => {
      tab.onclick = () => {
        document.querySelectorAll('.ribbon-tab').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('.ribbon-panel').forEach((p) => p.classList.remove('active'));
        tab.classList.add('active');
        document.querySelector(`.ribbon-panel[data-panel="${tab.dataset.tab}"]`).classList.add('active');
        $('ribbonWrap').classList.remove('collapsed');
      };
    });
    $('btnCollapseRibbon').onclick = () => $('ribbonWrap').classList.toggle('collapsed');
    $('btnFileTab').onclick = () => { $('backstage').classList.remove('hidden'); renderBackstage('info'); };

    // Generic execCommand buttons
    document.querySelectorAll('[data-cmd]').forEach((btn) => {
      btn.onclick = () => exec(btn.dataset.cmd);
    });

    // Font & paragraph controls (Ribbon + Inspector synced)
    $('rbFontFamily').onchange = (e) => { exec('fontName', e.target.value); $('inspFontFamily').value = e.target.value; };
    $('inspFontFamily').onchange = (e) => { exec('fontName', e.target.value); $('rbFontFamily').value = e.target.value; };
    const applyPtSize = (pt) => {
      exec('fontSize', '4');
      $('editorBody').querySelectorAll('font[size="4"]').forEach((f) => {
        f.removeAttribute('size');
        f.style.fontSize = `${pt}pt`;
      });
      $('rbFontSize').value = String(pt);
      $('inspFontSize').value = String(pt);
    };
    $('rbFontSize').onchange = (e) => applyPtSize(Number(e.target.value));
    $('inspFontSize').onchange = (e) => applyPtSize(Number(e.target.value));
    $('rbGrowFont').onclick = () => applyPtSize(Math.min(72, Number($('inspFontSize').value || 11) + 2));
    $('rbShrinkFont').onclick = () => applyPtSize(Math.max(8, Number($('inspFontSize').value || 11) - 2));
    $('rbChangeCase').onclick = () => {
      const sel = window.getSelection();
      if (!sel || !sel.toString()) return;
      const s = sel.toString();
      exec('insertText', s === s.toUpperCase() ? s.toLowerCase() : s.toUpperCase());
    };
    $('rbForeColor').oninput = (e) => { exec('foreColor', e.target.value); $('inspTextColorSwatch').style.background = e.target.value; };
    $('inspTextColor').oninput = (e) => { exec('foreColor', e.target.value); $('inspTextColorSwatch').style.background = e.target.value; };
    $('rbHighlightColor').oninput = (e) => exec('hiliteColor', e.target.value);
    $('rbToggleMarks').onclick = () => $('editorBody').classList.toggle('show-marks');
    $('rbFormatPainter').onclick = () => {
      const blk = getSelectedBlock();
      if (!blk) return;
      const cs = getComputedStyle(blk);
      state.painterStyle = { fontFamily: cs.fontFamily, fontSize: cs.fontSize, color: cs.color };
      showToast('Format copied — click next paragraph');
    };
    $('inspFontWeight').onchange = (e) => {
      const blk = getSelectedBlock();
      if (blk) { blk.style.fontWeight = e.target.value; setDirty(true); }
    };
    $('inspCharStyle').onchange = (e) => {
      const v = e.target.value;
      if (v === 'emphasis') exec('italic');
      else if (v === 'accent') exec('foreColor', '#2B579A');
      else if (v === 'orange') exec('foreColor', '#F97316');
      else if (v === 'code') exec('fontName', 'Courier New');
    };
    const setLineH = (v) => {
      const blk = getSelectedBlock() || $('editorBody');
      blk.style.lineHeight = v;
      $('rbLineHeight').value = v;
      $('inspLineSpacing').value = v;
      setDirty(true);
    };
    $('rbLineHeight').onchange = (e) => setLineH(e.target.value);
    $('inspLineSpacing').onchange = (e) => setLineH(e.target.value);
    $('inspListStyle').onchange = (e) => {
      if (e.target.value === 'ul') exec('insertUnorderedList');
      else if (e.target.value === 'ol') exec('insertOrderedList');
    };
    $('inspDropCap').onchange = (e) => {
      const blk = getSelectedBlock();
      if (blk) { blk.classList.toggle('terd-drop-cap', e.target.checked); setDirty(true); }
    };
    $('inspParaStyle').onchange = (e) => applyParagraphStyle(e.target.value);
    document.querySelectorAll('.style-card').forEach((card) => {
      card.onclick = () => applyParagraphStyle(card.dataset.style);
    });

    // Inspector Layout tab
    const applyParaBox = () => {
      const blk = getSelectedBlock();
      if (!blk) return;
      const st = $('inspParaBorderStyle').value;
      const bw = $('inspParaBorderWidth').value;
      const bc = $('inspParaBorderColor').value;
      const off = $('inspParaBorderOffset').value;
      blk.style.border = st === 'none' ? 'none' : `${bw}px ${st} ${bc}`;
      blk.style.padding = st === 'none' ? '' : `${off}px`;
      blk.style.borderRadius = $('inspParaBorderRound').checked ? '10px' : '0px';
      blk.style.marginLeft = `${$('inspIndentCm').value}cm`;
      setDirty(true);
    };
    ['inspParaBorderStyle', 'inspParaBorderColor', 'inspParaBorderWidth', 'inspParaBorderOffset', 'inspParaBorderRound', 'inspIndentCm'].forEach((id) => {
      $(id).oninput = applyParaBox;
      $(id).onchange = applyParaBox;
    });
    $('inspParaBorderColor').oninput = (e) => { $('inspParaBorderColorSw').style.background = e.target.value; applyParaBox(); };
    $('inspParaBgColor').oninput = (e) => {
      $('inspParaBgSw').classList.remove('none-slash');
      $('inspParaBgSw').style.background = e.target.value;
      const blk = getSelectedBlock();
      if (blk) { blk.style.backgroundColor = e.target.value; blk.style.padding = blk.style.padding || '6px 10px'; setDirty(true); }
    };

    // Inspector segmented tabs
    document.querySelectorAll('[data-fmt-tab]').forEach((btn) => {
      btn.onclick = () => {
        document.querySelectorAll('[data-fmt-tab]').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('[data-fmt-pane]').forEach((p) => p.classList.remove('active'));
        btn.classList.add('active');
        document.querySelector(`[data-fmt-pane="${btn.dataset.fmtTab}"]`).classList.add('active');
      };
    });
    document.querySelectorAll('[data-doc-tab]').forEach((btn) => {
      btn.onclick = () => {
        document.querySelectorAll('[data-doc-tab]').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('[data-doc-pane]').forEach((p) => p.classList.remove('active'));
        btn.classList.add('active');
        document.querySelector(`[data-doc-pane="${btn.dataset.docTab}"]`).classList.add('active');
      };
    });

    // Document Setup controls
    const setCols = (n) => { state.page.columns = Math.max(1, Math.min(3, Number(n) || 1)); applyPageSetup(); setDirty(true); };
    $('inspColumns').oninput = (e) => setCols(e.target.value);
    $('layColumns').onchange = (e) => setCols(e.target.value);
    const setPaper = (sz) => { state.page.size = sz; applyPageSetup(); setDirty(true); };
    $('inspPaperSize').onchange = (e) => setPaper(e.target.value);
    $('layPaperSize').onchange = (e) => setPaper(e.target.value);
    document.querySelectorAll('.orient-card').forEach((card) => {
      card.onclick = () => { state.page.orientation = card.dataset.orient; applyPageSetup(); setDirty(true); };
    });
    $('layOrientToggle').onclick = () => {
      state.page.orientation = state.page.orientation === 'portrait' ? 'landscape' : 'portrait';
      applyPageSetup(); setDirty(true);
    };
    ['Top', 'Bottom', 'Left', 'Right'].forEach((side) => {
      $(`m${side}`).oninput = (e) => {
        state.page.margins[side.toLowerCase()] = Math.max(0.5, Number(e.target.value) || 2);
        applyPageSetup(); setDirty(true);
      };
    });
    $('layMarginsPreset').onchange = (e) => {
      const [top, bottom, left, right] = e.target.value.split(',').map(Number);
      state.page.margins = { top, bottom, left, right };
      applyPageSetup(); setDirty(true);
    };
    $('docShowHeader').onchange = (e) => { state.page.showHeader = e.target.checked; applyPageSetup(); setDirty(true); };
    $('docShowFooter').onchange = (e) => { state.page.showFooter = e.target.checked; applyPageSetup(); setDirty(true); };
    $('insHeaderToggle').onclick = () => { state.page.showHeader = !state.page.showHeader; applyPageSetup(); $('pageHeader').focus(); };
    $('insFooterToggle').onclick = () => { state.page.showFooter = !state.page.showFooter; applyPageSetup(); $('pageFooter').focus(); };
    $('secBgColor').oninput = (e) => { state.page.background = e.target.value; applyPageSetup(); setDirty(true); };
    $('desPageColor').oninput = (e) => { state.page.background = e.target.value; applyPageSetup(); setDirty(true); };
    $('secNumFormat').onchange = (e) => { state.page.numFormat = e.target.value; setDirty(true); };
    $('btnNewSection').onclick = () => exec('insertHTML', '<div class="terd-page-break" contenteditable="false">— New Section —</div><p><br></p>');
    $('btnAddBookmark').onclick = async () => {
      const name = await openPromptModal(t('dialogs.bookmarkPrompt'), `Bookmark ${state.bookmarks.length + 1}`);
      if (!name) return;
      const id = `terd-bm-${Date.now()}`;
      const blk = getSelectedBlock();
      if (blk) blk.id = id;
      state.bookmarks.push({ id, name });
      renderBookmarks(); setDirty(true);
    };

    // Insert tab actions
    $('insCoverPage').onclick = () => exec('insertHTML', `<div style="background:linear-gradient(135deg,#2B579A,#17335e);color:#fff;padding:60px 36px;border-radius:10px;margin-bottom:28px;text-align:center;"><h1 style="color:#fff;font-size:34pt;margin:0;">${state.title}</h1><p style="color:#fdba74;margin-top:12px;">Tecrosoft Office 366 · Terd</p></div><p><br></p>`);
    $('insPageBreak').onclick = () => exec('insertHTML', '<div class="terd-page-break" contenteditable="false">— Page Break —</div><p><br></p>');
    $('insTableBtn').onclick = (e) => togglePopover($('tablePickerPop'), e.currentTarget);
    $('insPicture').onclick = () => $('pillMedia').click();
    $('insShapesBtn').onclick = (e) => togglePopover($('shapesPickerPop'), e.currentTarget);
    $('insChart').onclick = () => $('chartModal').classList.remove('hidden');
    $('insLink').onclick = () => $('pillLink').click();
    $('insBookmark').onclick = () => $('btnAddBookmark').click();
    $('insComment').onclick = addComment;
    $('insTextBox').onclick = () => $('pillTextBox').click();
    $('insDate').onclick = () => exec('insertText', new Date().toLocaleDateString(state.lang === 'ru' ? 'ru-RU' : 'en-US'));
    $('insSymbol').onclick = () => exec('insertText', ' © ');

    document.querySelectorAll('.shape-opt').forEach((btn) => {
      btn.onclick = () => {
        const s = btn.dataset.shape;
        if (s === 'rect') exec('insertHTML', '<div class="terd-shape" style="background:#eff6ff;border:2px solid #2B579A;">Rectangle text</div><p><br></p>');
        else if (s === 'rounded') exec('insertHTML', '<div class="terd-shape" style="background:#fff7ed;border:2px solid #F97316;border-radius:14px;">Rounded card</div><p><br></p>');
        else if (s === 'callout') exec('insertHTML', '<div class="terd-shape" style="background:#f8fafc;border-left:5px solid #2B579A;border-radius:6px;">💡 Key insight…</div><p><br></p>');
        else if (s === 'badge') exec('insertHTML', '<span style="background:#F97316;color:#fff;padding:3px 12px;border-radius:999px;font-weight:700;font-size:10pt;">HIGHLIGHT</span>&nbsp;');
        else exec('insertHTML', '<hr style="border:none;border-top:2px solid #cbd5e1;margin:18px 0;"><p><br></p>');
        $('shapesPickerPop').classList.add('hidden');
      };
    });

    // Design tab
    document.querySelectorAll('[data-doc-theme]').forEach((chip) => {
      chip.onclick = () => {
        document.querySelectorAll('[data-doc-theme]').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        const dt = DOC_THEMES[chip.dataset.docTheme];
        if (!dt) return;
        $('editorBody').style.fontFamily = dt.font;
        $('editorBody').querySelectorAll('h1,h2,h3').forEach((h) => { h.style.color = dt.hColor; });
        state.page.background = dt.bg;
        applyPageSetup(); setDirty(true);
      };
    });
    $('desWatermark').onclick = async () => {
      const wm = await openPromptModal(t('dialogs.watermarkPrompt'), state.page.watermark || 'DRAFT');
      if (wm !== null) { state.page.watermark = wm; applyPageSetup(); setDirty(true); }
    };
    $('desPageBorder').onclick = () => {
      const modes = ['none', 'thin', 'double', 'accent'];
      state.page.border = modes[(modes.indexOf(state.page.border) + 1) % modes.length];
      applyPageSetup(); setDirty(true);
      showToast(`Border: ${state.page.border}`);
    };

    // References & Review
    $('refInsertToc').onclick = () => {
      const heads = Array.from($('editorBody').querySelectorAll('h1, h2, h3'));
      const items = heads.map((h) => `<li>${h.innerText.trim()}</li>`).join('') || '<li>No headings found</li>';
      const html = `<div class="terd-toc-box" contenteditable="false"><strong style="color:#2B579A;">Table of Contents</strong><ul style="margin:8px 0 0;">${items}</ul></div><p><br></p>`;
      $('editorBody').insertAdjacentHTML('afterbegin', html);
      setDirty(true);
    };
    $('refFootnote').onclick = () => exec('insertHTML', '<sup>[1]</sup>');
    $('refCitation').onclick = () => exec('insertText', ' (Tecrosoft Office 366, 2026)');
    $('revWordCount').onclick = () => {
      const txt = ($('editorBody').innerText || '').trim();
      const w = txt ? txt.split(/\s+/).filter(Boolean).length : 0;
      showToast(`${t('dialogs.wordCount')}: ${w} words · ${txt.length} chars`);
    };
    $('revReadAloud').onclick = () => {
      if (!window.speechSynthesis) return;
      if (window.speechSynthesis.speaking) { window.speechSynthesis.cancel(); showToast('Stopped'); return; }
      const u = new SpeechSynthesisUtterance(window.getSelection()?.toString() || $('editorBody').innerText);
      u.lang = state.lang === 'ru' ? 'ru-RU' : 'en-US';
      window.speechSynthesis.speak(u);
      showToast('Reading aloud…');
    };
    $('revAddComment').onclick = addComment;
    $('revShowComments').onclick = () => {
      state.showSidebar = true; applyChromeAndTheme();
      document.querySelectorAll('.sb-tab').forEach((b) => b.classList.toggle('active', b.dataset.sb === 'comments'));
      $('sidebarHeadings').classList.add('hidden');
      $('sidebarPages').classList.add('hidden');
      $('sidebarComments').classList.remove('hidden');
      renderComments();
    };

    // View controls
    document.querySelectorAll('[data-view-mode]').forEach((b) => {
      b.onclick = () => { state.viewMode = b.dataset.viewMode; applyChromeAndTheme(); };
    });
    $('chkRuler').onchange = (e) => { state.showRuler = e.target.checked; applyChromeAndTheme(); savePrefs(); };
    $('chkSidebar').onchange = (e) => { state.showSidebar = e.target.checked; applyChromeAndTheme(); savePrefs(); };
    $('chkInspector').onchange = (e) => { state.showInspector = e.target.checked; applyChromeAndTheme(); savePrefs(); };

    // Sidebar tabs
    document.querySelectorAll('.sb-tab').forEach((tab) => {
      tab.onclick = () => {
        document.querySelectorAll('.sb-tab').forEach((b) => b.classList.remove('active'));
        tab.classList.add('active');
        $('sidebarHeadings').classList.toggle('hidden', tab.dataset.sb !== 'headings');
        $('sidebarPages').classList.toggle('hidden', tab.dataset.sb !== 'pages');
        $('sidebarComments').classList.toggle('hidden', tab.dataset.sb !== 'comments');
      };
    });

    // Zoom & language
    $('zoomSelect').onchange = (e) => setZoom(e.target.value);
    $('zoomSlider').oninput = (e) => setZoom(e.target.value);
    $('zoomMinus').onclick = () => setZoom(state.zoom - 10);
    $('zoomPlus').onclick = () => setZoom(state.zoom + 10);
    $('stLangToggle').onclick = () => { state.lang = state.lang === 'ru' ? 'en' : 'ru'; applyI18n(); savePrefs(); };

    // Find & Replace modal
    const openFind = () => { $('findModal').classList.remove('hidden'); $('findInput').focus(); };
    $('rbFind').onclick = openFind;
    $('rbReplace').onclick = openFind;
    $('findNextBtn').onclick = () => { const q = $('findInput').value; if (q) window.find(q); };
    $('replaceOneBtn').onclick = () => {
      const q = $('findInput').value, rep = $('replaceInput').value;
      if (q && window.getSelection()?.toString() === q) exec('insertText', rep);
      else if (q) window.find(q);
    };
    $('replaceAllBtn').onclick = () => {
      const q = $('findInput').value, rep = $('replaceInput').value;
      if (!q) return;
      $('editorBody').innerHTML = $('editorBody').innerHTML.split(q).join(rep);
      setDirty(true); updateStats();
    };

    // Chart modal
    $('chartInsertBtn').onclick = () => {
      insertSvgChart($('chartTypeInput').value, $('chartTitleInput').value, $('chartDataInput').value);
      $('chartModal').classList.add('hidden');
    };
    document.querySelectorAll('[data-close-modal]').forEach((b) => {
      b.onclick = () => $(b.dataset.closeModal).classList.add('hidden');
    });

    // Editor listeners
    $('editorBody').addEventListener('input', () => { setDirty(true); updateStats(); });
    $('editorBody').addEventListener('mouseup', () => {
      if (state.painterStyle) {
        const blk = getSelectedBlock();
        if (blk) {
          blk.style.fontFamily = state.painterStyle.fontFamily;
          blk.style.fontSize = state.painterStyle.fontSize;
          blk.style.color = state.painterStyle.color;
          state.painterStyle = null;
          setDirty(true);
          showToast('Format applied');
        }
      }
      syncToolbarStates();
    });
    $('editorBody').addEventListener('keyup', syncToolbarStates);

    // Start Screen
    $('startSearch').oninput = renderStartTemplates;
    $('startLangSelect').onchange = (e) => { state.lang = e.target.value; applyI18n(); savePrefs(); };
    $('startOpenBtn').onclick = openDocumentDialog;
    $('startBlankQuick').onclick = () => applyTemplate('blank');
    $('startCreateBtn').onclick = () => applyTemplate(state.selectedTemplateId);
    $('startCancelBtn').onclick = () => $('startScreen').classList.add('hidden');

    // Backstage
    $('bsBackBtn').onclick = () => $('backstage').classList.add('hidden');
    document.querySelectorAll('.bs-item[data-bs]').forEach((b) => {
      b.onclick = () => renderBackstage(b.dataset.bs);
    });
    $('bsSaveAction').onclick = () => { $('backstage').classList.add('hidden'); saveDocument(); };
    $('bsSaveAsAction').onclick = () => { $('backstage').classList.add('hidden'); saveDocument(null, true); };
    $('bsPrintAction').onclick = () => { $('backstage').classList.add('hidden'); window.terdAPI.print(); };

    // Dismiss popovers on outside click
    document.addEventListener('mousedown', (e) => {
      if (!e.target.closest('.popover') && !e.target.closest('#pillTable') && !e.target.closest('#insTableBtn') && !e.target.closest('#pillShape') && !e.target.closest('#insShapesBtn')) {
        document.querySelectorAll('.popover').forEach((p) => p.classList.add('hidden'));
      }
      if (!e.target.closest('#themeDrawer') && !e.target.closest('#btnCycleTheme') && !e.target.closest('#startThemeBtn')) {
        $('themeDrawer').classList.add('hidden');
      }
    });

    // Native menu actions
    window.terdAPI.onMenuAction((action) => {
      if (action === 'new') { $('startScreen').classList.remove('hidden'); renderStartTemplates(); }
      else if (action === 'open') openDocumentDialog();
      else if (action === 'save') saveDocument();
      else if (action === 'save-as') saveDocument(null, true);
      else if (action === 'export-docx') saveDocument('docx', true);
      else if (action === 'export-pdf') window.terdAPI.exportPdf({ title: $('docTitleInput').value, page: state.page });
      else if (action === 'print') window.terdAPI.print();
      else if (action === 'find') openFind();
      else if (action === 'open-options') { $('backstage').classList.remove('hidden'); renderBackstage('options'); }
      else if (action === 'toggle-sidebar') $('btnToggleSidebar').click();
      else if (action === 'toggle-inspector') { state.showInspector = !state.showInspector; applyChromeAndTheme(); savePrefs(); }
      else if (action === 'toggle-ruler') { state.showRuler = !state.showRuler; applyChromeAndTheme(); savePrefs(); }
    });
  }

  async function init() {
    if (window.terdAPI.platform === 'darwin') document.body.classList.add('platform-darwin');
    const saved = await window.terdAPI.getState();
    if (saved) {
      state.recents = saved.recents || [];
      if (saved.prefs) {
        Object.assign(state, saved.prefs);
      }
    }
    initTablePicker();
    wireEvents();
    applyChromeAndTheme();
    applyPageSetup();
    applyI18n();
    renderComments();
    renderBookmarks();
    setZoom(100);
    setDirty(false);
    // Subscribe to live cross-window theme/language sync & launcher handoff
    if (window.office366API && window.office366API.onPrefsChanged) {
      window.office366API.onPrefsChanged((prefs) => {
        if (prefs.theme) state.theme = prefs.theme;
        if (prefs.lang) state.lang = prefs.lang;
        applyChromeAndTheme();
        applyI18n();
      });
    }
    if (window.office366API && window.office366API.onHandoff) {
      window.office366API.onHandoff((h) => {
        if (h?.filePath) openRecent(h.filePath);
        else if (h?.templateId) applyTemplate(h.templateId);
      });
    }
    // Start with blank doc ready behind the Start Screen
    $('editorBody').innerHTML = '<p><br></p>';
    const initPayload = window.office366API ? await window.office366API.getInitPayload() : {};
    if (initPayload && initPayload.filePath) {
      await openRecent(initPayload.filePath);
    } else if (initPayload && initPayload.templateId) {
      applyTemplate(initPayload.templateId);
    }
  }

  init();
})();
