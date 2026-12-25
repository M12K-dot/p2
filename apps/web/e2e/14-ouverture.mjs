// Classes techniques, BTS et concours : inscription par le formulaire, puis tout ce que l'élève y trouve.
import { check, C, done, gamePages, get, post, q, signup, state, text } from "./lib.mjs";

const levels = state().ouverture, vide = levels.find((l) => l.code === "CONCOURS_LICENCE"), ouvertes = levels.filter((l) => l !== vide);
let r = await get("/inscription?profil=eleve"), h = text(r.html);
const titres = [...h.matchAll(/<optgroup label="([^"]*)"/g)].map((m) => m[1]);
check("cinq programmes, chacun son titre", titres.length === 5 && new Set(titres).size === 5 && titres[0] === "Sous-système francophone", titres.join(" | "));
check("les huit classes sont proposées", ouvertes.length === 8 && ouvertes.every((l) => h.includes(`<option value="${l.id}">${l.name}</option>`)));
const classe = (code) => r.html.replace(/\\"/g, '"').split(`{"id":"${ouvertes.find((l) => l.code === code).id}"`)[1]?.split('"trackLabel"')[0] ?? "";
check("les matières de chaque classe partent avec le formulaire", classe("BTS_1").includes('"Physique"') && classe("BTS_1").includes('"Chimie"') && !classe("BTS_1").includes("Mathématiques") && classe("CAP").includes("Mathématiques"), classe("BTS_1").slice(0, 160));
check("la classe vide n'est pas proposée", !h.includes(vide.id) && !h.includes(vide.name));
r = await signup("vide", "eleve", { username: "ouv.vide", displayName: "Awa", password: "maths2026x", levelId: vide.id });
check("la classe vide refuse une inscription forcée", r.status === 200 && !C.vide && text(r.html).includes("Classe inconnue"), String(r.status));
h = text((await get("/")).html);
check("accueil : les huit classes annoncées, pas la vide", ouvertes.every((l) => h.includes(`>${l.name}</li>`)) && !h.includes(vide.name));

const rows = await q("select g.code, l.code as level from games g join chapters c on c.id = g.chapter_id join academic_levels l on l.id = c.academic_level_id where g.status = 'PUBLISHED' and c.status = 'PUBLISHED'");
const levelOf = new Map(rows.map((x) => [x.code, x.level]));
const seen = await Promise.all(ouvertes.map(async (l) => {
  const who = `ouv.${l.code.toLowerCase().replace(/_/g, "")}`, out = [], say = (n, ok, d) => out.push([`${l.name} : ${n}`, ok, d]);
  const s = await signup(who, "eleve", { username: who, displayName: "Awa", password: "maths2026x", levelId: l.id });
  say("inscription sans série", s.status === 303 && Boolean(C[who]), `${s.status} ${s.loc}`);
  const home = await get("/eleve", who); say("tableau de bord", home.status === 200 && text(home.html).includes(l.name), String(home.status));
  const lessons = await q("select c.slug, x.slug as lesson, x.title from lessons x join chapters c on c.id = x.chapter_id join academic_levels l on l.id = c.academic_level_id where l.code = $1", [l.code]);
  const chapters = [...new Set(lessons.map((x) => x.slug))];
  say(`ses ${chapters.length} chapitres sur le tableau de bord`, chapters.every((c) => home.html.includes(`/eleve/chapitre/${c}"`)));
  // chaque fiche : titre et exemple résolu ; une leçon s'ouvre après la précédente, on les marque donc toutes faites
  await q("insert into lesson_progress (id, student_id, lesson_id, status, completed_at, updated_at) select gen_random_uuid(), s.user_id, x.id, 'COMPLETED', now(), now() from students s join users u on u.id = s.user_id join chapters c on c.academic_level_id = s.academic_level_id join lessons x on x.chapter_id = c.id where u.username = $1 on conflict do nothing", [who]);
  let ok = 0; const bad = [];
  for (const x of lessons) { const p = await get(`/eleve/chapitre/${x.slug}/lecon/${x.lesson}`, who), t = text(p.html); if (p.status === 200 && t.includes(x.title) && t.includes("Exemple")) ok++; else bad.push(`${x.slug}/${x.lesson} ${p.status} ${p.loc}`); }
  say(`${lessons.length} fiches de leçon affichées`, ok === lessons.length, bad.slice(0, 4).join(", "));
  const { of } = await gamePages(who), codes = Object.keys(of), total = rows.filter((x) => x.level === l.code && !/-boss/.test(x.code)).length; // un boss reste fermé au départ
  say(`ses ${total} jeux rangés, aucun d'une autre classe`, codes.filter((c) => !/-boss/.test(c)).length === total && codes.every((c) => levelOf.get(c) === l.code), `${codes.length}/${total}`);
  let opened = 0, tried = 0; const shut = [];
  for (const c of codes) {
    if (/-boss/.test(c)) continue;
    tried++;
    const o = await post(of[c], who, (f) => f.includes(`value="${c}"`), { level: "1" }), p = o.status === 303 ? await get(o.loc, who) : { status: 0, html: "" };
    if (p.status === 200 && !/\\?"(expected|why|pit|tol|checks|also|answerSpec|seed)\\?":/.test(p.html)) opened++; else shut.push(`${c} ${o.status} ${p.status}`);
  }
  say(`${tried} jeux ouverts un par un, sans la réponse dans la page`, opened === tried, shut.slice(0, 4).join(", "));
  for (const p of ["/eleve/memo", "/eleve/recompenses", "/eleve/classement", "/eleve/classes"]) { const x = await get(p, who); say(p, x.status === 200, String(x.status)); }
  const autre = await get("/eleve/chapitre/jeux-problemes", who); say("chapitre d'une autre classe introuvable", autre.status === 404, String(autre.status));
  return out;
}));
for (const [n, ok, d] of seen.flat()) check(n, ok, d);
await done("14 ouverture");
