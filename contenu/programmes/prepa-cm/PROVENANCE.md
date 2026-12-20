# Programmes repris de Prépa CM

- Dépôt : `M12K-dot/prepa-cm`, branche `main`, commit `ddac740`, lu le 2026-12-18 (dépôt non modifié).
- `syllabus/` : les 156 fichiers de `content/syllabus/` à ce commit, copiés sans modification : enseignement général
  (CM2 → Terminale, Form 3 → Upper Sixth), enseignement technique (CAP, Probatoire et Bac techniques, BT), BTS et concours.
- `sources/sources.json` : les 68 sources citées par ces programmes, reprises telles quelles de `content/sources/*.json`.
- Les programmes ajoutés à Prépa CM après `ddac740` ne sont pas repris : ils n'ont pas été validés.

## Statut

Aucun de ces programmes n'est un texte officiel (`"official": false`). Maek les a vérifiés lui-même et a demandé de les
traiter comme validés. En base, ils portent donc le statut `OWNER_VALIDATED`, distinct de `VERIFIED` (lu dans un texte officiel).

Ils entrent en base **en relecture**, puis `npm -w @p2/db run programmes:publish -- --email <relecteur>` les publie :
l'approbation d'un compte relecteur est enregistrée pour chacun (la base refuse toute publication sans elle). Un fichier
modifié repasse en relecture.

Les leçons de Prépa CM (`content/lessons/`, au statut `TO_CHECK`) ne sont pas reprises.

## Rattachement

Le rattachement de chaque programme (et, au besoin, de chaque chapitre) à une classe, une série et une matière de P2 est
écrit à la main dans `packages/db/prisma/referentiel/programmes-prepa-cm.ts`. Les programmes techniques, BTS et concours
vont dans trois programmes d'enseignement créés pour eux (`CM-TECH`, `CM-BTS`, `CM-CONCOURS`, dans `cameroun.ts`), sans
série ni filière, et non proposés à l'inscription tant que P2 n'a pas de parcours pour ces élèves.

Le chargement se fait avec `npm run -s seed` (dans `packages/db`), après le référentiel.
