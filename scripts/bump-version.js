const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const appJsonPath = path.join(rootDir, 'app.json');
const pkgJsonPath = path.join(rootDir, 'package.json');
const buildGradlePath = path.join(rootDir, 'android', 'app', 'build.gradle');

function bumpPatch(version) {
  const parts = String(version || '1.0.0')
    .split('.')
    .map((n) => Number.parseInt(n, 10));
  const major = Number.isNaN(parts[0]) ? 1 : parts[0];
  const minor = Number.isNaN(parts[1]) ? 0 : parts[1];
  const patch = (Number.isNaN(parts[2]) ? 0 : parts[2]) + 1;
  return `${major}.${minor}.${patch}`;
}

const appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf8'));
const pkgJson = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));
const nextVersion = bumpPatch(appJson.expo.version);

appJson.expo.version = nextVersion;
pkgJson.version = nextVersion;

fs.writeFileSync(appJsonPath, `${JSON.stringify(appJson, null, 2)}\n`, 'utf8');
fs.writeFileSync(pkgJsonPath, `${JSON.stringify(pkgJson, null, '\t')}\n`, 'utf8');

if (fs.existsSync(buildGradlePath)) {
  let gradle = fs.readFileSync(buildGradlePath, 'utf8');
  gradle = gradle.replace(/versionCode\s+(\d+)/, (_, code) => {
    const nextCode = Number.parseInt(code, 10) + 1;
    return `versionCode ${nextCode}`;
  });
  gradle = gradle.replace(
    /versionName\s+"[^"]+"/,
    `versionName "${nextVersion}"`
  );
  fs.writeFileSync(buildGradlePath, gradle, 'utf8');
}

console.log(`Bumped version to v${nextVersion}`);
