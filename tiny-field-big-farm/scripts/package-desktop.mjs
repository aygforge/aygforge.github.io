// Packages the Electron shell. Usage: node scripts/package-desktop.mjs <win32|linux|darwin> [outDir]. Unsigned; test it on the target system before you ship it.
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url';
import { packager } from '@electron/packager';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), platform = process.argv[2] ?? process.platform, out = process.argv[3] ?? join(root, 'dist/desktop');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'))), electronVersion = JSON.parse(readFileSync(join(root, 'node_modules/electron/package.json'))).version, stage = mkdtempSync(join(tmpdir(), 'tfbf-pack-'));
try {
  // Only the shell and the one built page go in: no sources, tests or node_modules.
  cpSync(join(root, 'electron'), join(stage, 'electron'), { recursive: true }); cpSync(join(root, 'dist/TinyFieldBigFarm_Standalone.html'), join(stage, 'dist/TinyFieldBigFarm_Standalone.html'));
  writeFileSync(join(stage, 'package.json'), JSON.stringify({ name: pkg.name, productName: 'Tiny Field, Big Farm', version: pkg.version, author: pkg.author, description: pkg.description, main: pkg.main }));
  const [dir] = await packager({ dir: stage, out, platform, arch: 'x64', electronVersion, name: 'TinyFieldBigFarm', overwrite: true, asar: true, prune: false, appCopyright: 'AygForge', win32metadata: { CompanyName: 'AygForge', ProductName: 'Tiny Field, Big Farm' } });
  console.log(dir);
} finally { rmSync(stage, { recursive: true, force: true }); }
