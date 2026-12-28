(() => {
  const $ = (id) => document.getElementById(id);
  const state = {
    theme: 'hybrid-light',
    lang: 'ru',
    filePath: null,
    dirty: false,
    title: 'Презентация',
    aspect: '16:9',
    slides: [],
    activeSlide: 0,
    selectedElId: null,
    undoStack: [],
    redoStack: [],
    playerIndex: 0,
    wasFullscreenBeforePlayer: false,
    fsEnteredDuringPlayer: false
  };

  const logicalW = () => state.aspect === '4:3' ? 960 : 1280;
  const logicalH = () => 720;
  function uid() { return 'el-' + Math.random().toString(36).slice(2, 9); }
  function curSlide() { return state.slides[state.activeSlide] || state.slides[0]; }
  function curEl() {
    const sl = curSlide();
    return sl ? sl.elements.find((e) => e.id === state.selectedElId) || null : null;
  }

  function snapshot() {
    state.undoStack.push(JSON.stringify({ slides: state.slides, activeSlide: state.activeSlide }));
    if (state.undoStack.length > 30) state.undoStack.shift();
    state.redoStack = [];
    setDirty(true);
  }

  function setDirty(v) {
    state.dirty = v;
    $('dirtyDot').classList.toggle('show', v);
  }

  function fitStage() {
    const wrap = $('stageWrap');
    const scaler = $('stageScaler');
    const canvas = $('slideStage');
    if (!wrap || !scaler || !canvas) return;
    const lw = logicalW(), lh = logicalH();
    canvas.classList.toggle('aspect-43', state.aspect === '4:3');
    const availW = Math.max(200, wrap.clientWidth - 44);
    const availH = Math.max(160, wrap.clientHeight - 44);
    const scale = Math.min(availW / lw, availH / lh);
    scaler.style.width = `${Math.round(lw * scale)}px`;
    scaler.style.height = `${Math.round(lh * scale)}px`;
    canvas.style.transform = `scale(${scale})`;
    $('tpStatusRight').textContent = `${lw}×${lh} · ${Math.round(scale * 100)}% · TeroPoint`;
  }

  function fitPlayer() {
    const overlay = $('slideshowPlayer');
    const fit = $('playerFit');
    const canvas = $('playerStage');
    if (!overlay || overlay.classList.contains('hidden')) return;
    const lw = logicalW(), lh = logicalH();
    canvas.classList.toggle('aspect-43', state.aspect === '4:3');
    const scale = Math.min(window.innerWidth / lw, window.innerHeight / lh);
    fit.style.width = `${Math.round(lw * scale)}px`;
    fit.style.height = `${Math.round(lh * scale)}px`;
    canvas.style.transform = `scale(${scale})`;
  }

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

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function renderElementHtml(el, interactive = false) {
    const typeClass = el.type === 'image' ? 'type-image' : (el.type === 'shape' ? 'type-shape' : 'type-text');
    const style = [
      `left:${el.x}%`, `top:${el.y}%`, `width:${el.w}%`, `height:${el.h}%`,
      `background:${el.fill || 'transparent'}`,
      `color:${el.color || '#111827'}`,
      `border-radius:${el.shape === 'ellipse' ? '50%' : (el.radius || 0) + 'px'}`,
      `font-family:${el.fontFamily || '-apple-system, Helvetica Neue, sans-serif'}`,
      `font-size:${el.fontSize || 24}px`,
      `font-weight:${el.bold ? 700 : 400}`,
      `text-align:${el.align || 'left'}`
    ].join(';');
    const content = el.type === 'image' && el.src
      ? `<img src="${el.src}" alt="">`
      : `<div class="tp-el-inner">${esc(el.text || '')}</div>`;
    return `<div class="tp-el ${typeClass} ${interactive && el.id === state.selectedElId ? 'selected' : ''}" data-el-id="${el.id}" style="${style}">${content}${interactive ? '<div class="tp-resize" data-resize="1"></div>' : ''}</div>`;
  }

  function renderThumbs() {
    const wrap = $('slideThumbs');
    wrap.innerHTML = '';
    const lw = logicalW();
    const scale = 152 / lw;
    state.slides.forEach((sl, idx) => {
      const row = document.createElement('div');
      row.className = `tp-thumb-wrap ${idx === state.activeSlide ? 'active' : ''}`;
      const innerHtml = sl.elements.map((el) => renderElementHtml(el, false)).join('');
      row.innerHTML = `<span class="tp-thumb-num">${idx + 1}</span><div class="tp-thumb" style="background:${sl.bg || '#0f172a'};"><div class="tp-thumb-inner" style="width:${lw}px;height:720px;transform:scale(${scale});background:${sl.bg || '#0f172a'};">${innerHtml}</div></div>`;
      row.onclick = () => { state.activeSlide = idx; state.selectedElId = null; renderAll(); };
      wrap.appendChild(row);
    });
  }

  function renderStage() {
    const sl = curSlide();
    if (!sl) return;
    const stage = $('slideStage');
    stage.style.background = sl.bg || '#0f172a';
    stage.innerHTML = sl.elements.map((el) => renderElementHtml(el, true)).join('');

    stage.querySelectorAll('.tp-el').forEach((dom) => {
      const id = dom.dataset.elId;
      dom.ondblclick = (e) => {
        e.stopPropagation();
        const inner = dom.querySelector('.tp-el-inner');
        const el = sl.elements.find((x) => x.id === id);
        if (!inner || !el || el.type === 'image') return;
        inner.setAttribute('contenteditable', 'true');
        inner.focus();
        inner.oninput = () => {
          el.text = inner.innerText;
          $('elText').value = el.text;
          setDirty(true);
        };
        inner.onblur = () => {
          inner.removeAttribute('contenteditable');
          renderThumbs();
        };
      };

      dom.onmousedown = (e) => {
        if (e.target.getAttribute('contenteditable') === 'true') return;
        e.stopPropagation();
        state.selectedElId = id;
        const el = curEl();
        if (!el) return;
        const isResize = Boolean(e.target.dataset.resize);
        const rect = stage.getBoundingClientRect();
        const startX = e.clientX, startY = e.clientY;
        const orig = { x: el.x, y: el.y, w: el.w, h: el.h };
        let moved = false;

        const onMove = (ev) => {
          const dx = ((ev.clientX - startX) / rect.width) * 100;
          const dy = ((ev.clientY - startY) / rect.height) * 100;
          if (Math.abs(dx) > 0.25 || Math.abs(dy) > 0.25) moved = true;
          if (isResize) {
            el.w = Math.max(4, Math.min(100 - el.x, Number((orig.w + dx).toFixed(1))));
            el.h = Math.max(2, Math.min(100 - el.y, Number((orig.h + dy).toFixed(1))));
          } else {
            el.x = Math.max(0, Math.min(100 - el.w, Number((orig.x + dx).toFixed(1))));
            el.y = Math.max(0, Math.min(100 - el.h, Number((orig.y + dy).toFixed(1))));
          }
          dom.style.left = `${el.x}%`;
          dom.style.top = `${el.y}%`;
          dom.style.width = `${el.w}%`;
          dom.style.height = `${el.h}%`;
        };
        const onUp = () => {
          window.removeEventListener('mousemove', onMove);
          window.removeEventListener('mouseup', onUp);
          if (moved) { snapshot(); renderThumbs(); }
        };
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
        syncInspector();
        stage.querySelectorAll('.tp-el').forEach((n) => n.classList.toggle('selected', n.dataset.elId === id));
      };
    });
    stage.onmousedown = () => { state.selectedElId = null; renderAll(); };
    fitStage();
  }

  function syncInspector() {
    const sl = curSlide();
    const el = curEl();
    $('speakerNotes').value = sl?.notes || '';
    $('slideTransition').value = sl?.transition || 'fade';
    $('slideBgPicker').value = /^#[0-9a-fA-F]{6}$/.test(sl?.bg || '') ? sl.bg : '#0f172a';
    $('deckAspect').value = state.aspect;
    $('deckStats').textContent = `Слайдов: ${state.slides.length} · Элементов: ${sl?.elements.length || 0}`;
    $('tpStatusText').textContent = `СЛАЙД ${state.activeSlide + 1} ИЗ ${state.slides.length}`;
    if (el) {
      $('elText').value = el.text || '';
      $('elSize').value = el.fontSize || 24;
      $('rbSize').value = el.fontSize || 24;
      $('elRadius').value = el.radius || 0;
      const clr = /^#[0-9a-fA-F]{6}$/.test(el.color || '') ? el.color : '#ffffff';
      $('elColor').value = clr;
      $('rbTextColor').value = clr;
      const isTrans = !el.fill || el.fill === 'transparent';
      $('elFillTrans').checked = isTrans;
      $('elFill').value = !isTrans && /^#[0-9a-fA-F]{6}$/.test(el.fill) ? el.fill : '#e2e8f0';
      $('elBold').checked = Boolean(el.bold);
      $('elAlign').value = el.align || 'left';
      if (el.fontFamily) $('rbFont').value = el.fontFamily;
    }
  }

  function renderAll() {
    renderThumbs();
    renderStage();
    syncInspector();
  }

  function applyTemplate(id) {
    const tpl = window.TEROPOINT_TEMPLATES.find((x) => x.id === id) || window.TEROPOINT_TEMPLATES[0];
    state.title = tpl.title.ru;
    state.aspect = tpl.aspect || '16:9';
    state.slides = JSON.parse(JSON.stringify(tpl.slides));
    state.activeSlide = 0;
    // Select first actual text element (never empty decorative pill!)
    const firstText = state.slides[0]?.elements.find((e) => e.type === 'text');
    state.selectedElId = firstText ? firstText.id : null;
    state.filePath = null;
    $('deckTitle').value = state.title;
    $('startOverlay').classList.add('hidden');
    setDirty(false);
    renderAll();
  }

  function addSlide() {
    snapshot();
    const bg = curSlide()?.bg || '#0f172a';
    const isLight = bg.toLowerCase() === '#ffffff' || bg.toLowerCase() === '#f8fafc';
    state.slides.splice(state.activeSlide + 1, 0, {
      bg,
      transition: 'fade',
      notes: '',
      elements: [
        { id: uid(), type: 'text', x: 8, y: 12, w: 84, h: 14, fill: 'transparent', color: isLight ? '#111827' : '#ffffff', text: 'Новый слайд', fontSize: 52, bold: true, align: 'left' },
        { id: uid(), type: 'text', x: 8, y: 30, w: 84, h: 42, fill: 'transparent', color: isLight ? '#475569' : '#cbd5e1', text: 'Дважды кликните для редактирования текста…', fontSize: 28, align: 'left' }
      ]
    });
    state.activeSlide++;
    state.selectedElId = state.slides[state.activeSlide].elements[0].id;
    renderAll();
  }

  function addElement(el) {
    snapshot();
    const sl = curSlide();
    const item = { id: uid(), ...el };
    sl.elements.push(item);
    state.selectedElId = item.id;
    renderAll();
  }

  async function saveDeck(forceExt = null, saveAs = false) {
    const res = await window.office366API.saveFile({
      appId: 'teropoint',
      filePath: state.filePath,
      forceExt,
      saveAs,
      docState: { title: $('deckTitle').value.trim() || 'Presentation', aspect: state.aspect, slides: state.slides }
    });
    if (res && res.ok && !forceExt) { state.filePath = res.filePath; setDirty(false); }
  }

  async function openDeck(filePath = null) {
    const res = filePath
      ? await window.office366API.openPath(filePath)
      : await window.office366API.openDialog({ appId: 'teropoint' });
    if (res && res.ok && res.doc?.slides) {
      state.filePath = res.filePath;
      state.title = res.doc.title || 'Presentation';
      state.aspect = res.doc.aspect || '16:9';
      state.slides = res.doc.slides;
      state.activeSlide = 0;
      const firstText = state.slides[0]?.elements?.find((e) => e.type === 'text');
      state.selectedElId = firstText ? firstText.id : null;
      $('deckTitle').value = state.title;
      $('startOverlay').classList.add('hidden');
      $('backstage').classList.add('hidden');
      setDirty(false);
      renderAll();
    }
  }

  function renderPlayerSlide() {
    const sl = state.slides[state.playerIndex];
    if (!sl) return;
    const fit = $('playerFit');
    const ps = $('playerStage');
    fit.className = 'tp-player-fit';
    void fit.offsetWidth;
    if (sl.transition && sl.transition !== 'none') fit.classList.add(`anim-${sl.transition}`);
    ps.style.background = sl.bg || '#000';
    ps.innerHTML = sl.elements.map((el) => renderElementHtml(el, false)).join('');
    $('plCount').textContent = `${state.playerIndex + 1} / ${state.slides.length}`;
    fitPlayer();
  }

  async function startPlayer(idx = 0) {
    state.playerIndex = Math.max(0, Math.min(state.slides.length - 1, idx));
    $('slideshowPlayer').classList.remove('hidden');
    state.fsEnteredDuringPlayer = false;
    renderPlayerSlide();
    if (window.office366API?.setFullscreen) {
      try {
        const res = await window.office366API.setFullscreen(true);
        state.wasFullscreenBeforePlayer = Boolean(res?.prevFullScreen);
      } catch {}
    }
    setTimeout(fitPlayer, 120);
    setTimeout(fitPlayer, 450);
  }

  async function stopPlayer(exitFs = true) {
    if ($('slideshowPlayer').classList.contains('hidden')) return;
    $('slideshowPlayer').classList.add('hidden');
    const shouldExit = exitFs && !state.wasFullscreenBeforePlayer;
    state.wasFullscreenBeforePlayer = false;
    state.fsEnteredDuringPlayer = false;
    if (shouldExit && window.office366API?.setFullscreen) {
      try {
        await window.office366API.setFullscreen(false);
      } catch {}
    }
    setTimeout(fitStage, 120);
    setTimeout(fitStage, 450);
  }

  function renderStartTemplates() {
    const grid = $('tplGrid');
    grid.innerHTML = '';
    window.TEROPOINT_TEMPLATES.forEach((tpl) => {
      const card = document.createElement('div');
      card.className = 'tp-tpl-card';
      card.innerHTML = `<div class="tp-tpl-prev" style="background:${tpl.previewBg};color:${tpl.previewAccent};">${tpl.title.en.split(' ')[0]}</div><b>${tpl.title[state.lang] || tpl.title.en}</b>`;
      card.onclick = () => applyTemplate(tpl.id);
      grid.appendChild(card);
    });
  }

  function wire() {
    $('btnLauncher').onclick = () => window.office366API.openLauncher();
    $('bsLauncher').onclick = () => window.office366API.openLauncher();
    $('btnSave').onclick = () => saveDeck();
    $('btnUndo').onclick = () => {
      if (!state.undoStack.length) return;
      state.redoStack.push(JSON.stringify({ slides: state.slides, activeSlide: state.activeSlide }));
      const prev = JSON.parse(state.undoStack.pop());
      state.slides = prev.slides; state.activeSlide = prev.activeSlide; renderAll();
    };
    $('btnRedo').onclick = () => {
      if (!state.redoStack.length) return;
      state.undoStack.push(JSON.stringify({ slides: state.slides, activeSlide: state.activeSlide }));
      const nxt = JSON.parse(state.redoStack.pop());
      state.slides = nxt.slides; state.activeSlide = nxt.activeSlide; renderAll();
    };
    $('deckTitle').oninput = () => { state.title = $('deckTitle').value; setDirty(true); };

    $('btnPlayShow').onclick = () => startPlayer(0);
    $('rbPlayFromStart').onclick = () => startPlayer(0);
    $('rbPlayCurrent').onclick = () => startPlayer(state.activeSlide);
    $('btnPreviewShow').onclick = () => startPlayer(state.activeSlide);
    $('plPrev').onclick = () => { state.playerIndex = Math.max(0, state.playerIndex - 1); renderPlayerSlide(); };
    $('plNext').onclick = () => { state.playerIndex = Math.min(state.slides.length - 1, state.playerIndex + 1); renderPlayerSlide(); };
    $('plExit').onclick = () => stopPlayer(true);

    window.addEventListener('resize', () => { fitStage(); fitPlayer(); });
    new ResizeObserver(fitStage).observe($('stageWrap'));
    window.addEventListener('keydown', (e) => {
      if (!$('slideshowPlayer').classList.contains('hidden')) {
        if (e.key === 'Escape') { e.preventDefault(); stopPlayer(true); }
        if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); state.playerIndex = Math.min(state.slides.length - 1, state.playerIndex + 1); renderPlayerSlide(); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); state.playerIndex = Math.max(0, state.playerIndex - 1); renderPlayerSlide(); }
      } else if (e.key === 'F5') { e.preventDefault(); startPlayer(0); }
    });

    const addTextFn = () => addElement({ type: 'text', x: 18, y: 36, w: 64, h: 16, fill: 'transparent', color: '#ffffff', text: 'Новый текст', fontSize: 38, align: 'center' });
    const addRectFn = () => addElement({ type: 'shape', shape: 'rect', x: 32, y: 28, w: 30, h: 28, fill: '#D24726', color: '#ffffff', text: 'Блок', fontSize: 28, radius: 0, align: 'center' });
    const addRoundFn = () => addElement({ type: 'shape', shape: 'rounded', x: 32, y: 28, w: 30, h: 28, fill: '#2B579A', color: '#ffffff', text: 'Карточка', fontSize: 28, radius: 20, align: 'center' });
    const addCircleFn = () => addElement({ type: 'shape', shape: 'ellipse', x: 39, y: 28, w: 22, h: 39, fill: '#f97316', color: '#ffffff', text: '366', fontSize: 38, bold: true, align: 'center' });
    const addImgFn = async () => {
      const r = await window.office366API.pickImage();
      if (r && r.ok) addElement({ type: 'image', x: 25, y: 18, w: 46, h: 56, src: r.dataUrl, fill: 'transparent', radius: 14 });
    };

    $('pillAddSlide').onclick = addSlide; $('rbAddSlide').onclick = addSlide; $('railAddBtn').onclick = addSlide;
    $('rbDupSlide').onclick = () => {
      snapshot();
      const copy = JSON.parse(JSON.stringify(curSlide()));
      copy.elements.forEach((e) => { e.id = uid(); });
      state.slides.splice(state.activeSlide + 1, 0, copy);
      state.activeSlide++; renderAll();
    };
    $('rbDelSlide').onclick = () => {
      if (state.slides.length <= 1) return;
      snapshot();
      state.slides.splice(state.activeSlide, 1);
      state.activeSlide = Math.max(0, state.activeSlide - 1);
      renderAll();
    };
    $('pillAddText').onclick = addTextFn; $('insText').onclick = addTextFn;
    $('pillAddRect').onclick = addRectFn; $('insRect').onclick = addRectFn;
    $('insRound').onclick = addRoundFn;
    $('pillAddCircle').onclick = addCircleFn; $('insCircle').onclick = addCircleFn;
    $('pillAddImage').onclick = addImgFn; $('insImg').onclick = addImgFn;

    $('rbFont').onchange = (e) => { const el = curEl(); if (el) { el.fontFamily = e.target.value; setDirty(true); renderStage(); } };
    $('rbSize').oninput = (e) => { const el = curEl(); if (el) { el.fontSize = Number(e.target.value) || 24; $('elSize').value = el.fontSize; setDirty(true); renderStage(); } };
    $('rbTextColor').oninput = (e) => { const el = curEl(); if (el) { el.color = e.target.value; $('elColor').value = el.color; setDirty(true); renderStage(); } };
    $('rbBold').onclick = () => { const el = curEl(); if (el) { snapshot(); el.bold = !el.bold; renderAll(); } };
    $('rbAlignL').onclick = () => { const el = curEl(); if (el) { snapshot(); el.align = 'left'; renderAll(); } };
    $('rbAlignC').onclick = () => { const el = curEl(); if (el) { snapshot(); el.align = 'center'; renderAll(); } };
    $('rbAlignR').onclick = () => { const el = curEl(); if (el) { snapshot(); el.align = 'right'; renderAll(); } };
    $('rbBringFront').onclick = () => {
      const sl = curSlide(), i = sl.elements.findIndex((e) => e.id === state.selectedElId);
      if (i >= 0 && i < sl.elements.length - 1) { snapshot(); const [x] = sl.elements.splice(i, 1); sl.elements.push(x); renderAll(); }
    };
    $('rbSendBack').onclick = () => {
      const sl = curSlide(), i = sl.elements.findIndex((e) => e.id === state.selectedElId);
      if (i > 0) { snapshot(); const [x] = sl.elements.splice(i, 1); sl.elements.unshift(x); renderAll(); }
    };
    const delEl = () => {
      const sl = curSlide();
      if (!sl || !state.selectedElId) return;
      snapshot();
      sl.elements = sl.elements.filter((e) => e.id !== state.selectedElId);
      state.selectedElId = null; renderAll();
    };
    $('rbDelEl').onclick = delEl; $('btnDeleteSelected').onclick = delEl;

    $('elText').oninput = (e) => { const el = curEl(); if (el) { el.text = e.target.value; setDirty(true); renderStage(); renderThumbs(); } };
    $('elSize').oninput = (e) => { const el = curEl(); if (el) { el.fontSize = Number(e.target.value) || 24; $('rbSize').value = el.fontSize; setDirty(true); renderStage(); } };
    $('elRadius').oninput = (e) => { const el = curEl(); if (el) { el.radius = Number(e.target.value) || 0; setDirty(true); renderStage(); } };
    $('elColor').oninput = (e) => { const el = curEl(); if (el) { el.color = e.target.value; $('rbTextColor').value = el.color; setDirty(true); renderStage(); } };
    $('elFill').oninput = (e) => { const el = curEl(); if (el) { el.fill = e.target.value; $('elFillTrans').checked = false; setDirty(true); renderStage(); renderThumbs(); } };
    $('elFillTrans').onchange = (e) => { const el = curEl(); if (el) { el.fill = e.target.checked ? 'transparent' : $('elFill').value; setDirty(true); renderStage(); renderThumbs(); } };
    $('elBold').onchange = (e) => { const el = curEl(); if (el) { el.bold = e.target.checked; setDirty(true); renderStage(); } };
    $('elAlign').onchange = (e) => { const el = curEl(); if (el) { el.align = e.target.value; setDirty(true); renderStage(); } };
    $('speakerNotes').oninput = (e) => { if (curSlide()) { curSlide().notes = e.target.value; setDirty(true); } };
    $('slideTransition').onchange = (e) => { if (curSlide()) { curSlide().transition = e.target.value; setDirty(true); } };
    $('slideBgPicker').oninput = (e) => { if (curSlide()) { curSlide().bg = e.target.value; setDirty(true); renderStage(); renderThumbs(); } };
    $('deckAspect').onchange = (e) => { state.aspect = e.target.value; setDirty(true); renderAll(); };

    document.querySelectorAll('[data-slide-bg]').forEach((b) => {
      b.onclick = () => { if (curSlide()) { snapshot(); curSlide().bg = b.dataset.slideBg; renderAll(); } };
    });
    document.querySelectorAll('[data-trans]').forEach((b) => {
      b.onclick = () => { if (curSlide()) { snapshot(); curSlide().transition = b.dataset.trans; syncInspector(); } };
    });
    document.querySelectorAll('.tp-tab').forEach((tab) => {
      tab.onclick = () => {
        document.querySelectorAll('.tp-tab').forEach((t) => t.classList.remove('active'));
        document.querySelectorAll('.tp-rpanel').forEach((p) => p.classList.remove('active'));
        tab.classList.add('active');
        document.querySelector(`.tp-rpanel[data-panel="${tab.dataset.tab}"]`).classList.add('active');
      };
    });
    document.querySelectorAll('.tp-seg-btn').forEach((btn) => {
      btn.onclick = () => {
        document.querySelectorAll('.tp-seg-btn').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('.tp-ipane').forEach((p) => p.classList.remove('active'));
        btn.classList.add('active');
        $('insp' + btn.dataset.insp[0].toUpperCase() + btn.dataset.insp.slice(1)).classList.add('active');
      };
    });

    $('btnThemes').onclick = () => { renderThemeDrawer(); $('themeDrawer').classList.toggle('hidden'); };
    $('tdCloseBtn').onclick = () => $('themeDrawer').classList.add('hidden');
    $('btnFile').onclick = () => $('backstage').classList.remove('hidden');
    $('bsBack').onclick = () => $('backstage').classList.add('hidden');
    $('bsNew').onclick = () => { $('backstage').classList.add('hidden'); $('startOverlay').classList.remove('hidden'); };
    $('bsOpen').onclick = () => openDeck();
    $('bsSave').onclick = () => { $('backstage').classList.add('hidden'); saveDeck(); };
    $('bsExportPptx').onclick = () => saveDeck('pptx', true);
    $('cardExpPptx').onclick = () => saveDeck('pptx', true);
    $('cardExpTerp').onclick = () => saveDeck('terp', true);
    $('cardExpPdf').onclick = () => { $('backstage').classList.add('hidden'); window.office366API.exportPdf({ title: state.title, landscape: true }); };
    $('bsExportPdf').onclick = () => { $('backstage').classList.add('hidden'); window.office366API.exportPdf({ title: state.title, landscape: true }); };
    $('startOpenBtn').onclick = () => openDeck();
    $('startCancelBtn').onclick = () => $('startOverlay').classList.add('hidden');

    window.office366API.onPrefsChanged((prefs) => {
      if (prefs.theme) { state.theme = prefs.theme; document.body.dataset.theme = state.theme; renderThemeDrawer(); }
      if (prefs.lang) state.lang = prefs.lang;
    });
    window.office366API.onHandoff((h) => {
      if (h?.filePath) openDeck(h.filePath);
      else if (h?.templateId) applyTemplate(h.templateId);
    });
    window.office366API.onMenuAction((a) => {
      if (a === 'save') saveDeck();
      else if (a === 'save-as') saveDeck(null, true);
      else if (a === 'open') openDeck();
      else if (a === 'new') $('startOverlay').classList.remove('hidden');
      else if (a === 'export-pdf') window.office366API.exportPdf({ title: state.title, landscape: true });
    });
    if (window.office366API?.onFullscreenChanged) {
      window.office366API.onFullscreenChanged((isFs) => {
        const playing = !$('slideshowPlayer').classList.contains('hidden');
        if (isFs) {
          if (playing) {
            state.fsEnteredDuringPlayer = true;
            fitPlayer();
            setTimeout(fitPlayer, 100);
          }
        } else if (playing && state.fsEnteredDuringPlayer) {
          stopPlayer(false);
        } else {
          fitStage();
        }
      });
    }
  }

  async function init() {
    if (window.office366API.platform === 'darwin') document.body.classList.add('platform-darwin');
    const saved = await window.office366API.getState();
    if (saved?.prefs?.theme) state.theme = saved.prefs.theme;
    if (saved?.prefs?.lang) state.lang = saved.prefs.lang;
    document.body.dataset.theme = state.theme;
    renderStartTemplates();
    wire();
    applyTemplate('keynote-obsidian');
    $('startOverlay').classList.remove('hidden');

    const payload = await window.office366API.getInitPayload();
    if (payload?.filePath) await openDeck(payload.filePath);
    else if (payload?.templateId) applyTemplate(payload.templateId);
  }

  init();
})();
