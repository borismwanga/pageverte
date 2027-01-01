import test from 'node:test';
import assert from 'node:assert/strict';
import { extractReferences, isExternalReference, stripUrlSuffix } from '../src/html.js';

test('extractReferences collecte src et href en ignorant ancres, data: et mailto:', () => {
  const html = '<link rel="stylesheet" href="style.css">'
    + '<script src="app.js"></script>'
    + '<img src="logo.svg">'
    + '<a href="https://example.com">x</a>'
    + '<a href="#bas">y</a>'
    + '<img src="data:image/png;base64,xx">'
    + '<a href="mailto:a@b.c">z</a>';
  const references = extractReferences(html);
  assert.deepEqual(
    references.sort(),
    ['app.js', 'https://example.com', 'logo.svg', 'style.css'].sort(),
  );
});

test('isExternalReference détecte les URL absolues et protocol-relative', () => {
  assert.equal(isExternalReference('https://example.com/x.css'), true);
  assert.equal(isExternalReference('//cdn.example.com/x.js'), true);
  assert.equal(isExternalReference('assets/app.js'), false);
  assert.equal(isExternalReference('/assets/app.js'), false);
});

test('stripUrlSuffix retire la query string et le hash', () => {
  assert.equal(stripUrlSuffix('app.js?v=2#top'), 'app.js');
  assert.equal(stripUrlSuffix('style.css'), 'style.css');
});
