(() => {
  const $ = (id) => document.getElementById(id);
  const state = { lang: 'ru', theme: 'hybrid-light', recents: [], filter: 'all' };

  const TXT = {
    ru: {
      home: 'Главная', recents: 'Недавние', openAny: 'Открыть файл…', themes: '18 тем TeOS',
      welcome: 'Добро пожаловать в Project 366',
      tagline: 'Office 2013 + Apple Office · Terd, TeroPoint и Texcel',
      search: 'Поиск недавних…',
      quickStart: 'Быстрый старт', recentFiles: 'Недавние файлы',
      noRecents: 'Пока нет открытых файлов — создайте документ, презентацию или таблицу выше!',
      terdDesc: 'Текстовый процессор · Word 2013 + Pages',
      pointDesc: 'Презентации · PowerPoint 2013 + Keynote',
      excelDesc: 'Таблицы и формулы · Excel 2013 + Numbers',
      newDoc: '+ Новый документ', newPoint: '+ Новая презентация', newExcel: '+ Новая таблица',
      templates: 'Шаблоны', tdTitle: 'Темы TeOS и Project 366',
      gOffice: 'Project 366 (Office 2013 + Apple Office)', gTeos: 'Все 15 тем TeOS'
    },
    en: {
      home: 'Home', recents: 'Recent', openAny: 'Open file…', themes: '18 TeOS Themes',
      welcome: 'Welcome to Project 366',
      tagline: 'Office 2013 + Apple Office · Terd, TeroPoint & Texcel',
      search: 'Search recent files…',
      quickStart: 'Quick Start', recentFiles: 'Recent Files',
      noRecents: 'No recent files yet — create a document, deck or workbook above!',
      terdDesc: 'Word processor · Word 2013 + Pages',
      pointDesc: 'Presentations · PowerPoint 2013 + Keynote',
      excelDesc: 'Spreadsheets & formulas · Excel 2013 + Numbers',
      newDoc: '+ New Document', newPoint: '+ New Deck', newExcel: '+ New Workbook',
      templates: 'Templates', tdTitle: 'TeOS & Project 366 Themes',
      gOffice: 'Project 366 (Office 2013 + Apple Office)', gTeos: 'All 15 TeOS Era Themes'
    }
  };

  function applyThemeAndBrand() {
    document.body.dataset.theme = state.theme;
    const isLegacy = state.theme === 'teos-legacy';
    $('hubBrandMark').textContent = isLegacy ? 'L1' : '366';
    $('hubBrandTitle').textContent = isLegacy ? 'linOS Office' : 'Office 366';
    $('hubBrandSub').textContent = isLegacy ? 'One System. Every Era' : 'Tecrosoft · Project 366';
    $('tileTerd').textContent = isLegacy ? 'W' : 'T';
    $('tilePoint').textContent = isLegacy ? 'P' : 'P';
    $('tileExcel').textContent = isLegacy ? 'C' : 'X';
    $('cardTerdName').textContent = isLegacy ? 'linWord' : 'Terd';
    $('cardPointName').textContent = isLegacy ? 'linPoint' : 'TeroPoint';
    $('cardExcelName').textContent = isLegacy ? 'linCalc' : 'Texcel';
    renderThemeDrawer();
  }

  function applyLang() {
    const s = TXT[state.lang] || TXT.ru;
    $('lblHome').textContent = s.home;
    $('lblRecents').textContent = s.recents;
    $('lblOpenAny').textContent = s.openAny;
    $('lblThemes').textContent = s.themes;
    $('hubWelcome').textContent = state.theme === 'teos-legacy' ? 'linOS Office 1.0' : s.welcome;
    $('hubTagline').textContent = s.tagline;
    $('hubSearch').placeholder = s.search;
    $('lblQuickStart').textContent = s.quickStart;
    $('lblRecentFiles').textContent = s.recentFiles;
    $('cardTerdDesc').textContent = s.terdDesc;
    $('cardPointDesc').textContent = s.pointDesc;
    $('cardExcelDesc').textContent = s.excelDesc;
    $('btnNewTerd').textContent = s.newDoc;
    $('btnNewPoint').textContent = s.newPoint;
    $('btnNewExcel').textContent = s.newExcel;
    $('btnBrowseTerd').textContent = s.templates;
    $('btnBrowsePoint').textContent = s.templates;
    $('btnBrowseExcel').textContent = s.templates;
    $('tdTitle').textContent = s.tdTitle;
    $('hubLang').value = state.lang;
    renderRecents();
    renderThemeDrawer();
  }

  function renderThemeDrawer() {
    const body = $('tdBody');
    const s = TXT[state.lang] || TXT.ru;
    const list = window.TERD_THEMES || [];
    const renderGrp = (title, items) => `
      <div>
        <div class="td-group-title">${title}</div>
        <div class="td-grid">
          ${items.map((th) => `
            <button class="td-card ${state.theme === th.id ? 'active' : ''}" data-pick-theme="${th.id}">
              <div class="td-swatches">${th.colors.map((c) => `<i style="background:${c}"></i>`).join('')}</div>
              <div class="td-row"><span class="td-name">${th.name}</span><span class="td-badge">${th.badge}</span></div>
            </button>
          `).join('')}
        </div>
      </div>`;
    body.innerHTML = renderGrp(s.gOffice, list.filter((x) => x.group === 'office')) + renderGrp(s.gTeos, list.filter((x) => x.group === 'teos'));
    body.querySelectorAll('[data-pick-theme]').forEach((btn) => {
      btn.onclick = () => {
        state.theme = btn.dataset.pickTheme;
        applyThemeAndBrand();
        applyLang();
        window.office366API.savePrefs({ theme: state.theme });
      };
    });
  }

  function renderRecents() {
    const wrap = $('hubRecents');
    const s = TXT[state.lang] || TXT.ru;
    const q = ($('hubSearch').value || '').trim().toLowerCase();
    const list = state.recents.filter((r) => !q || `${r.title} ${r.path}`.toLowerCase().includes(q));
    if (!list.length) {
      wrap.innerHTML = `<div class="empty-recents">${s.noRecents}</div>`;
      return;
    }
    const badgeMap = {
      terd: { cls: 'blue', ch: 'T' },
      teropoint: { cls: 'coral', ch: 'P' },
      texcel: { cls: 'green', ch: 'X' }
    };
    wrap.innerHTML = '';
    list.forEach((r) => {
      const b = badgeMap[r.app] || badgeMap.terd;
      const row = document.createElement('div');
      row.className = 'recent-row';
      const dateStr = r.openedAt ? new Date(r.openedAt).toLocaleDateString() : '';
      row.innerHTML = `<div class="qc-badge ${b.cls}">${b.ch}</div>
        <div class="rr-info"><div class="rr-title">${r.title}</div><div class="rr-path">${r.path}</div></div>
        <span class="rr-time">${dateStr}</span>
        <button class="rr-del" title="Remove">✕</button>`;
      row.onclick = (e) => {
        if (e.target.classList.contains('rr-del')) return;
        window.office366API.launchApp({ appId: r.app || 'terd', filePath: r.path });
      };
      row.querySelector('.rr-del').onclick = async () => {
        state.recents = await window.office366API.removeRecent(r.path);
        renderRecents();
      };
      wrap.appendChild(row);
    });
  }

  function wire() {
    document.querySelectorAll('[data-launch]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const appId = el.dataset.launch;
        const templateId = el.dataset.tpl || undefined;
        window.office366API.launchApp({ appId, templateId });
      });
    });

    $('btnOpenAny').onclick = async () => {
      const res = await window.office366API.openDialog({ appId: 'launcher' });
      if (res && res.recents) { state.recents = res.recents; renderRecents(); }
    };
    $('navHome').onclick = () => {
      $('quickStartSection').classList.remove('hidden');
      $('navHome').classList.add('active');
      $('navRecents').classList.remove('active');
    };
    $('navRecents').onclick = () => {
      $('quickStartSection').classList.add('hidden');
      $('navRecents').classList.add('active');
      $('navHome').classList.remove('active');
    };
    $('btnHubThemes').onclick = () => $('themeDrawer').classList.toggle('hidden');
    $('btnTopThemes').onclick = () => $('themeDrawer').classList.toggle('hidden');
    $('tdCloseBtn').onclick = () => $('themeDrawer').classList.add('hidden');
    $('hubLang').onchange = (e) => {
      state.lang = e.target.value;
      applyLang();
      window.office366API.savePrefs({ lang: state.lang });
    };
    $('hubSearch').oninput = renderRecents;
    document.addEventListener('mousedown', (e) => {
      if (!e.target.closest('#themeDrawer') && !e.target.closest('#btnHubThemes') && !e.target.closest('#btnTopThemes')) {
        $('themeDrawer').classList.add('hidden');
      }
    });
    window.office366API.onPrefsChanged((prefs) => {
      if (prefs.theme) state.theme = prefs.theme;
      if (prefs.lang) state.lang = prefs.lang;
      applyThemeAndBrand();
      applyLang();
    });
    if (window.office366API.onRecentsChanged) {
      window.office366API.onRecentsChanged((recents) => {
        state.recents = recents || [];
        renderRecents();
      });
    }
  }

  async function init() {
    if (window.office366API.platform === 'darwin') document.body.classList.add('platform-darwin');
    const saved = await window.office366API.getState();
    if (saved) {
      state.recents = saved.recents || [];
      if (saved.prefs?.theme) state.theme = saved.prefs.theme;
      if (saved.prefs?.lang) state.lang = saved.prefs.lang;
    }
    wire();
    applyThemeAndBrand();
    applyLang();
  }

  init();
})();
