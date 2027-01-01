import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeLocal, analyzeUrl } from '../src/analyze.js';

const fixtures = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'site');

test('analyzeLocal analyse un dossier avec ses ressources locales', async () => {
  const result = await analyzeLocal(fixtures);
  assert.equal(result.mode, 'local');
  assert.equal(result.requestCount, 4);
  assert.deepEqual(result.missing, ['assets/missing.css']);
  assert.deepEqual(result.external, ['https://external.example/external.css']);
  assert.ok(result.totalBytes > 0);
  assert.ok(result.co2.grams > 0);
  assert.equal(typeof result.grade, 'string');
  const types = result.resources.map((resource) => resource.type);
  assert.ok(types.includes('document'));
  assert.ok(types.includes('css'));
  assert.ok(types.includes('script'));
  assert.ok(types.includes('image'));
});

test('analyzeLocal accepte un fichier HTML seul', async () => {
  const result = await analyzeLocal(path.join(fixtures, 'index.html'));
  assert.equal(result.requestCount, 4);
});

test('analyzeLocal signale une cible introuvable', async () => {
  await assert.rejects(() => analyzeLocal('/chemin/inexistant'), /introuvable/);
});

test('analyzeUrl analyse un site via HTTP en loopback', async (t) => {
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const filePath = path.join(fixtures, urlPath === '/' ? 'index.html' : urlPath);
    if (!filePath.startsWith(fixtures) || !existsSync(filePath) || !statSync(filePath).isFile()) {
      res.writeHead(404);
      res.end('introuvable');
      return;
    }
    res.writeHead(200);
    res.end(readFileSync(filePath));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const { port } = server.address();

  const result = await analyzeUrl(`http://127.0.0.1:${port}/index.html`);
  assert.equal(result.mode, 'url');
  assert.equal(result.requestCount, 4);
  assert.deepEqual(result.missing, ['assets/missing.css']);
  assert.deepEqual(result.external, ['https://external.example/external.css']);
  assert.ok(result.totalBytes > 0);
});

test('analyzeUrl signale une URL en erreur HTTP', async (t) => {
  const server = http.createServer((req, res) => {
    res.writeHead(500);
    res.end('panne');
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const { port } = server.address();
  await assert.rejects(() => analyzeUrl(`http://127.0.0.1:${port}/`), /HTTP 500/);
});
