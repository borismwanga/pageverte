export function formatBytes(bytes) {
  if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(2).replace('.', ',')} Mo`;
  if (bytes >= 1e3) return `${(bytes / 1e3).toFixed(1).replace('.', ',')} Ko`;
  return `${bytes} o`;
}

export function formatGrams(grams) {
  if (grams > 0 && grams < 0.01) return `${grams.toExponential(1).replace('.', ',')} g`;
  if (grams >= 100) return `${grams.toFixed(0)} g`;
  if (grams >= 10) return `${grams.toFixed(1).replace('.', ',')} g`;
  return `${grams.toFixed(2).replace('.', ',')} g`;
}

export function formatKwh(kwh) {
  return `${kwh.toFixed(5).replace('.', ',')} kWh`;
}

export function formatConsole(result) {
  const lines = [];
  lines.push('Pageverte — rapport de sobriété du web');
  lines.push(`Cible : ${result.target}`);
  lines.push(`Page  : ${result.entry}`);
  lines.push('');
  lines.push(`Note   : ${result.grade} — ${formatGrams(result.co2.grams)} CO2e par vue`);
  lines.push(`Poids  : ${formatBytes(result.totalBytes)} · ${result.requestCount} requête(s)`);
  lines.push(`Énergie: ${formatKwh(result.co2.kwh)} (intensité carbone ${result.carbonIntensity} gCO2e/kWh)`);
  lines.push('');
  const top = [...result.resources].sort((a, b) => b.bytes - a.bytes).slice(0, 5);
  lines.push('Top ressources :');
  for (const resource of top) {
    lines.push(`  ${formatBytes(resource.bytes).padStart(10)}  ${resource.type.padEnd(8)} ${resource.path}`);
  }
  if (result.missing.length > 0) {
    lines.push('');
    lines.push('Références cassées :');
    for (const reference of result.missing) lines.push(`  - ${reference}`);
  }
  if (result.external.length > 0) {
    lines.push('');
    lines.push(`${result.external.length} ressource(s) externe(s) non analysée(s) (mode ${result.mode}).`);
  }
  if (result.truncated) {
    lines.push('');
    lines.push('Limite de ressources atteinte : analyse partielle.');
  }
  return lines.join('\n');
}

export function toJson(result) {
  return JSON.stringify(result, null, 2);
}

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderHtmlReport(result) {
  const rows = [...result.resources]
    .sort((a, b) => b.bytes - a.bytes)
    .map((resource) => `      <tr><td>${escapeHtml(resource.path)}</td><td>${escapeHtml(resource.type)}</td><td>${formatBytes(resource.bytes)}</td></tr>`)
    .join('\n');
  const missing = result.missing.length > 0
    ? `    <h2>Références cassées</h2>\n    <ul>${result.missing.map((reference) => `      <li>${escapeHtml(reference)}</li>`).join('\n')}</ul>`
    : '';
  const external = result.external.length > 0
    ? `    <p>${result.external.length} ressource(s) externe(s) non analysée(s) (mode ${escapeHtml(result.mode)}).</p>`
    : '';
  const truncated = result.truncated ? '    <p>Limite de ressources atteinte : analyse partielle.</p>\n' : '';
  return `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Pageverte — ${escapeHtml(result.target)}</title>
    <style>
      body { font-family: system-ui, sans-serif; margin: 2rem auto; max-width: 52rem; padding: 0 1rem; color: #1c2b21; }
      h1 { color: #2e7d32; }
      .note { font-size: 2.4rem; font-weight: 700; }
      table { border-collapse: collapse; width: 100%; margin-top: 1rem; }
      th, td { text-align: left; padding: .4rem .6rem; border-bottom: 1px solid #dfe7e0; }
      footer { margin-top: 2rem; font-size: .85rem; color: #5c6b60; }
    </style>
  </head>
  <body>
    <h1>Pageverte</h1>
    <p>Cible : ${escapeHtml(result.target)}<br>Page : ${escapeHtml(result.entry)}</p>
    <p class="note">Note ${escapeHtml(result.grade)} — ${formatGrams(result.co2.grams)} CO2e par vue</p>
    <p>Poids : ${formatBytes(result.totalBytes)} · ${result.requestCount} requête(s) · Énergie : ${formatKwh(result.co2.kwh)} (intensité carbone ${result.carbonIntensity} gCO2e/kWh)</p>
${truncated}${missing}
    <h2>Ressources</h2>
    <table>
      <thead><tr><th>Chemin</th><th>Type</th><th>Poids</th></tr></thead>
      <tbody>
${rows}
      </tbody>
    </table>
${external}
    <footer>Rapport généré localement par Pageverte (gratuit, open source, sans télémétrie). Modèle simplifié — voir la documentation méthodologique.</footer>
  </body>
</html>
`;
}

function gradeColor(grade) {
  const colors = {
    'A+': '#4c1',
    A: '#4c1',
    'A-': '#4c1',
    B: '#97ca00',
    C: '#dfb317',
    D: '#fe7d37',
    E: '#e05d44',
    F: '#e05d44',
  };
  return colors[grade] || '#9f9f9f';
}

export function renderBadge(result) {
  const label = 'co2';
  const value = `${result.grade} · ${formatGrams(result.co2.grams)}`;
  const labelWidth = 34;
  const valueWidth = Math.max(40, Math.round(value.length * 6.4) + 12);
  const totalWidth = labelWidth + valueWidth;
  const color = gradeColor(result.grade);
  const safeValue = escapeHtml(value);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="20" role="img" aria-label="co2: ${safeValue}">
  <title>co2: ${safeValue}</title>
  <linearGradient id="s" x2="0" y2="100%"><stop offset="0" stop-color="#bbb" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient>
  <clipPath id="r"><rect width="${totalWidth}" height="20" rx="3" fill="#fff"/></clipPath>
  <g clip-path="url(#r)"><rect width="${labelWidth}" height="20" fill="#555"/><rect x="${labelWidth}" width="${valueWidth}" height="20" fill="${color}"/></g>
  <g fill="#fff" text-anchor="start" font-family="Verdana,DejaVu Sans,sans-serif" font-size="11">
    <text x="6" y="15" fill="#010101" fill-opacity=".3">${label}</text>
    <text x="${labelWidth + 6}" y="15" fill="#010101" fill-opacity=".3">${safeValue}</text>
    <text x="5" y="14">${label}</text>
    <text x="${labelWidth + 5}" y="14">${safeValue}</text>
  </g>
</svg>`;
}
