import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validatePilotReport } from '../src/pilot-report.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const valid = {
  schemaVersion: 1,
  observedAt: '2026-08-25',
  repository: 'https://github.com/example/project',
  resolvedCommit: 'a'.repeat(40),
  cleanCheckout: true,
  runtime: 'Node.js v24.15.0 / npm 11.12.1 / Windows',
  commands: [{ command: 'npm test', exitCode: 0 }],
  artifacts: [{ path: 'dist/app.js', sha256: 'b'.repeat(64) }],
  notRun: ['physical device: NOT RUN because no device was available'],
};

test('accepts complete external pilot evidence', () => {
  assert.equal(validatePilotReport(valid), valid);
});

test('rejects incomplete or inferred pilot evidence', () => {
  assert.throws(() => validatePilotReport({ ...valid, observedAt: '2026-02-30' }), /valid YYYY-MM-DD/);
  assert.throws(() => validatePilotReport({ ...valid, runtime: 'Node.js\nsecret' }), /bounded line/);
  assert.throws(() => validatePilotReport({ ...valid, cleanCheckout: false }), /recorded as clean/);
  assert.throws(() => validatePilotReport({ ...valid, resolvedCommit: 'main' }), /full Git commit/);
  assert.throws(() => validatePilotReport({ ...valid, commands: [] }), /1 to 32/);
  assert.throws(() => validatePilotReport({ ...valid, commands: Array(33).fill(valid.commands[0]) }), /1 to 32/);
  assert.throws(() => validatePilotReport({ ...valid, commands: [{ command: 'npm test\nset TOKEN=secret', exitCode: 0 }] }), /command evidence/);
  assert.throws(() => validatePilotReport({ ...valid, artifacts: [{ path: 'x', sha256: 'unknown' }] }), /artifact evidence/);
  assert.throws(() => validatePilotReport({ ...valid, artifacts: [{ path: '../secret', sha256: 'b'.repeat(64) }] }), /artifact evidence/);
  assert.throws(() => validatePilotReport({ ...valid, artifacts: [valid.artifacts[0], valid.artifacts[0]] }), /artifact evidence/);
  assert.throws(() => validatePilotReport({ ...valid, artifacts: Array(65).fill(valid.artifacts[0]) }), /at most 64/);
  assert.throws(() => validatePilotReport({ ...valid, notRun: ['device unknown'] }), /name the check and reason/);
  assert.throws(() => validatePilotReport({ ...valid, notRun: Array(33).fill(valid.notRun[0]) }), /at most 32/);
});

test('tracked pilot reports satisfy the public evidence contract', async () => {
  const directory = path.join(root, 'docs', 'pilot-reports');
  const files = (await fs.readdir(directory)).filter((file) => file.endsWith('.json'));
  assert.ok(files.length > 0);
  for (const file of files) {
    const report = JSON.parse(await fs.readFile(path.join(directory, file), 'utf8'));
    assert.equal(validatePilotReport(report), report, file);
  }
});
