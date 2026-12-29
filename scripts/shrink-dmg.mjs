// Recompress the Mac installers with LZMA. electron-builder can't write that
// format itself, and it makes the download about a quarter smaller. Every Mac
// the app runs on (macOS 12 or later) can open it.
import { execFileSync } from 'node:child_process';
import { readFileSync, renameSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { version } = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
for (const arch of ['arm64', 'x64']) {
  const dmg = path.join(root, 'release', 'installers', `Eaglets-Code-${version}-mac-${arch}.dmg`);
  const small = dmg.replace(/\.dmg$/, '.small.dmg');
  const before = statSync(dmg).size;
  rmSync(small, { force: true });
  execFileSync('hdiutil', ['convert', '-quiet', dmg, '-format', 'ULMO', '-o', small]);
  execFileSync('hdiutil', ['verify', '-quiet', small]);
  renameSync(small, dmg);
  console.log(`${path.basename(dmg)}: ${(before / 1e6).toFixed(1)} MB -> ${(statSync(dmg).size / 1e6).toFixed(1)} MB`);
}
