import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml, formatBytes, formatGrams, renderBadge, renderHtmlReport } from '../src/report.js';

const fakeResult = {
  target: 'site',
  mode: 'local',
  entry: 'index.html',
  resources: [
    { path: 'index.html', type: 'document', bytes: 500 },
    { path: 'gros-image.png', type: 'image', bytes: 2e6 },
  ],
  missing: ['<script>alert(1)</script>'],
  external: [],
  truncated: false,
  totalBytes: 2000500,
  requestCount: 2,
  carbonIntensity: 450,
  co2: { kwh: 0.001, grams: 0.45 },
  grade: 'B',
};

test('formatBytes et formatGrams utilisent la notation française', () => {
  assert.equal(formatBytes(2e6), '2,00 Mo');
  assert.equal(formatBytes(1500), '1,5 Ko');
  assert.equal(formatBytes(500), '500 o');
  assert.equal(formatGrams(0.45), '0,45 g');
});

test('renderBadge produit un SVG contenant la note', () => {
  const svg = renderBadge(fakeResult);
  assert.ok(svg.startsWith('<svg'));
  assert.ok(svg.includes('B · 0,45 g'));
  assert.ok(svg.includes('</svg>'));
});

test('renderHtmlReport produit une page autonome et échappe le HTML injecté', () => {
  const html = renderHtmlReport(fakeResult);
  assert.ok(html.includes('<!doctype html>'));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(!html.includes('<script>alert(1)</script>'));
});

test('escapeHtml neutralise les caractères dangereux', () => {
  assert.equal(escapeHtml('<a href="x">&</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;');
});
