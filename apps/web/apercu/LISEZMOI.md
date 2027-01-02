# Copies privées des univers

Une page seule, sans serveur ni base : le vrai écran de jeu, le vrai moteur de règles (`@p2/pedagogy`), la vraie correction,
et de vrais exercices du CM2 de toutes les matières, tirés à la construction. Élèves inventés, rien n'est enregistré.
Ce qui est remplacé : les actions du serveur (`outils/arbitre.ts`), la navigation (`outils/liens.tsx`).

    npx tsx apps/web/apercu/construit.mts <univers> <dossier de sortie>

Un univers a son dossier : `copie.json` (titre, texte, dossier 3D) et `page.tsx` (ses moteurs, son seuil, sa page de partie).
Adresse : `?mode=` ouvre un jeu, `?graine=` refait la même partie, `?semaine=`, `?variante=`, `?hp=5` ou `?round=5` partent près de la
fin, `?direct=1` réussit sans question, `?direct=0` rate, `?qcm` ne tire que des choix multiples.

Rien de ce dossier n'est lu par le site.
