import { promises as fs } from 'node:fs';
import path from 'node:path';
import { computeCo2, gradeFor } from './carbon.js';
import { DEFAULTS } from './config.js';
import { extractReferences, isExternalReference, stripUrlSuffix } from './html.js';

const TYPE_BY_EXTENSION = {
  '.css': 'css',
  '.js': 'script',
  '.mjs': 'script',
  '.svg': 'image',
  '.png': 'image',
  '.jpg': 'image',
  '.jpeg': 'image',
  '.webp': 'image',
  '.gif': 'image',
  '.ico': 'image',
  '.woff': 'font',
  '.woff2': 'font',
  '.ttf': 'font',
  '.html': 'document',
  '.htm': 'document',
};

function typeFor(filePath) {
  return TYPE_BY_EXTENSION[path.extname(filePath).toLowerCase()] || 'other';
}

async function statIfFile(target) {
  try {
    const stats = await fs.stat(target);
    return stats.isFile() ? stats : null;
  } catch {
    return null;
  }
}

function finalize({ target, mode, entry, resources, missing, external, truncated, options }) {
  const totalBytes = resources.reduce((sum, resource) => sum + resource.bytes, 0);
  const requestCount = resources.length;
  const carbonIntensity = options.carbonIntensity ?? DEFAULTS.carbonIntensity;
  const co2 = computeCo2({ totalBytes, requestCount, carbonIntensity });
  return {
    target,
    mode,
    entry,
    resources,
    missing,
    external,
    truncated,
    totalBytes,
    requestCount,
    carbonIntensity,
    co2,
    grade: gradeFor(co2.grams),
  };
}

export async function analyzeLocal(target, options = {}) {
  const maxResources = options.maxResources ?? DEFAULTS.maxResources;
  let stats;
  try {
    stats = await fs.stat(target);
  } catch {
    throw new Error(`Cible introuvable : ${target}`);
  }

  let baseDir;
  let entryPath;
  if (stats.isDirectory()) {
    baseDir = path.resolve(target);
    const indexPath = path.join(baseDir, 'index.html');
    if (await statIfFile(indexPath)) {
      entryPath = indexPath;
    } else {
      const candidates = (await fs.readdir(baseDir)).filter((file) => file.endsWith('.html')).sort();
      if (candidates.length === 0) {
        throw new Error(`Aucun fichier HTML à la racine de ${target}`);
      }
      entryPath = path.join(baseDir, candidates[0]);
    }
  } else if (stats.isFile()) {
    entryPath = path.resolve(target);
    baseDir = path.dirname(entryPath);
  } else {
    throw new Error(`Cible non supportée : ${target}`);
  }

  const html = await fs.readFile(entryPath, 'utf8');
  const entryName = path.relative(baseDir, entryPath) || path.basename(entryPath);
  const resources = [{ path: entryName, type: 'document', bytes: Buffer.byteLength(html, 'utf8') }];
  const missing = [];
  const external = [];
  let truncated = false;

  for (const reference of extractReferences(html)) {
    if (isExternalReference(reference)) {
      external.push(reference);
      continue;
    }
    const clean = stripUrlSuffix(reference);
    if (!clean) continue;
    const resolved = clean.startsWith('/')
      ? path.resolve(baseDir, `.${clean}`)
      : path.resolve(baseDir, clean);
    const resourceStats = await statIfFile(resolved);
    if (!resourceStats) {
      missing.push(reference);
      continue;
    }
    if (resources.length >= maxResources) {
      truncated = true;
      continue;
    }
    resources.push({
      path: path.relative(baseDir, resolved),
      type: typeFor(resolved),
      bytes: resourceStats.size,
    });
  }

  return finalize({ target, mode: 'local', entry: entryName, resources, missing, external, truncated, options });
}

export async function analyzeUrl(url, options = {}) {
  const maxResources = options.maxResources ?? DEFAULTS.maxResources;
  const response = await fetch(url, { redirect: 'follow' });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} pour ${url}`);
  }
  const html = await response.text();
  const finalUrl = response.url || url;
  const baseOrigin = new URL(finalUrl).origin;
  const resources = [{ path: finalUrl, type: 'document', bytes: Buffer.byteLength(html, 'utf8') }];
  const missing = [];
  const external = [];
  let truncated = false;

  for (const reference of extractReferences(html)) {
    const clean = stripUrlSuffix(reference);
    if (!clean) continue;
    let resourceUrl;
    try {
      resourceUrl = new URL(clean, finalUrl);
    } catch {
      missing.push(reference);
      continue;
    }
    if (resourceUrl.protocol !== 'http:' && resourceUrl.protocol !== 'https:') {
      external.push(reference);
      continue;
    }
    if (resourceUrl.origin !== baseOrigin) {
      external.push(reference);
      continue;
    }
    if (resources.length >= maxResources) {
      truncated = true;
      continue;
    }
    try {
      const resourceResponse = await fetch(resourceUrl);
      if (!resourceResponse.ok) {
        missing.push(reference);
        continue;
      }
      const buffer = await resourceResponse.arrayBuffer();
      resources.push({
        path: resourceUrl.pathname,
        type: typeFor(resourceUrl.pathname),
        bytes: buffer.byteLength,
      });
    } catch {
      missing.push(reference);
    }
  }

  return finalize({ target: url, mode: 'url', entry: finalUrl, resources, missing, external, truncated, options });
}
