import test from 'node:test';
import assert from 'node:assert/strict';
import { computeCo2, gradeFor } from '../src/carbon.js';

test('computeCo2 convertit les octets en grammes de CO2e', () => {
  const result = computeCo2({ totalBytes: 1e9, requestCount: 0 });
  assert.ok(Math.abs(result.kwh - 0.12) < 1e-9);
  assert.ok(Math.abs(result.grams - 54) < 1e-6);
});

test("computeCo2 compte l'énergie par requête", () => {
  const result = computeCo2({ totalBytes: 0, requestCount: 20000 });
  assert.ok(Math.abs(result.kwh - 1) < 1e-9);
  assert.ok(Math.abs(result.grams - 450) < 1e-6);
});

test('computeCo2 respecte une intensité carbone personnalisée', () => {
  const result = computeCo2({ totalBytes: 1e9, requestCount: 0, carbonIntensity: 100 });
  assert.ok(Math.abs(result.grams - 12) < 1e-6);
});

test('gradeFor suit les seuils configurés', () => {
  assert.equal(gradeFor(0.05), 'A+');
  assert.equal(gradeFor(0.1), 'A+');
  assert.equal(gradeFor(0.1001), 'A');
  assert.equal(gradeFor(0.25), 'A');
  assert.equal(gradeFor(0.2501), 'A-');
  assert.equal(gradeFor(0.75), 'B');
  assert.equal(gradeFor(1.5), 'C');
  assert.equal(gradeFor(3), 'D');
  assert.equal(gradeFor(6), 'E');
  assert.equal(gradeFor(6.1), 'F');
  assert.equal(gradeFor(100), 'F');
});
