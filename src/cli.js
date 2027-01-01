#!/usr/bin/env node
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { analyzeLocal, analyzeUrl } from './analyze.js';
import { formatConsole, formatGrams, renderBadge, renderHtmlReport, toJson } from './report.js';

const VERSION = '0.1.0';

const HELP = `Pageverte — mesure d'empreinte carbone de sites web (gratuit, open source, zéro dépendance).

Usage :
  pageverte analyze <cible> [options]   Cible : dossier, fichier HTML ou URL (http/https)
  pageverte help                        Affiche cette aide
  pageverte --version                   Affiche la version

Options :
  --json                  Sortie JSON sur stdout
  --html <fichier>        Écrit un rapport HTML autonome
  --badge <fichier>       Écrit un badge SVG (style shields.io)
  --budget <grammes>      Code de sortie 1 si le budget CO2e par vue est dépassé
  --carbon-intensity <g>  Intensité carbone de l'électricité (gCO2e/kWh, défaut 450)
  --max-resources <n>     Nombre maximal de ressources analysées (défaut 40)
  --help                  Affiche cette aide

Codes de sortie : 0 succès, 1 erreur d'analyse ou budget dépassé, 2 usage invalide.
`;

function parseNumber(value, flag) {
  if (value === undefined) return { error: `Option ${flag} : valeur manquante.` };
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return { error: `Option ${flag} : valeur invalide (${value}).` };
  return { value: parsed };
}

export async function main(argv, io = {}) {
  const out = io.stdout || ((text) => process.stdout.write(text));
  const err = io.stderr || ((text) => process.stderr.write(text));
  const args = [...argv];
  const command = args.shift();

  if (!command || command === 'help' || command === '--help' || command === '-h') {
    out(`${HELP}\n`);
    return 0;
  }
  if (command === '--version' || command === '-v') {
    out(`${VERSION}\n`);
    return 0;
  }
  if (command !== 'analyze') {
    err(`Commande inconnue : ${command}\n\n${HELP}`);
    return 2;
  }

  const target = args.shift();
  if (!target) {
    err('Usage : pageverte analyze <cible> [options]\n');
    return 2;
  }

  const options = {};
  const files = { html: null, badge: null };
  let budget = null;
  let json = false;

  while (args.length > 0) {
    const arg = args.shift();
    if (arg === '--json') {
      json = true;
    } else if (arg === '--html' || arg === '--badge') {
      const value = args.shift();
      if (!value) {
        err(`Option ${arg} : fichier manquant.\n`);
        return 2;
      }
      files[arg.slice(2)] = value;
    } else if (arg === '--budget' || arg === '--carbon-intensity' || arg === '--max-resources') {
      const parsed = parseNumber(args.shift(), arg);
      if (parsed.error) {
        err(`${parsed.error}\n`);
        return 2;
      }
      if (arg === '--budget') budget = parsed.value;
      if (arg === '--carbon-intensity') options.carbonIntensity = parsed.value;
      if (arg === '--max-resources') options.maxResources = parsed.value;
    } else if (arg === '--help' || arg === '-h') {
      out(`${HELP}\n`);
      return 0;
    } else {
      err(`Option inconnue : ${arg}\n`);
      return 2;
    }
  }

  let result;
  try {
    result = /^https?:\/\//i.test(target)
      ? await analyzeUrl(target, options)
      : await analyzeLocal(target, options);
  } catch (error) {
    err(`Erreur : ${error.message}\n`);
    return 1;
  }

  const notify = json ? err : out;
  if (json) {
    out(`${toJson(result)}\n`);
  } else {
    out(`${formatConsole(result)}\n`);
  }

  try {
    if (files.html) {
      await fs.writeFile(files.html, renderHtmlReport(result), 'utf8');
      notify(`Rapport HTML écrit : ${files.html}\n`);
    }
    if (files.badge) {
      await fs.writeFile(files.badge, renderBadge(result), 'utf8');
      notify(`Badge SVG écrit : ${files.badge}\n`);
    }
  } catch (error) {
    err(`Erreur : impossible d'écrire le fichier (${error.message}).\n`);
    return 1;
  }

  if (budget !== null && result.co2.grams > budget) {
    err(`Budget dépassé : ${formatGrams(result.co2.grams)} CO2e / vue > budget ${formatGrams(budget)}.\n`);
    return 1;
  }

  return 0;
}

const isDirect = process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirect) {
  main(process.argv.slice(2))
    .then((code) => {
      process.exitCode = code;
    })
    .catch((error) => {
      process.stderr.write(`Erreur inattendue : ${error.message}\n`);
      process.exitCode = 1;
    });
}
