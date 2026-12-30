// Unsigned desktop package. node scripts/package-desktop.mjs win32|linux|darwin
import { packager } from '@electron/packager';
import { readFileSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)); const pkg = JSON.parse(readFileSync(`${root}/package.json`)); const platform = process.argv[2] ?? process.platform;
const keep = /^\/?($|package\.json$|electron($|\/))/;
const paths = await packager({ dir: root, out: `${root}/dist/desktop`, name: 'Reactor13', executableName: 'Reactor13', platform, arch: 'x64', electronVersion: pkg.devDependencies.electron.replace(/^\D*/, ''), appVersion: pkg.version, asar: true, prune: false, overwrite: true, ignore: (p) => !keep.test(p.replaceAll('\\', '/')) });
// The game carries its own text. Keep only the Chromium language packs that match it.
if (platform !== 'darwin') for (const p of paths) for (const f of readdirSync(`${p}/locales`)) if (!/^(en-US|tr)\.pak/.test(f)) rmSync(`${p}/locales/${f}`);
console.log(`Unsigned ${platform} package: ${paths.join(', ')}`);
