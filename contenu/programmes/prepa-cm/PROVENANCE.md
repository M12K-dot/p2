# Programmes repris de Prépa CM

- Dépôt : `M12K-dot/prepa-cm`, branche `main`, commit `ddac740`, lu le 2026-12-18 (clone en lecture seule, dépôt non modifié).
- `syllabus/` : 96 fichiers de `content/syllabus/`, copiés sans modification. Ce sont ceux qui relèvent du CM2 à la Terminale (francophone) et de Form 3 à Upper Sixth (anglophone).
- `sources/sources.json` : les 42 sources citées par ces 96 programmes, reprises telles quelles de `content/sources/*.json`.
- Les 60 autres programmes du dépôt (enseignement technique, BTS, concours) ne sont pas repris ; la raison de chacun est dans `packages/db/prisma/referentiel/programmes-prepa-cm.ts`.

## Statut

Aucun de ces programmes n'est un texte officiel (`"official": false`). Maek les a vérifiés lui-même et a demandé de les traiter comme validés. En base, ils portent donc le statut `OWNER_VALIDATED`, distinct de `VERIFIED` (lu dans un texte officiel).

Ils entrent en base **en relecture**. Un programme n'est publié qu'après l'approbation d'un relecteur, et un fichier modifié repasse en relecture.

Les leçons de Prépa CM (`content/lessons/`, au statut `TO_CHECK`) ne sont pas reprises.

## Rattachement

Le rattachement de chaque programme (et, au besoin, de chaque chapitre) à une classe, une série et une matière de P2 est écrit à la main dans `programmes-prepa-cm.ts`.

Le chargement se fait avec `npm run -s seed` (dans `packages/db`), après le référentiel.
