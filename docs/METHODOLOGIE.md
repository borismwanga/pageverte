# Méthodologie de calcul

Pageverte utilise un modèle simplifié et transparent, calibré sur des ordres de grandeur publics (travaux Green Algorithms, Website Carbon, publications ADEME sur le numérique responsable). Les constantes sont **indicatives** et modifiables dans `src/config.js` ; l'intensité carbone est adjustable via `--carbon-intensity`.

## Formule

- Énergie de transfert (kWh) = octets transférés / 10^9 × 0,12
- Énergie des requêtes (kWh) = nombre de requêtes × 0,00005
- CO2e (g) = énergie totale (kWh) × intensité carbone (gCO2e/kWh, défaut 450)

Une ressource locale = une requête. Le document HTML compte comme une ressource.

## Notes de sobriété

| Note | CO2e par vue |
| --- | --- |
| A+ | ≤ 0,1 g |
| A | ≤ 0,25 g |
| A- | ≤ 0,4 g |
| B | ≤ 0,75 g |
| C | ≤ 1,5 g |
| D | ≤ 3 g |
| E | ≤ 6 g |
| F | > 6 g |

## Limites connues (v1)

- Les `srcset`, les `url()` dans le CSS et les ressources injectées en JavaScript ne sont pas analysés.
- Les ressources d'origines externes ne sont pas téléchargées ni comptées (mode local : non résolues ; mode URL : listées mais non analysées).
- Pas d'exécution de JavaScript : la page est analysée telle que servie.
- Valeurs indicatives : à calibrer avant tout usage contractuel ou comparatif strict.
