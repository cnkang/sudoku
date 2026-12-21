import { createRequire } from 'node:module';

const testPackages = ['vitest', '@vitest/coverage-v8', '@vitest/ui'];
// oxlint 1.98.0 started importing `vite-plus/config` (oxc#30759). That export
// arrived in vite-plus 1.10.0. Vite+ 1.6 resolves the project's oxlint first.
const oxlintConfigExportVersion = [1, 98, 0];

export function checkToolchainVersions(manifest, vitePlus, installed) {
  const expected = { 'vite-plus': vitePlus.version, vite: vitePlus.dependencies.vite };
  for (const name of testPackages) expected[name] = vitePlus.dependencies.vitest;

  const errors = [];
  for (const [name, version] of Object.entries(expected)) {
    if (manifest.devDependencies[name] !== version) {
      errors.push(`${name}: pin exactly ${version}, found ${manifest.devDependencies[name]}`);
    }
    const installedVersion = name === 'vite' ? vitePlus.version : version;
    if (name !== 'vite-plus' && installed[name] !== installedVersion) {
      errors.push(`${name}: installed ${installed[name]}, expected ${installedVersion}`);
    }
  }
  return errors;
}

function parseExactVersion(version) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null;
}

function compareVersions(left, right) {
  for (let index = 0; index < 3; index += 1) {
    if (left[index] !== right[index]) return left[index] < right[index] ? -1 : 1;
  }
  return 0;
}

export function checkOxlintVitePlusConfig(manifest, vitePlus, installedVersion) {
  const declared = manifest.devDependencies?.oxlint;
  if (declared === undefined) return [];

  const errors = [];
  const parsed = parseExactVersion(declared);
  const exportsConfig = Object.hasOwn(vitePlus.exports ?? {}, './config');
  if (!parsed) {
    errors.push(`oxlint: pin an exact version, found ${declared}`);
  } else if (compareVersions(parsed, oxlintConfigExportVersion) >= 0 && !exportsConfig) {
    errors.push(
      `oxlint: ${declared} imports vite-plus/config while loading vite.config.ts, but vite-plus ${vitePlus.version} does not export ./config (added in 1.10.0). Pin oxlint to 1.97.0 until Vite+ is upgraded.`,
    );
  }
  if (installedVersion !== undefined && installedVersion !== declared) {
    errors.push(`oxlint: installed ${installedVersion}, expected ${declared}`);
  }
  return errors;
}

if (import.meta.main) {
  try {
    const require = createRequire(import.meta.url);
    const manifest = require('../package.json');
    const vitePlusPath = require.resolve('vite-plus/package.json');
    const vitePlus = require(vitePlusPath);
    const bundledRequire = createRequire(vitePlusPath);
    const installed = Object.fromEntries(
      ['vite', ...testPackages].map((name) => [name, require(`${name}/package.json`).version]),
    );
    const errors = [
      ...checkToolchainVersions(manifest, vitePlus, installed),
      ...checkOxlintVitePlusConfig(manifest, vitePlus, require('oxlint/package.json').version),
    ];
    const bundled = bundledRequire('vitest/package.json').version;
    if (bundled !== vitePlus.dependencies.vitest) {
      errors.push(
        `vite-plus: installed runner ${bundled}, expected ${vitePlus.dependencies.vitest}`,
      );
    }
    if (require.resolve('vitest') !== bundledRequire.resolve('vitest')) {
      errors.push(
        'vitest: project and vite-plus resolve different runner instances; reinstall dependencies',
      );
    }
    if (errors.length) throw new Error(errors.join('\n'));
    console.log(`Toolchain versions aligned: vite-plus ${vitePlus.version}, Vitest ${bundled}`);
  } catch (error) {
    console.error(`Toolchain version check failed:\n${error.message}`);
    console.error(
      'Upgrade Vite Plus together with the Vitest runner and oxlint it loads; see README.md.',
    );
    process.exitCode = 1;
  }
}
