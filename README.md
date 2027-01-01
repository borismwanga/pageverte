# Pageverte

**Le web sobre se mesure.**

Pageverte est un outil open source, gratuit et sans dépendance qui mesure l'empreinte carbone d'un site web — en local ou via URL — et aide à la réduire avec des budgets bloquants en CI.

- Gratuit à vie pour les particuliers et l'open source.
- Zéro dépendance, zéro télémétrie : l'analyse se fait en local.
- Sorties multiples : console, JSON, rapport HTML autonome, badge SVG.
- Budget CO2e par vue avec code de sortie pour bloquer une CI.

## Installation

Prérequis : Node.js ≥ 18. Aucune dépendance à installer.

```bash
git clone <votre-depot> pageverte && cd pageverte
npm link    # expose la commande `pageverte`
# ou sans installation :
node src/cli.js analyze ./mon-site
```

La publication sur npm est une étape prévue (voir `docs/MODELE_ECONOMIQUE.md`).

## Utilisation

```bash
pageverte analyze ./mon-site                # dossier (index.html) ou fichier HTML
pageverte analyze https://example.com       # URL : page + ressources de même origine
pageverte analyze ./mon-site --json         # sortie machine
pageverte analyze ./mon-site --html rapport.html --badge badge.svg
pageverte analyze ./mon-site --budget 0.5   # exit 1 si > 0,5 g CO2e par vue
```

Codes de sortie : `0` succès · `1` erreur d'analyse ou budget dépassé · `2` usage invalide.

### Exemple (site de démo fourni dans `examples/site-demo`)

```text
Pageverte — rapport de sobriété du web
Cible : examples/site-demo
Page  : index.html

Note   : A+ — 0,09 g CO2e par vue
Poids  : 1,3 Ko · 4 requête(s)
Énergie: 0,00020 kWh (intensité carbone 450 gCO2e/kWh)

Top ressources :
       730 o  document index.html
       273 o  css      assets/style.css
       226 o  image    assets/logo.svg
        41 o  script   assets/app.js

1 ressource(s) externe(s) non analysée(s) (mode local).
```

## GitHub Action

```yaml
- uses: <votre-compte>/pageverte@main
  with:
    path: ./dist
    budget: 0.5
    badge: docs/badge.svg
```

Le fichier `action.yml` est fourni ; la publication sur le marketplace se fait depuis le dépôt.

## Documentation

- `docs/METHODOLOGIE.md` — modèle de calcul, constantes, limites.
- `docs/MODELE_ECONOMIQUE.md` — gratuité pour les utilisateurs, revenus via les organisations.
- `docs/DECISIONS.md` — idées explorées et arbitrage.

## Feuille de route

- Analyse des `srcset` et des `url()` dans le CSS.
- Fichier de configuration `.pagevertrc`.
- Monitoring multi-sites planifié (couche organisations, voir modèle économique).
- API HTTP self-hostable.

## Confidentialité

Aucune télémétrie, aucun cookie, aucune donnée envoyée : le CLI analyse vos fichiers localement.

## Licence

MIT — voir `LICENSE`.
