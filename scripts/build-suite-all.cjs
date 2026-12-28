const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const TARGET_FILE = path.join(ROOT, 'src', 'app-target.json');
const DIST = path.join(ROOT, 'dist');
const VERSION = require(path.join(ROOT, 'package.json')).version;
const EB_BIN = path.join(ROOT, 'node_modules', '.bin', 'electron-builder');

const ALL_BUILDS = ['mac-arm64', 'mac-x64', 'win-x64', 'linux-x64', 'linux-arm64', 'linux-appimage'];

const TARGETS = [
  {
    id: 'launcher',
    productName: 'Tecrosoft Office 366',
    appId: 'com.tecrosoft.office366.launcher',
    icns: 'assets/icons/launcher.icns',
    png: 'assets/icons/launcher.png',
    macBundle: 'Tecrosoft Office 366.app',
    winDir: 'Tecrosoft Office 366',
    winExe: 'Tecrosoft Office 366.exe',
    linuxDir: 'Tecrosoft-Office-366',
    linuxBin: 'tecrosoft-office-366',
    desktopName: 'Tecrosoft Office 366',
    comment: 'Project 366 Suite Launcher',
    mime: ''
  },
  {
    id: 'terd',
    productName: 'Terd',
    appId: 'com.tecrosoft.office366.terd',
    icns: 'assets/icons/terd.icns',
    png: 'assets/icons/terd.png',
    macBundle: 'Terd.app',
    winDir: 'Terd',
    winExe: 'Terd.exe',
    linuxDir: 'Terd',
    linuxBin: 'terd',
    desktopName: 'Terd',
    comment: 'Word Processor (Word 2013 + Apple Pages)',
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document;text/plain;text/markdown;'
  },
  {
    id: 'teropoint',
    productName: 'TeroPoint',
    appId: 'com.tecrosoft.office366.teropoint',
    icns: 'assets/icons/teropoint.icns',
    png: 'assets/icons/teropoint.png',
    macBundle: 'TeroPoint.app',
    winDir: 'TeroPoint',
    winExe: 'TeroPoint.exe',
    linuxDir: 'TeroPoint',
    linuxBin: 'teropoint',
    desktopName: 'TeroPoint',
    comment: 'Presentations (PowerPoint 2013 + Apple Keynote)',
    mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation;'
  },
  {
    id: 'texcel',
    productName: 'Texcel',
    appId: 'com.tecrosoft.office366.texcel',
    icns: 'assets/icons/texcel.icns',
    png: 'assets/icons/texcel.png',
    macBundle: 'Texcel.app',
    winDir: 'Texcel',
    winExe: 'Texcel.exe',
    linuxDir: 'Texcel',
    linuxBin: 'texcel',
    desktopName: 'Texcel',
    comment: 'Spreadsheets (Excel 2013 + Apple Numbers)',
    mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;text/csv;'
  }
];

function rm(p) {
  if (fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true });
}

function run(cmd, args, cwd = ROOT) {
  execFileSync(cmd, args, {
    cwd,
    stdio: 'inherit',
    env: { ...process.env, CSC_IDENTITY_AUTO_DISCOVERY: 'false' }
  });
}

function setTarget(id) {
  fs.writeFileSync(TARGET_FILE, JSON.stringify({ appId: id }, null, 2) + '\n', 'utf8');
}

function parseSelectedBuilds() {
  const arg = process.argv.find((a) => a.startsWith('--only='));
  if (!arg) return ALL_BUILDS;
  const requested = arg.slice(7).split(',').map((s) => s.trim()).filter(Boolean);
  for (const b of requested) {
    if (!ALL_BUILDS.includes(b)) {
      throw new Error(`Unknown build target "${b}". Allowed: ${ALL_BUILDS.join(', ')}`);
    }
  }
  return requested;
}

function findFirstExisting(candidates) {
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error(`None of the expected paths exist:\n  ${candidates.join('\n  ')}`);
}

function buildMac(arch) {
  console.log(`\n==============================`);
  console.log(`=== Building macOS ${arch} ===`);
  console.log(`==============================`);
  const stage = path.join(DIST, `suite-stage-mac-${arch}`);
  const dmgPath = path.join(DIST, `Tecrosoft-Office-366-Suite-${VERSION}-${arch}.dmg`);
  rm(stage);
  fs.mkdirSync(stage, { recursive: true });

  const appsDir = path.join(DIST, 'suite-apps');
  if (arch === 'arm64') {
    rm(appsDir);
    fs.mkdirSync(appsDir, { recursive: true });
  }

  for (const t of TARGETS) {
    console.log(`\n--- [${arch}] ${t.macBundle} (${t.appId}) ---`);
    setTarget(t.id);
    const outRel = path.join('dist', `build-mac-${arch}-${t.id}`);
    const outAbs = path.join(ROOT, outRel);
    rm(outAbs);
    run(EB_BIN, [
      '--mac', 'dir', `--${arch}`,
      `-c.appId=${t.appId}`,
      `-c.productName=${t.productName}`,
      `-c.mac.icon=${t.icns}`,
      `-c.directories.output=${outRel}`
    ]);
    const builtApp = findFirstExisting([
      path.join(outAbs, `mac-${arch}`, t.macBundle),
      path.join(outAbs, 'mac', t.macBundle)
    ]);
    run('cp', ['-R', builtApp, path.join(stage, t.macBundle)]);
    if (arch === 'arm64') {
      run('cp', ['-R', builtApp, path.join(appsDir, t.macBundle)]);
    }
    rm(outAbs);
  }

  fs.symlinkSync('/Applications', path.join(stage, 'Applications'));
  if (fs.existsSync(dmgPath)) fs.unlinkSync(dmgPath);
  run('hdiutil', [
    'create',
    '-volname', 'Tecrosoft Office 366',
    '-srcfolder', stage,
    '-ov',
    '-format', 'UDZO',
    dmgPath
  ]);
  rm(stage);
  console.log(`Built: ${dmgPath}`);
}

function buildWinX64() {
  console.log(`\n==============================`);
  console.log(`=== Building Windows x64   ===`);
  console.log(`==============================`);
  const stageRoot = path.join(DIST, 'suite-stage-win-x64');
  const suiteDirName = 'Tecrosoft-Office-366-Suite';
  const stage = path.join(stageRoot, suiteDirName);
  const zipPath = path.join(DIST, `Tecrosoft-Office-366-Suite-${VERSION}-win-x64.zip`);
  rm(stageRoot);
  fs.mkdirSync(stage, { recursive: true });

  for (const t of TARGETS) {
    console.log(`\n--- [win-x64] ${t.winDir}\\${t.winExe} ---`);
    setTarget(t.id);
    const outRel = path.join('dist', `build-win-${t.id}`);
    const outAbs = path.join(ROOT, outRel);
    rm(outAbs);
    run(EB_BIN, [
      '--win', 'dir', '--x64',
      `-c.appId=${t.appId}`,
      `-c.productName=${t.productName}`,
      `-c.win.icon=${t.png}`,
      '-c.win.signAndEditExecutable=false',
      `-c.directories.output=${outRel}`
    ]);
    const unpacked = findFirstExisting([
      path.join(outAbs, 'win-unpacked'),
      path.join(outAbs, 'win-x64-unpacked')
    ]);
    const destDir = path.join(stage, t.winDir);
    run('cp', ['-R', unpacked, destDir]);
    const expectedExe = path.join(destDir, t.winExe);
    const fallbackExe = path.join(destDir, 'electron.exe');
    if (!fs.existsSync(expectedExe) && fs.existsSync(fallbackExe)) {
      fs.renameSync(fallbackExe, expectedExe);
    }
    rm(outAbs);

    const cmdContent = `@echo off\r\nstart "" "%~dp0${t.winDir}\\${t.winExe}" %*\r\n`;
    fs.writeFileSync(path.join(stage, `Start ${t.productName}.cmd`), cmdContent, 'utf8');
  }

  const readme = [
    'Tecrosoft Office 366 (Project 366) — Windows x64 Suite',
    '======================================================',
    '',
    'This archive includes 4 standalone applications:',
    '  - Tecrosoft Office 366  (Unified Launcher)',
    '  - Terd                  (Word 2013 + Apple Pages)',
    '  - TeroPoint             (PowerPoint 2013 + Apple Keynote)',
    '  - Texcel                (Excel 2013 + Apple Numbers)',
    '',
    'Keep all 4 folders side-by-side in the same directory so the Launcher',
    'can open Terd, TeroPoint, and Texcel as separate standalone apps.',
    '',
    'Quick start: double-click "Start Tecrosoft Office 366.cmd" (or any app launcher).'
  ].join('\r\n') + '\r\n';
  fs.writeFileSync(path.join(stage, 'README-WINDOWS.txt'), readme, 'utf8');

  if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);
  run('zip', ['-r', '-q', zipPath, suiteDirName], stageRoot);
  rm(stageRoot);
  console.log(`Built: ${zipPath}`);
}

function buildLinux(arch) {
  console.log(`\n==============================`);
  console.log(`=== Building Linux ${arch} ===`);
  console.log(`==============================`);
  const stageRoot = path.join(DIST, `suite-stage-linux-${arch}`);
  const suiteDirName = 'Tecrosoft-Office-366-Suite';
  const stage = path.join(stageRoot, suiteDirName);
  const tarPath = path.join(DIST, `Tecrosoft-Office-366-Suite-${VERSION}-linux-${arch}.tar.gz`);
  rm(stageRoot);
  fs.mkdirSync(path.join(stage, 'icons'), { recursive: true });

  for (const t of TARGETS) {
    console.log(`\n--- [linux-${arch}] ${t.linuxDir}/${t.linuxBin} ---`);
    setTarget(t.id);
    const outRel = path.join('dist', `build-linux-${arch}-${t.id}`);
    const outAbs = path.join(ROOT, outRel);
    rm(outAbs);
    run(EB_BIN, [
      '--linux', 'dir', `--${arch}`,
      `-c.appId=${t.appId}`,
      `-c.productName=${t.productName}`,
      `-c.linux.executableName=${t.linuxBin}`,
      `-c.linux.icon=${t.png}`,
      `-c.directories.output=${outRel}`
    ]);
    const unpacked = findFirstExisting([
      path.join(outAbs, `linux-${arch}-unpacked`),
      path.join(outAbs, 'linux-unpacked')
    ]);
    run('cp', ['-R', unpacked, path.join(stage, t.linuxDir)]);
    fs.copyFileSync(path.join(ROOT, t.png), path.join(stage, 'icons', `${t.id}.png`));
    rm(outAbs);
  }

  const desktopEntries = TARGETS.map((t) => {
    const mimeLine = t.mime ? `MimeType=${t.mime}\n` : '';
    return `cat > "$APP_DIR/teos-office-${t.id}.desktop" <<EOF
[Desktop Entry]
Name=${t.desktopName}
Comment=${t.comment}
Exec="$DIR/${t.linuxDir}/${t.linuxBin}" --no-sandbox %F
Icon=$ICON_DIR/teos-office-${t.id}.png
Terminal=false
Type=Application
Categories=Office;
${mimeLine}EOF
cp "$DIR/icons/${t.id}.png" "$ICON_DIR/teos-office-${t.id}.png"`;
  }).join('\n\n');

  const installSh = `#!/usr/bin/env bash
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
APP_DIR="\${XDG_DATA_HOME:-$HOME/.local/share}/applications"
ICON_DIR="\${XDG_DATA_HOME:-$HOME/.local/share}/icons/hicolor/512x512/apps"
mkdir -p "$APP_DIR" "$ICON_DIR"

${desktopEntries}

command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database "$APP_DIR" || true
echo "Installed 4 TeOS Office desktop shortcuts into $APP_DIR"
`;
  const installShPath = path.join(stage, 'install-desktop.sh');
  fs.writeFileSync(installShPath, installSh, 'utf8');
  fs.chmodSync(installShPath, 0o755);

  if (fs.existsSync(tarPath)) fs.unlinkSync(tarPath);
  run('tar', ['-czf', tarPath, '-C', stageRoot, suiteDirName]);
  rm(stageRoot);
  console.log(`Built: ${tarPath}`);
}

function buildLinuxAppImage() {
  console.log(`\n===================================`);
  console.log(`=== Building Linux x64 AppImage ===`);
  console.log(`===================================`);
  setTarget('launcher');
  const outRel = path.join('dist', 'build-appimage');
  const outAbs = path.join(ROOT, outRel);
  const targetName = `TeOS-Office-${VERSION}-x86_64.AppImage`;
  const finalPath = path.join(DIST, targetName);
  rm(outAbs);
  run(EB_BIN, [
    '--linux', 'AppImage', '--x64',
    '-c.appId=com.tecrosoft.office366.launcher',
    '-c.productName=TeOS Office',
    '-c.linux.executableName=teos-office',
    '-c.linux.icon=assets/icons/launcher.png',
    `-c.linux.artifactName=${targetName}`,
    `-c.directories.output=${outRel}`
  ]);
  const built = path.join(outAbs, targetName);
  if (!fs.existsSync(built)) {
    throw new Error(`Expected AppImage not found: ${built}`);
  }
  if (fs.existsSync(finalPath)) fs.unlinkSync(finalPath);
  fs.renameSync(built, finalPath);
  fs.chmodSync(finalPath, 0o755);
  rm(outAbs);
  console.log(`Built: ${finalPath}`);
}

(function main() {
  const selected = parseSelectedBuilds();
  fs.mkdirSync(DIST, { recursive: true });
  console.log(`Selected builds: ${selected.join(', ')}`);

  try {
    for (const b of selected) {
      if (b === 'mac-arm64') buildMac('arm64');
      else if (b === 'mac-x64') buildMac('x64');
      else if (b === 'win-x64') buildWinX64();
      else if (b === 'linux-x64') buildLinux('x64');
      else if (b === 'linux-arm64') buildLinux('arm64');
      else if (b === 'linux-appimage') buildLinuxAppImage();
    }
  } finally {
    setTarget('launcher');
  }

  console.log('\nALL REQUESTED CROSS-PLATFORM BUILDS COMPLETE!');
})();
