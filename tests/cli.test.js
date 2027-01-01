import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const cli = path.join(root, 'src', 'cli.js');
const site = path.join(root, 'tests', 'fixtures', 'site');

function runCli(args) {
  return spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
}

test('analyze affiche un rapport console', () => {
  const result = runCli(['analyze', site]);
  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.stdout.includes('Pageverte'));
  assert.ok(result.stdout.includes('CO2e'));
});

test('--json produit du JSON exploitable', () => {
  const result = runCli(['analyze', site, '--json']);
  assert.equal(result.status, 0, result.stderr);
  const parsed = JSON.parse(result.stdout);
  assert.equal(parsed.requestCount, 4);
  assert.equal(typeof parsed.totalBytes, 'number');
});

test('--budget bloque la CI quand le budget est dépassé', () => {
  const blocked = runCli(['analyze', site, '--budget', '0.000001']);
  assert.equal(blocked.status, 1);
  assert.ok(blocked.stderr.includes('Budget dépassé'));
  const allowed = runCli(['analyze', site, '--budget', '1000']);
  assert.equal(allowed.status, 0, allowed.stderr);
});

test('--html et --badge écrivent les fichiers', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'pageverte-'));
  const htmlPath = path.join(dir, 'rapport.html');
  const badgePath = path.join(dir, 'badge.svg');
  const result = runCli(['analyze', site, '--html', htmlPath, '--badge', badgePath]);
  assert.equal(result.status, 0, result.stderr);
  assert.ok(readFileSync(htmlPath, 'utf8').includes('<html'));
  assert.ok(readFileSync(badgePath, 'utf8').startsWith('<svg'));
});

test('commande inconnue ou cible manquante retourne 2', () => {
  assert.equal(runCli(['nope']).status, 2);
  assert.equal(runCli(['analyze']).status, 2);
});

test("sans argument, l'aide s'affiche", () => {
  const result = runCli([]);
  assert.equal(result.status, 0);
  assert.ok(result.stdout.includes('Usage'));
});
