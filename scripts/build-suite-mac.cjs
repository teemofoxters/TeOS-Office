const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const TARGET_FILE = path.join(ROOT, 'src', 'app-target.json');
const DIST = path.join(ROOT, 'dist');
const STAGE = path.join(DIST, 'suite-stage');
const APPS = path.join(DIST, 'suite-apps');
const DMG_PATH = path.join(DIST, 'Tecrosoft-Office-366-Suite-1.0.0-arm64.dmg');

const TARGETS = [
  {
    id: 'launcher',
    productName: 'Tecrosoft Office 366',
    appId: 'com.tecrosoft.office366.launcher',
    icon: 'assets/icons/launcher.icns',
    bundle: 'Tecrosoft Office 366.app'
  },
  {
    id: 'terd',
    productName: 'Terd',
    appId: 'com.tecrosoft.office366.terd',
    icon: 'assets/icons/terd.icns',
    bundle: 'Terd.app'
  },
  {
    id: 'teropoint',
    productName: 'TeroPoint',
    appId: 'com.tecrosoft.office366.teropoint',
    icon: 'assets/icons/teropoint.icns',
    bundle: 'TeroPoint.app'
  },
  {
    id: 'texcel',
    productName: 'Texcel',
    appId: 'com.tecrosoft.office366.texcel',
    icon: 'assets/icons/texcel.icns',
    bundle: 'Texcel.app'
  }
];

function rm(p) {
  if (fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true });
}

function run(cmd, args) {
  execFileSync(cmd, args, {
    cwd: ROOT,
    stdio: 'inherit',
    env: { ...process.env, CSC_IDENTITY_AUTO_DISCOVERY: 'false' }
  });
}

(function main() {
  rm(STAGE);
  rm(APPS);
  fs.mkdirSync(STAGE, { recursive: true });
  fs.mkdirSync(APPS, { recursive: true });

  const ebBin = path.join(ROOT, 'node_modules', '.bin', 'electron-builder');

  try {
    for (const t of TARGETS) {
      console.log(`\n=== Building standalone ${t.bundle} (${t.appId}) ===`);
      fs.writeFileSync(TARGET_FILE, JSON.stringify({ appId: t.id }, null, 2) + '\n', 'utf8');
      const outDir = path.join('dist', `build-${t.id}`);
      rm(path.join(ROOT, outDir));
      run(ebBin, [
        '--mac', 'dir', '--arm64',
        `-c.appId=${t.appId}`,
        `-c.productName=${t.productName}`,
        `-c.mac.icon=${t.icon}`,
        `-c.directories.output=${outDir}`
      ]);
      const builtApp = path.join(ROOT, outDir, 'mac-arm64', t.bundle);
      if (!fs.existsSync(builtApp)) {
        throw new Error(`Expected bundle not found: ${builtApp}`);
      }
      run('cp', ['-R', builtApp, path.join(APPS, t.bundle)]);
      run('cp', ['-R', builtApp, path.join(STAGE, t.bundle)]);
      // Clean temporary build folder to keep disk tidy
      rm(path.join(ROOT, outDir));
    }
  } finally {
    fs.writeFileSync(TARGET_FILE, JSON.stringify({ appId: 'launcher' }, null, 2) + '\n', 'utf8');
  }

  // Add /Applications symlink to suite DMG stage
  fs.symlinkSync('/Applications', path.join(STAGE, 'Applications'));

  console.log('\n=== Creating Tecrosoft-Office-366-Suite-1.0.0-arm64.dmg ===');
  if (fs.existsSync(DMG_PATH)) fs.unlinkSync(DMG_PATH);
  run('hdiutil', [
    'create',
    '-volname', 'Tecrosoft Office 366',
    '-srcfolder', STAGE,
    '-ov',
    '-format', 'UDZO',
    DMG_PATH
  ]);
  rm(STAGE);
  console.log(`\nDONE! 4 standalone apps in dist/suite-apps/ and DMG at ${DMG_PATH}`);
})();
