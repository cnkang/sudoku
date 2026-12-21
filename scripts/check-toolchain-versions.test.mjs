import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkOxlintVitePlusConfig, checkToolchainVersions } from './check-toolchain-versions.mjs';

const manifest = {
  devDependencies: {
    'vite-plus': '1.3.0',
    vite: 'npm:@voidzero-dev/vite-plus-core@1.3.0',
    vitest: '5.0.5',
    '@vitest/coverage-v8': '5.0.5',
    '@vitest/ui': '5.0.5',
  },
};
const vitePlus = {
  version: '1.3.0',
  dependencies: { vite: 'npm:@voidzero-dev/vite-plus-core@1.3.0', vitest: '5.0.5' },
};
const installed = {
  vite: '1.3.0',
  vitest: '5.0.5',
  '@vitest/coverage-v8': '5.0.5',
  '@vitest/ui': '5.0.5',
};

test('accepts exact pins matching the bundled runner', () => {
  assert.deepEqual(checkToolchainVersions(manifest, vitePlus, installed), []);
});

for (const name of ['vitest', '@vitest/coverage-v8', '@vitest/ui']) {
  test(`rejects an independent ${name} manifest update`, () => {
    const changed = { devDependencies: { ...manifest.devDependencies, [name]: '5.0.4' } };
    assert.match(checkToolchainVersions(changed, vitePlus, installed).join('\n'), new RegExp(name));
  });
  test(`rejects a stale installed ${name}`, () => {
    const errors = checkToolchainVersions(manifest, vitePlus, { ...installed, [name]: '5.0.4' });
    assert.match(errors.join('\n'), /installed/);
  });
}

test('rejects a floating Vite Plus pin', () => {
  const changed = { devDependencies: { ...manifest.devDependencies, 'vite-plus': '^1.3.0' } };
  assert.match(checkToolchainVersions(changed, vitePlus, installed).join('\n'), /vite-plus/);
});

test('detects when a Vite Plus upgrade changes the bundled runner', () => {
  const upgraded = {
    version: '1.4.0',
    dependencies: { vite: 'npm:@voidzero-dev/vite-plus-core@1.4.0', vitest: '5.0.6' },
  };
  const errors = checkToolchainVersions(manifest, upgraded, installed);
  assert.ok(errors.length > 0);
  assert.match(errors.join('\n'), /5\.0\.6/);
});

test('rejects upstream Vite in place of the bundled core alias', () => {
  const changed = { devDependencies: { ...manifest.devDependencies, vite: '8.3.4' } };
  assert.match(checkToolchainVersions(changed, vitePlus, installed).join('\n'), /vite/);
});

test('rejects a stale installed Vite core', () => {
  const errors = checkToolchainVersions(manifest, vitePlus, { ...installed, vite: '1.0.0' });
  assert.match(errors.join('\n'), /installed/);
});

const vitePlusWithoutConfigExport = { version: '1.6.0', exports: { '.': './dist/index.js' } };
const vitePlusWithConfigExport = {
  version: '1.10.0',
  exports: { '.': './dist/index.js', './config': './dist/config.js' },
};

test('accepts oxlint 1.97.0 when Vite Plus does not export ./config', () => {
  const project = { devDependencies: { oxlint: '1.97.0' } };
  assert.deepEqual(checkOxlintVitePlusConfig(project, vitePlusWithoutConfigExport, '1.97.0'), []);
});

test('accepts oxlint 1.98.0 when Vite Plus exports ./config', () => {
  const project = { devDependencies: { oxlint: '1.98.0' } };
  assert.deepEqual(checkOxlintVitePlusConfig(project, vitePlusWithConfigExport, '1.98.0'), []);
});

test('rejects oxlint 1.98.0 when Vite Plus does not export ./config', () => {
  const project = { devDependencies: { oxlint: '1.98.0' } };
  const errors = checkOxlintVitePlusConfig(project, vitePlusWithoutConfigExport, '1.98.0');
  assert.match(errors.join('\n'), /vite-plus\/config/);
});

test('rejects a floating oxlint pin', () => {
  const project = { devDependencies: { oxlint: '^1.97.0' } };
  assert.match(
    checkOxlintVitePlusConfig(project, vitePlusWithoutConfigExport, '1.97.0').join('\n'),
    /exact version/,
  );
});

test('rejects an installed oxlint that does not match the pin', () => {
  const project = { devDependencies: { oxlint: '1.97.0' } };
  assert.match(
    checkOxlintVitePlusConfig(project, vitePlusWithoutConfigExport, '1.98.0').join('\n'),
    /installed/,
  );
});

test('ignores projects that do not depend on oxlint directly', () => {
  assert.deepEqual(
    checkOxlintVitePlusConfig({ devDependencies: {} }, vitePlusWithoutConfigExport),
    [],
  );
});
