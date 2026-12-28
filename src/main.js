const { app, BrowserWindow, ipcMain, dialog, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFile, spawn } = require('child_process');
const { exportHtmlToDocxBuffer, importDocxBufferToHtml } = require('./codecs/docx-codec');
const { exportDeckToPptxBuffer } = require('./codecs/pptx-codec');
const { exportWorkbookToXlsxBuffer, importXlsxBufferToWorkbook, exportSheetToCsv, importCsvToSheet } = require('./codecs/xlsx-codec');

const APP_BUNDLES = {
  launcher: 'Tecrosoft Office 366.app',
  terd: 'Terd.app',
  teropoint: 'TeroPoint.app',
  texcel: 'Texcel.app'
};

const APP_TITLES = {
  launcher: 'Tecrosoft Office 366 — Project 366',
  terd: 'Terd — Tecrosoft Office 366',
  teropoint: 'TeroPoint — Tecrosoft Office 366',
  texcel: 'Texcel — Tecrosoft Office 366'
};

const APP_IDS = {
  launcher: 'com.tecrosoft.office366.launcher',
  terd: 'com.tecrosoft.office366.terd',
  teropoint: 'com.tecrosoft.office366.teropoint',
  texcel: 'com.tecrosoft.office366.texcel'
};

const APP_NAMES = {
  launcher: 'Tecrosoft Office 366',
  terd: 'Terd',
  teropoint: 'TeroPoint',
  texcel: 'Texcel'
};

const WIN_TARGETS = {
  launcher: { dir: 'Tecrosoft Office 366', exe: 'Tecrosoft Office 366.exe' },
  terd: { dir: 'Terd', exe: 'Terd.exe' },
  teropoint: { dir: 'TeroPoint', exe: 'TeroPoint.exe' },
  texcel: { dir: 'Texcel', exe: 'Texcel.exe' }
};

const LINUX_TARGETS = {
  launcher: { dir: 'Tecrosoft-Office-366', bin: 'tecrosoft-office-366' },
  terd: { dir: 'Terd', bin: 'terd' },
  teropoint: { dir: 'TeroPoint', bin: 'teropoint' },
  texcel: { dir: 'Texcel', bin: 'texcel' }
};

function resolveOwnAppId() {
  const cli = process.argv.find((a) => a.startsWith('--app='));
  if (cli) {
    const v = cli.slice(6).trim().toLowerCase();
    if (APP_BUNDLES[v]) return v;
  }
  try {
    const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'app-target.json'), 'utf8'));
    if (cfg && APP_BUNDLES[cfg.appId]) return cfg.appId;
  } catch {}
  return 'launcher';
}

const OWN_APP_ID = resolveOwnAppId();
app.setName(APP_NAMES[OWN_APP_ID]);
if (process.platform === 'win32') {
  app.setAppUserModelId(APP_IDS[OWN_APP_ID]);
}
const windowMeta = new Map(); // webContents.id -> { appId, initPayload }
let mainWindow = null;
let lastWrittenStateStr = '';
let lastHandoffTs = 0;

function getSharedDir() {
  const dir = path.join(app.getPath('appData'), 'TecrosoftOffice366');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function getStatePath() {
  return path.join(getSharedDir(), 'office366-state.json');
}

function getHandoffPath(appId) {
  return path.join(getSharedDir(), `handoff-${appId}.json`);
}

function readAppState() {
  const defaults = {
    recents: [],
    prefs: {
      lang: 'ru',
      theme: 'hybrid-light',
      chromeMode: 'hybrid',
      showRuler: true,
      showInspector: true,
      showSidebar: false
    }
  };
  try {
    const p = getStatePath();
    if (!fs.existsSync(p)) return defaults;
    const raw = JSON.parse(fs.readFileSync(p, 'utf8'));
    return {
      recents: Array.isArray(raw.recents) ? raw.recents.slice(0, 30) : [],
      prefs: { ...defaults.prefs, ...(raw.prefs || {}) }
    };
  } catch {
    return defaults;
  }
}

function writeAppState(state) {
  try {
    const str = JSON.stringify(state, null, 2);
    lastWrittenStateStr = str;
    fs.writeFileSync(getStatePath(), str, 'utf8');
  } catch (e) {
    console.error('Failed to save office366-state:', e);
  }
}

function detectAppFromExt(filePath) {
  const ext = path.extname(filePath || '').toLowerCase();
  if (['.terp', '.pptx'].includes(ext)) return 'teropoint';
  if (['.texc', '.xlsx', '.csv'].includes(ext)) return 'texcel';
  return 'terd';
}

function addRecent(filePath, title, appId) {
  if (!filePath) return readAppState().recents;
  const state = readAppState();
  const ext = path.extname(filePath).toLowerCase().slice(1);
  const filtered = state.recents.filter((r) => r.path !== filePath);
  filtered.unshift({
    path: filePath,
    title: title || path.basename(filePath),
    app: appId || detectAppFromExt(filePath),
    ext,
    openedAt: new Date().toISOString()
  });
  state.recents = filtered.slice(0, 24);
  writeAppState(state);
  broadcastRecents(state.recents);
  return state.recents;
}

function broadcastPrefs(prefs) {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) win.webContents.send('office:prefs-changed', prefs);
  }
}

function broadcastRecents(recents) {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) win.webContents.send('office:recents-changed', recents);
  }
}

function startSharedWatchers() {
  const stateFile = getStatePath();
  if (!fs.existsSync(stateFile)) writeAppState(readAppState());
  fs.watchFile(stateFile, { interval: 500 }, () => {
    try {
      const str = fs.readFileSync(stateFile, 'utf8');
      if (str === lastWrittenStateStr) return;
      lastWrittenStateStr = str;
      const parsed = JSON.parse(str);
      if (parsed.prefs) broadcastPrefs(parsed.prefs);
      if (Array.isArray(parsed.recents)) broadcastRecents(parsed.recents);
    } catch {}
  });

  if (OWN_APP_ID !== 'launcher') {
    const hf = getHandoffPath(OWN_APP_ID);
    fs.watchFile(hf, { interval: 400 }, () => {
      try {
        if (!fs.existsSync(hf)) return;
        const data = JSON.parse(fs.readFileSync(hf, 'utf8'));
        if (!data || !data.ts || data.ts <= lastHandoffTs) return;
        lastHandoffTs = data.ts;
        for (const win of BrowserWindow.getAllWindows()) {
          if (!win.isDestroyed()) {
            win.show();
            win.focus();
            win.webContents.send('office:handoff', data);
          }
        }
      } catch {}
    });
  }
}

function findMacAppBundle(bundleName) {
  const candidates = [];
  if (app.isPackaged) {
    // Sibling of current .app (e.g., inside /Applications or dist/suite-apps/)
    candidates.push(path.resolve(process.execPath, '../../../..', bundleName));
  }
  candidates.push(path.join('/Applications', bundleName));
  candidates.push(path.join(os.homedir(), 'Applications', bundleName));
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return null;
}

function findWinAppExe(target) {
  const info = WIN_TARGETS[target];
  if (!info) return null;
  const ownDir = path.dirname(process.execPath);
  const candidates = [
    path.resolve(ownDir, '..', info.dir, info.exe),
    path.resolve(ownDir, info.exe),
    path.resolve(ownDir, '..', info.dir, 'electron.exe')
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return null;
}

function findLinuxAppBin(target) {
  const info = LINUX_TARGETS[target];
  if (!info) return null;
  const ownDir = path.dirname(process.execPath);
  const candidates = [
    path.resolve(ownDir, '..', info.dir, info.bin),
    path.resolve(ownDir, info.bin),
    path.join(os.homedir(), '.local', 'opt', 'teos-office', info.dir, info.bin)
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return null;
}

function launchStandaloneApp(targetAppId, initPayload = {}) {
  const target = APP_BUNDLES[targetAppId] ? targetAppId : 'launcher';
  const payload = { ...initPayload, ts: Date.now() };
  if (target !== 'launcher' && (payload.filePath || payload.templateId)) {
    try {
      fs.writeFileSync(getHandoffPath(target), JSON.stringify(payload, null, 2), 'utf8');
    } catch {}
  }

  // If targeting ourselves, focus/open a window inside our own app
  if (target === OWN_APP_ID) {
    if (target === 'launcher') openLauncherWindow();
    else openAppWindow(target, initPayload);
    return { ok: true, mode: 'self' };
  }

  const appArgs = [];
  if (payload.filePath) appArgs.push(`--open-file=${payload.filePath}`);
  if (payload.templateId) appArgs.push(`--template=${payload.templateId}`);

  // Packaged macOS: spawn the real sibling .app bundle as a completely independent application!
  if (app.isPackaged && process.platform === 'darwin') {
    const bundlePath = findMacAppBundle(APP_BUNDLES[target]);
    if (bundlePath) {
      const openArgs = ['-a', bundlePath];
      if (appArgs.length) openArgs.push('--args', ...appArgs);
      execFile('open', openArgs, (err) => {
        if (err) console.error('Failed to open standalone app:', bundlePath, err.message);
      });
      return { ok: true, mode: 'standalone', bundlePath };
    }
  }

  // Packaged Windows: spawn sibling .exe as an independent application
  if (app.isPackaged && process.platform === 'win32') {
    const exePath = findWinAppExe(target);
    if (exePath) {
      const child = spawn(exePath, appArgs, { detached: true, stdio: 'ignore' });
      child.unref();
      return { ok: true, mode: 'standalone-win', exePath };
    }
  }

  // Packaged Linux: spawn AppImage child process with --app=<target> or sibling binary
  if (app.isPackaged && process.platform === 'linux') {
    const linuxArgs = [...appArgs];
    if (process.argv.includes('--no-sandbox')) linuxArgs.unshift('--no-sandbox');
    if (process.env.APPIMAGE && fs.existsSync(process.env.APPIMAGE)) {
      const child = spawn(process.env.APPIMAGE, [`--app=${target}`, ...linuxArgs], { detached: true, stdio: 'ignore' });
      child.unref();
      return { ok: true, mode: 'appimage-process' };
    }
    const binPath = findLinuxAppBin(target);
    if (binPath) {
      const child = spawn(binPath, linuxArgs, { detached: true, stdio: 'ignore' });
      child.unref();
      return { ok: true, mode: 'standalone-linux', binPath };
    }
  }

  // Dev mode: spawn a separate Electron process with --app=<target>
  if (!app.isPackaged) {
    const args = [app.getAppPath(), `--app=${target}`, ...appArgs];
    const child = spawn(process.execPath, args, { detached: true, stdio: 'ignore' });
    child.unref();
    return { ok: true, mode: 'dev-process' };
  }

  // Last-resort fallback if sibling app wasn't found anywhere
  openAppWindow(target, initPayload);
  return { ok: true, mode: 'fallback' };
}

function escapeHtml(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function htmlToMarkdown(html) {
  return String(html || '')
    .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, '# $1\n\n')
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '## $1\n\n')
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '### $1\n\n')
    .replace(/<strong[^>]*>([\s\S]*?)<\/strong>/gi, '**$1**')
    .replace(/<b[^>]*>([\s\S]*?)<\/b>/gi, '**$1**')
    .replace(/<em[^>]*>([\s\S]*?)<\/em>/gi, '*$1*')
    .replace(/<i[^>]*>([\s\S]*?)<\/i>/gi, '*$1*')
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '- $1\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .trim();
}

function htmlToPlainText(html) {
  return String(html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h1|h2|h3|h4|li|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function loadDocumentFromPath(filePath) {
  if (!fs.existsSync(filePath)) throw new Error(`Файл не найден: ${filePath}`);
  const ext = path.extname(filePath).toLowerCase();
  const baseTitle = path.basename(filePath, ext);
  const appId = detectAppFromExt(filePath);

  if (ext === '.terd' || ext === '.terp' || ext === '.texc') {
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const recents = addRecent(filePath, raw.title || baseTitle, appId);
    return { ok: true, filePath, ext, appId, doc: { ...raw, title: raw.title || baseTitle }, recents };
  }
  if (ext === '.docx') {
    const parsed = await importDocxBufferToHtml(fs.readFileSync(filePath));
    const recents = addRecent(filePath, baseTitle, 'terd');
    return { ok: true, filePath, ext, appId: 'terd', doc: { title: baseTitle, html: parsed.html, page: parsed.page, comments: [], bookmarks: [] }, recents };
  }
  if (ext === '.xlsx') {
    const parsed = await importXlsxBufferToWorkbook(fs.readFileSync(filePath));
    const recents = addRecent(filePath, baseTitle, 'texcel');
    return { ok: true, filePath, ext, appId: 'texcel', doc: { title: baseTitle, sheets: parsed.sheets }, recents };
  }
  if (ext === '.csv') {
    const sheet = importCsvToSheet(fs.readFileSync(filePath, 'utf8'), baseTitle);
    const recents = addRecent(filePath, baseTitle, 'texcel');
    return { ok: true, filePath, ext, appId: 'texcel', doc: { title: baseTitle, sheets: [sheet] }, recents };
  }
  const text = fs.readFileSync(filePath, 'utf8');
  let html = '';
  if (ext === '.html' || ext === '.htm') {
    const m = text.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    html = m ? m[1].trim() : text;
  } else if (ext === '.md') {
    html = text.split(/\n{2,}/).map((blk) => {
      const t = blk.trim();
      if (t.startsWith('### ')) return `<h3>${escapeHtml(t.slice(4))}</h3>`;
      if (t.startsWith('## ')) return `<h2>${escapeHtml(t.slice(3))}</h2>`;
      if (t.startsWith('# ')) return `<h1>${escapeHtml(t.slice(2))}</h1>`;
      if (t.startsWith('- ')) return `<ul>${t.split('\n').map((l) => `<li>${escapeHtml(l.replace(/^- /, ''))}</li>`).join('')}</ul>`;
      return `<p>${escapeHtml(t).replace(/\n/g, '<br>')}</p>`;
    }).join('\n');
  } else {
    html = text.split(/\r?\n/).map((line) => `<p>${escapeHtml(line) || '<br>'}</p>`).join('\n');
  }
  const recents = addRecent(filePath, baseTitle, 'terd');
  return { ok: true, filePath, ext, appId: 'terd', doc: { title: baseTitle, html, comments: [], bookmarks: [] }, recents };
}

function createBaseWindow(opts = {}) {
  const isMac = process.platform === 'darwin';
  const iconAppId = opts.appId || OWN_APP_ID;
  const iconPath = path.join(__dirname, '..', 'assets', 'icons', `${iconAppId}.png`);
  const win = new BrowserWindow({
    width: opts.width || 1440,
    height: opts.height || 920,
    minWidth: opts.minWidth || 960,
    minHeight: opts.minHeight || 620,
    title: opts.title || APP_TITLES[OWN_APP_ID],
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    backgroundColor: '#1d1a1b',
    titleBarStyle: isMac ? 'hiddenInset' : 'default',
    trafficLightPosition: isMac ? { x: 16, y: 17 } : undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: true
    }
  });
  win.on('enter-full-screen', () => {
    if (!win.isDestroyed()) win.webContents.send('office:fullscreen-changed', true);
  });
  win.on('leave-full-screen', () => {
    if (!win.isDestroyed()) win.webContents.send('office:fullscreen-changed', false);
  });
  win.on('closed', () => {
    windowMeta.delete(win.webContents.id);
    if (win === mainWindow) mainWindow = null;
  });
  return win;
}

function getCliInitPayload() {
  const payload = {};
  const fpArg = process.argv.find((a) => a.startsWith('--open-file='));
  const tplArg = process.argv.find((a) => a.startsWith('--template='));
  if (fpArg) payload.filePath = fpArg.slice('--open-file='.length);
  if (tplArg) payload.templateId = tplArg.slice('--template='.length);
  if (!payload.filePath && !payload.templateId && OWN_APP_ID !== 'launcher') {
    try {
      const hf = getHandoffPath(OWN_APP_ID);
      if (fs.existsSync(hf)) {
        const d = JSON.parse(fs.readFileSync(hf, 'utf8'));
        // Consume fresh handoffs within last 15 seconds
        if (d && d.ts && (Date.now() - d.ts) < 15000) {
          lastHandoffTs = d.ts;
          if (d.filePath) payload.filePath = d.filePath;
          if (d.templateId) payload.templateId = d.templateId;
        }
      }
    } catch {}
  }
  return payload;
}

function openLauncherWindow() {
  if (mainWindow && !mainWindow.isDestroyed() && OWN_APP_ID === 'launcher') {
    mainWindow.show(); mainWindow.focus(); return mainWindow;
  }
  const win = createBaseWindow({ appId: 'launcher', width: 1180, height: 760, minWidth: 880, minHeight: 580, title: APP_TITLES.launcher });
  windowMeta.set(win.webContents.id, { appId: 'launcher', initPayload: {} });
  win.loadFile(path.join(__dirname, 'launcher', 'index.html'));
  if (OWN_APP_ID === 'launcher') mainWindow = win;
  return win;
}

function openAppWindow(appId, initPayload = {}) {
  const target = APP_TITLES[appId] ? appId : 'terd';
  const win = createBaseWindow({ appId: target, title: APP_TITLES[target] });
  windowMeta.set(win.webContents.id, { appId: target, initPayload });
  win.loadFile(path.join(__dirname, target, 'index.html'));
  if (target === OWN_APP_ID && !mainWindow) mainWindow = win;
  return win;
}

function sendMenuAction(action) {
  const win = BrowserWindow.getFocusedWindow();
  if (win && !win.isDestroyed()) win.webContents.send('office:menu-action', action);
}

function buildAppMenu() {
  const isMac = process.platform === 'darwin';
  const appLabel = { launcher: 'Office 366', terd: 'Terd', teropoint: 'TeroPoint', texcel: 'Texcel' }[OWN_APP_ID];
  const template = [
    ...(isMac ? [{
      label: appLabel,
      submenu: [
        { role: 'about', label: `About ${appLabel}` },
        { type: 'separator' },
        { label: 'Project 366 Launcher', accelerator: 'CmdOrCtrl+Shift+H', click: () => launchStandaloneApp('launcher') },
        { label: 'Terd (Documents)', click: () => launchStandaloneApp('terd', { templateId: 'blank' }) },
        { label: 'TeroPoint (Presentations)', click: () => launchStandaloneApp('teropoint', { templateId: 'keynote-obsidian' }) },
        { label: 'Texcel (Spreadsheets)', click: () => launchStandaloneApp('texcel', { templateId: 'blank' }) },
        { type: 'separator' },
        { label: 'Preferences…', accelerator: 'CmdOrCtrl+,', click: () => sendMenuAction('open-options') },
        { type: 'separator' },
        { role: 'hide' }, { role: 'hideOthers' }, { role: 'unhide' }, { type: 'separator' }, { role: 'quit' }
      ]
    }] : []),
    {
      label: 'File',
      submenu: [
        { label: 'New from Template…', accelerator: 'CmdOrCtrl+N', click: () => sendMenuAction('new') },
        { label: 'Open…', accelerator: 'CmdOrCtrl+O', click: () => sendMenuAction('open') },
        { type: 'separator' },
        { label: 'Save', accelerator: 'CmdOrCtrl+S', click: () => sendMenuAction('save') },
        { label: 'Save As…', accelerator: 'CmdOrCtrl+Shift+S', click: () => sendMenuAction('save-as') },
        { type: 'separator' },
        { label: 'Export PDF…', click: () => sendMenuAction('export-pdf') },
        { label: 'Print…', accelerator: 'CmdOrCtrl+P', click: () => sendMenuAction('print') },
        ...(!isMac ? [{ type: 'separator' }, { role: 'quit' }] : [])
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' }, { role: 'redo' }, { type: 'separator' },
        { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' },
        { type: 'separator' },
        { label: 'Find…', accelerator: 'CmdOrCtrl+F', click: () => sendMenuAction('find') }
      ]
    },
    {
      label: 'View',
      submenu: [
        { label: 'Toggle Sidebar', accelerator: 'CmdOrCtrl+Alt+S', click: () => sendMenuAction('toggle-sidebar') },
        { label: 'Toggle Inspector', accelerator: 'CmdOrCtrl+Alt+I', click: () => sendMenuAction('toggle-inspector') },
        { label: 'Toggle Ruler', accelerator: 'CmdOrCtrl+R', click: () => sendMenuAction('toggle-ruler') },
        { type: 'separator' },
        { role: 'togglefullscreen' }, { role: 'toggleDevTools' }
      ]
    },
    {
      label: 'Window',
      submenu: [{ role: 'minimize' }, { role: 'zoom' }, ...(isMac ? [{ type: 'separator' }, { role: 'front' }] : [{ role: 'close' }])]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function registerIpc() {
  ipcMain.handle('office:get-state', () => readAppState());
  ipcMain.handle('office:get-recents', () => readAppState().recents);
  ipcMain.handle('office:remove-recent', (_e, filePath) => {
    const state = readAppState();
    state.recents = state.recents.filter((r) => r.path !== filePath);
    writeAppState(state);
    broadcastRecents(state.recents);
    return state.recents;
  });

  ipcMain.handle('office:save-prefs', (_e, prefs) => {
    const state = readAppState();
    state.prefs = { ...state.prefs, ...(prefs || {}) };
    writeAppState(state);
    broadcastPrefs(state.prefs);
    return state.prefs;
  });

  ipcMain.handle('office:get-init-payload', (e) => {
    const meta = windowMeta.get(e.sender.id);
    if (!meta) return {};
    const payload = meta.initPayload || {};
    meta.initPayload = {};
    return payload;
  });

  ipcMain.handle('office:open-launcher', () => launchStandaloneApp('launcher'));
  ipcMain.handle('office:launch-app', (_e, payload = {}) => launchStandaloneApp(payload.appId, { filePath: payload.filePath, templateId: payload.templateId }));

  ipcMain.handle('office:set-fullscreen', (e, flag) => {
    const win = BrowserWindow.fromWebContents(e.sender);
    if (!win || win.isDestroyed()) return { ok: false, isFullScreen: false, prevFullScreen: false };
    const prev = win.isFullScreen();
    const target = Boolean(flag);
    if (prev !== target) win.setFullScreen(target);
    return { ok: true, isFullScreen: target, prevFullScreen: prev };
  });

  ipcMain.handle('office:get-fullscreen', (e) => {
    const win = BrowserWindow.fromWebContents(e.sender);
    return Boolean(win && !win.isDestroyed() && win.isFullScreen());
  });

  ipcMain.handle('office:open-dialog', async (e, opts = {}) => {
    const win = BrowserWindow.fromWebContents(e.sender);
    const meta = windowMeta.get(e.sender.id) || {};
    const scope = opts.appId || meta.appId || 'all';
    const filtersMap = {
      all: [
        { name: 'All Project 366 Files', extensions: ['terd', 'docx', 'terp', 'pptx', 'texc', 'xlsx', 'csv', 'html', 'md', 'txt'] },
        { name: 'Terd / Word (*.terd, *.docx)', extensions: ['terd', 'docx'] },
        { name: 'TeroPoint (*.terp)', extensions: ['terp'] },
        { name: 'Texcel / Excel (*.texc, *.xlsx, *.csv)', extensions: ['texc', 'xlsx', 'csv'] }
      ],
      terd: [
        { name: 'Documents', extensions: ['terd', 'docx', 'html', 'htm', 'md', 'txt'] },
        { name: 'Terd Document (*.terd)', extensions: ['terd'] },
        { name: 'Word Document (*.docx)', extensions: ['docx'] }
      ],
      teropoint: [{ name: 'TeroPoint Presentation (*.terp)', extensions: ['terp'] }],
      texcel: [
        { name: 'Spreadsheets', extensions: ['texc', 'xlsx', 'csv'] },
        { name: 'Texcel Workbook (*.texc)', extensions: ['texc'] },
        { name: 'Excel Workbook (*.xlsx)', extensions: ['xlsx'] },
        { name: 'CSV (*.csv)', extensions: ['csv'] }
      ]
    };
    const res = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: filtersMap[scope] || filtersMap.all });
    if (res.canceled || !res.filePaths.length) return { canceled: true };
    try {
      const loaded = await loadDocumentFromPath(res.filePaths[0]);
      if (scope === 'launcher' || scope === 'all') {
        launchStandaloneApp(loaded.appId, { filePath: loaded.filePath });
      }
      return loaded;
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('office:open-path', async (_e, filePath) => {
    try { return await loadDocumentFromPath(filePath); }
    catch (err) { return { ok: false, error: err.message }; }
  });

  ipcMain.handle('office:save-file', async (e, payload = {}) => {
    try {
      const win = BrowserWindow.fromWebContents(e.sender);
      const meta = windowMeta.get(e.sender.id) || {};
      const appId = payload.appId || meta.appId || 'terd';
      const defaultExt = appId === 'teropoint' ? 'terp' : (appId === 'texcel' ? 'texc' : 'terd');
      const { docState, filePath: givenPath, forceExt, saveAs } = payload;
      const extHint = (forceExt || (givenPath ? path.extname(givenPath).slice(1) : defaultExt)).toLowerCase();
      let targetPath = (!saveAs && givenPath && !forceExt) ? givenPath : null;

      if (!targetPath) {
        const filtersMap = {
          terd: { name: 'Terd Document (*.terd)', extensions: ['terd'] },
          docx: { name: 'Word Document (*.docx)', extensions: ['docx'] },
          terp: { name: 'TeroPoint Presentation (*.terp)', extensions: ['terp'] },
          pptx: { name: 'PowerPoint Presentation (*.pptx)', extensions: ['pptx'] },
          texc: { name: 'Texcel Workbook (*.texc)', extensions: ['texc'] },
          xlsx: { name: 'Excel Workbook (*.xlsx)', extensions: ['xlsx'] },
          csv: { name: 'CSV Table (*.csv)', extensions: ['csv'] },
          html: { name: 'HTML Document (*.html)', extensions: ['html'] },
          md: { name: 'Markdown (*.md)', extensions: ['md'] },
          txt: { name: 'Plain Text (*.txt)', extensions: ['txt'] }
        };
        const safeTitle = (docState?.title || 'Untitled').replace(/[\\/:*?"<>|]/g, '_');
        const res = await dialog.showSaveDialog(win, { defaultPath: `${safeTitle}.${extHint}`, filters: [filtersMap[extHint] || filtersMap[defaultExt]] });
        if (res.canceled || !res.filePath) return { canceled: true };
        targetPath = res.filePath;
      }

      const finalExt = path.extname(targetPath).toLowerCase().slice(1) || extHint;
      if (finalExt === 'docx') fs.writeFileSync(targetPath, await exportHtmlToDocxBuffer(docState));
      else if (finalExt === 'pptx') fs.writeFileSync(targetPath, await exportDeckToPptxBuffer(docState));
      else if (finalExt === 'xlsx') fs.writeFileSync(targetPath, await exportWorkbookToXlsxBuffer(docState));
      else if (finalExt === 'csv') fs.writeFileSync(targetPath, exportSheetToCsv(docState.sheets?.[docState.activeSheet || 0] || { cells: {} }), 'utf8');
      else if (finalExt === 'html' || finalExt === 'htm') fs.writeFileSync(targetPath, `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${escapeHtml(docState.title)}</title></head><body>${docState.html || ''}</body></html>`, 'utf8');
      else if (finalExt === 'md') fs.writeFileSync(targetPath, htmlToMarkdown(docState.html), 'utf8');
      else if (finalExt === 'txt') fs.writeFileSync(targetPath, htmlToPlainText(docState.html), 'utf8');
      else fs.writeFileSync(targetPath, JSON.stringify({ format: `tecrosoft-${finalExt}-v1`, suite: 'Tecrosoft Office 366', updatedAt: new Date().toISOString(), ...docState }, null, 2), 'utf8');

      const recents = addRecent(targetPath, docState?.title || path.basename(targetPath), appId);
      return { ok: true, filePath: targetPath, ext: finalExt, recents };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('office:export-pdf', async (e, payload = {}) => {
    try {
      const win = BrowserWindow.fromWebContents(e.sender);
      const safeTitle = (payload.title || 'Untitled').replace(/[\\/:*?"<>|]/g, '_');
      const res = await dialog.showSaveDialog(win, { defaultPath: `${safeTitle}.pdf`, filters: [{ name: 'PDF Document (*.pdf)', extensions: ['pdf'] }] });
      if (res.canceled || !res.filePath) return { canceled: true };
      const sizeMap = { A4: 'A4', Letter: 'Letter', A5: 'A5', Legal: 'Legal' };
      const pdfBuf = await e.sender.printToPDF({
        printBackground: true,
        landscape: payload.page?.orientation === 'landscape' || Boolean(payload.landscape),
        pageSize: sizeMap[payload.page?.size] || 'A4',
        margins: { top: 0, bottom: 0, left: 0, right: 0 }
      });
      fs.writeFileSync(res.filePath, pdfBuf);
      return { ok: true, filePath: res.filePath };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('office:print', async (e) => new Promise((resolve) => {
    e.sender.print({ silent: false, printBackground: true }, (ok, reason) => resolve({ ok, reason }));
  }));

  ipcMain.handle('office:pick-image', async (e) => {
    const win = BrowserWindow.fromWebContents(e.sender);
    const res = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'] }] });
    if (res.canceled || !res.filePaths.length) return { canceled: true };
    const fp = res.filePaths[0];
    const ext = path.extname(fp).toLowerCase().slice(1);
    const mimeMap = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml' };
    return { ok: true, dataUrl: `data:${mimeMap[ext] || 'image/png'};base64,${fs.readFileSync(fp).toString('base64')}`, name: path.basename(fp) };
  });
}

let pendingOpenFile = null;
app.on('open-file', (event, filePath) => {
  event.preventDefault();
  const target = detectAppFromExt(filePath);
  if (app.isReady()) {
    launchStandaloneApp(target, { filePath });
  } else {
    pendingOpenFile = filePath;
  }
});

app.whenReady().then(() => {
  registerIpc();
  buildAppMenu();
  startSharedWatchers();
  if (pendingOpenFile) {
    const target = detectAppFromExt(pendingOpenFile);
    if (target === OWN_APP_ID) openAppWindow(OWN_APP_ID, { filePath: pendingOpenFile });
    else launchStandaloneApp(target, { filePath: pendingOpenFile });
  } else if (OWN_APP_ID === 'launcher') {
    openLauncherWindow();
  } else {
    openAppWindow(OWN_APP_ID, getCliInitPayload());
  }
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      if (OWN_APP_ID === 'launcher') openLauncherWindow();
      else openAppWindow(OWN_APP_ID, {});
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
