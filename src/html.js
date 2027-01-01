const IGNORED_PREFIXES = ['#', 'data:', 'mailto:', 'tel:', 'javascript:'];

export function extractReferences(html) {
  const references = new Set();
  const pattern = /(?:src|href)\s*=\s*["']([^"']+)["']/gi;
  let match;
  while ((match = pattern.exec(html)) !== null) {
    const value = match[1].trim();
    if (!value) continue;
    const lower = value.toLowerCase();
    if (IGNORED_PREFIXES.some((prefix) => lower.startsWith(prefix))) continue;
    references.add(value);
  }
  return [...references];
}

export function isExternalReference(reference) {
  return /^(https?:)?\/\//i.test(reference) || /^[a-z][a-z0-9+.-]*:/i.test(reference);
}

export function stripUrlSuffix(reference) {
  return reference.split(/[?#]/, 1)[0];
}
