/** Oracles des situations, lot 2 : chaque réponse est recalculée à partir du seul texte anglais. */
import { only, type Oracle } from "./arcade-oracle";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
/** Nombre écrit à l'anglaise : 12,500 ou −3.5. */
const nb = (s: string) => Number(s.replace(/,/g, "").replace(/−/g, "-"));
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const r100 = (x: number) => Math.round(x / 100) * 100;
const mins = (s: string) => { const [h, m] = s.split(":").map(Number) as [number, number]; return 60 * h + m; };
const clock = (x: number) => { const t = ((x % 1440) + 1440) % 1440; return [Math.floor(t / 60), t % 60]; };
const hcf = (a: number, b: number): number => (b ? hcf(b, a % b) : a);
const low = (a: number, b: number) => { const g = hcf(a, b); return [a / g, b / g]; };
/** Prénom suivi d'une mesure : « Amina 12.4 s ». */
const named = (s: string, unit: string) => [...s.matchAll(new RegExp(`([A-Z][a-z]+) (\\d+(?:\\.\\d+)?) ${unit}\\b`, "g"))].map((m) => ({ n: m[1]!, v: Number(m[2]) }));
const permsOf = (ds: number[]): number[][] => (ds.length <= 1 ? [ds] : ds.flatMap((x, i) => permsOf(ds.filter((_, j) => j !== i)).map((p) => [x, ...p])));
const WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export const SITU_ORACLES_2: Record<string, Oracle> = {
  "situ-estimation": (i) => {
    const t = `${i.statement} ${i.question}`;
    let m: RegExpMatchArray | null;
    if (/Mfoundi market/.test(t)) {
      const ps = [...i.statement.matchAll(/for ([\d,]+) FCFA/g)].map((x) => nb(x[1]!)), est = sum(ps.map(r100));
      if ((m = /pays with a ([\d,]+) FCFA note/.exec(t))) return nb(m[1]!) - est;
      return /exact total/.test(t) ? [est, sum(ps)] : est;
    }
    if ((m = /brings ([\d,]+) bricks on each trip and makes (\d+) trips/.exec(t))) return Math.round(nb(m[1]!) / 1000) * 1000 * Math.round(Number(m[2]) / 10) * 10;
    if ((m = /counts ([\d,]+) bricks in the yard/.exec(t))) { const n = nb(m[1]!); return [Math.floor(n / 100) * 100, r100(n)]; }
    if ((m = /needs ([\d,]+) bricks, sold only in full pallets of 100/.exec(t))) { const n = nb(m[1]!), p = Math.ceil(n / 100); return [p, 100 * p - n]; }
    if ((m = /covers (\d+) km on each trip and makes (\d+) trips a week/.exec(t))) return r100(Number(m[1])) * Number(m[2]);
    if ((m = /must cover ([\d,]+) km in all, at about (\d+) km per day/.exec(t))) return r100(nb(m[1]!)) / r100(Number(m[2]));
    if ((m = /runs trips of (\d+) km, with (\d+) trips each month/.exec(t))) { const v = r100(Number(m[1])) * Math.round(Number(m[2]) / 10) * 10; return [v, 12 * v]; }
    if ((m = /a bag weighs ([\d.]+) kg/.exec(t))) return Math.round(Number(m[1]));
    if ((m = /weighs ([\d.]+) kg\. Round this mass to the nearest tenth/.exec(t))) return Math.round(Number(m[1]) * 10) / 10;
    if ((m = /three bags weigh ([\d.]+) kg, ([\d.]+) kg and ([\d.]+) kg/.exec(t))) { const xs = m.slice(1).map(Number); return [sum(xs.map(Math.round)), sum(xs)]; }
    return `situation inconnue : ${t}`;
  },

  "situ-decimaux-ranger": (i) => {
    const t = `${i.statement} ${i.question}`;
    let m: RegExpMatchArray | null;
    if (/100 m race/.test(t)) {
      const ps = named(i.statement, "s"), up = [...ps].sort((a, b) => a.v - b.v);
      if (/Who wins/.test(t)) return only(i, (l) => l === up[0]!.n);
      if (/Who comes second/.test(t)) return only(i, (l) => l === up[1]!.n);
      const R = Number(/record is ([\d.]+) s/.exec(t)![1]), x = /place does ([A-Z][a-z]+) finish/.exec(t)![1]!, vx = ps.find((p) => p.n === x)!.v;
      return [ps.filter((p) => p.v < R).length, ps.filter((p) => p.v < vx).length + 1];
    }
    if (/long jump/.test(t)) {
      const ps = named(i.statement, "m"), dn = [...ps].sort((a, b) => b.v - a.v);
      if (/Who wins/.test(t)) return only(i, (l) => l === dn[0]!.n);
      if (/Who finishes third/.test(t)) return only(i, (l) => l === dn[2]!.n);
      if (/exactly in second place/.test(t)) return only(i, (l) => { const v = Number(/([\d.]+) m/.exec(l)![1]); return v < dn[0]!.v && v > dn[1]!.v; });
    }
    if ((m = /marks the points A = ([\d.]+) and B = ([\d.]+)\./.exec(t))) {
      const a = Math.round(Number(m[1]) * 100), b = Math.round(Number(m[2]) * 100);
      if (/Which number lies between/.test(t)) return only(i, (l) => { const v = Math.round(Number(l) * 100); return v > a && v < b; });
      let one = 0; for (let k = a + 1; k < b; k++) if (k % 10 === 0 && k % 100 !== 0) one++;
      return /exactly one decimal place/.test(t) ? [one, b - a - 1] : b - a - 1;
    }
    if (/class photo/.test(t)) {
      const ps = named(i.statement, "m"), up = [...ps].sort((a, b) => a.v - b.v);
      if (/Who is the tallest/.test(t)) return only(i, (l) => l === up[up.length - 1]!.n);
      if (/middle of the line/.test(t)) return only(i, (l) => l === up[2]!.n);
      if ((m = /A new pupil, [A-Z][a-z]+, is ([\d.]+) m tall/.exec(t))) { const H = Number(m[1]); return ps.filter((p) => p.v < H).length + 1; }
    }
    return `situation inconnue : ${t}`;
  },

  "situ-numeration": (i) => {
    const t = `${i.statement} ${i.question}`;
    let m: RegExpMatchArray | null;
    if (/counts its money/.test(t)) return sum([...i.statement.matchAll(/(\d+) (?:bundles?|notes?|coins?) of ([\d,]+) FCFA/g)].map((x) => Number(x[1]) * nb(x[2]!)));
    if ((m = /must pay out ([\d,]+) FCFA/.exec(t))) { const N = nb(m[1]!); return [Math.floor(N / 1e6), Math.floor((N % 1e6) / 1e4), (N % 1e4) / 100]; }
    if (/towns have these populations/.test(t)) {
      const ts = [...i.statement.matchAll(/Town ([A-D]) ([\d,]+)/g)].map((x) => ({ n: `Town ${x[1]}`, v: nb(x[2]!) })), up = [...ts].sort((a, b) => a.v - b.v);
      return only(i, (l) => l === (/largest/.test(t) ? up[up.length - 1]! : up[0]!).n);
    }
    if ((m = /Town A has a population of ([\d,]+)\. The digit (\d) appears twice/.exec(t))) {
      const s = m[1]!.replace(/,/g, ""), D = m[2]!, p = s.indexOf(D), p2 = s.lastIndexOf(D);
      return [Number(D) * 10 ** (s.length - 1 - p), 10 ** (p2 - p)];
    }
    if ((m = /counter shows ([\d,]+) spectators/.exec(t))) {
      const N = nb(m[1]!); let k: RegExpMatchArray | null;
      if ((k = /(\d+) more spectators come in/.exec(t))) return N + Number(k[1]);
      if ((k = /for the counter to show ([\d,]+)/.exec(t))) return nb(k[1]!) - N;
      if ((k = /Then (\d+) groups of 1,000 and (\d+) groups of 100 come in/.exec(t))) { const M = N + 1000 * Number(k[1]) + 100 * Number(k[2]); return [M, Math.floor(M / 1e4) % 10]; }
    }
    if ((m = /uses the digits (.+), each exactly once/.exec(t))) {
      const ds = m[1]!.split(/, | and /).map(Number), all = permsOf(ds).filter((p) => p[0] !== 0).map((p) => Number(p.join("")));
      if (/largest possible/.test(t)) return Math.max(...all);
      if (/smallest possible/.test(t)) return Math.min(...all);
      if (/smallest even/.test(t)) return [Math.min(...all.filter((x) => x % 2 === 0)), Math.max(...all.filter((x) => x % 2 === 1))];
    }
    return `situation inconnue : ${t}`;
  },

  "situ-commerce": (i) => {
    const t = `${i.statement} ${i.question}`;
    let m: RegExpMatchArray | null;
    if ((m = /buys a basin of fish for ([\d,]+) FCFA and pays ([\d,]+) FCFA for ice\./.exec(t))) return nb(m[1]!) + nb(m[2]!);
    if ((m = /buys a basin of fish for ([\d,]+) FCFA, pays ([\d,]+) FCFA for ice and ([\d,]+) FCFA for the taxi.*a profit of ([\d,]+) FCFA/.exec(t))) return sum(m.slice(1).map(nb));
    if ((m = /buys (\d+) fish for ([\d,]+) FCFA in all and pays ([\d,]+) FCFA for ice\. (\d+) fish go bad.*sold for ([\d,]+) FCFA each/.exec(t))) {
      const [n, B, I, k, s] = m.slice(1).map(nb) as [number, number, number, number, number], V = (n - k) * s;
      return [V, V - B - I];
    }
    if ((m = /buys (\d+) m of cloth at ([\d,]+) FCFA per metre and ([\d,]+) FCFA of thread and buttons to sew one dress, sold for ([\d,]+) FCFA/.exec(t))) { const [l, p, f, S] = m.slice(1).map(nb) as [number, number, number, number]; return S - l * p - f; }
    if ((m = /buys (\d+) m of cloth at ([\d,]+) FCFA per metre to sew (\d+) dresses, and spends ([\d,]+) FCFA on thread and buttons for each dress/.exec(t))) {
      const [L, p, k, f] = m.slice(1).map(nb) as [number, number, number, number], cost = L * p + k * f; let x: RegExpMatchArray | null;
      if ((x = /Each dress is sold for ([\d,]+) FCFA/.exec(t))) return k * nb(x[1]!) - cost;
      if ((x = /total profit of ([\d,]+) FCFA/.exec(t))) return (cost + nb(x[1]!)) / k;
    }
    if ((m = /buys a used motorbike for ([\d,]+) FCFA and later sells it for ([\d,]+) FCFA/.exec(t))) return nb(m[1]!) - nb(m[2]!);
    if ((m = /repairs a used motorbike for ([\d,]+) FCFA and sells it for ([\d,]+) FCFA, making a loss of ([\d,]+) FCFA/.exec(t))) return nb(m[2]!) + nb(m[3]!) - nb(m[1]!);
    if ((m = /buys a used motorbike for ([\d,]+) FCFA, spends ([\d,]+) FCFA on repairs and sells it for ([\d,]+) FCFA/.exec(t))) {
      const g = nb(m[3]!) - nb(m[1]!) - nb(m[2]!);
      return only(i, (l) => { const p = /A profit of ([\d,]+)/.exec(l), q = /A loss of ([\d,]+)/.exec(l); return (p ? nb(p[1]!) : q ? -nb(q[1]!) : 0) === g; });
    }
    if ((m = /buys a crate of 12 bottles of juice for ([\d,]+) FCFA, transport included, and sells each bottle for ([\d,]+) FCFA/.exec(t))) return 12 * nb(m[2]!) - nb(m[1]!);
    if ((m = /buys (\d+) crates of 12 bottles at ([\d,]+) FCFA per crate and pays ([\d,]+) FCFA for transport in all\. Each bottle is sold for ([\d,]+) FCFA/.exec(t))) { const [n, P, T, s] = m.slice(1).map(nb) as [number, number, number, number]; return 12 * n * s - n * P - T; }
    if ((m = /buys a crate of 12 bottles of juice for ([\d,]+) FCFA and pays ([\d,]+) FCFA for transport\. Each bottle sells for ([\d,]+) FCFA/.exec(t))) { const [P, tr, s] = m.slice(1).map(nb) as [number, number, number]; return [Math.ceil((P + tr) / s), 12 * s - P - tr]; }
    return `situation inconnue : ${t}`;
  },

  "situ-duree": (i) => {
    const t = `${i.statement} ${i.question}`;
    let m: RegExpMatchArray | null;
    if ((m = /lessons start at (\d+:\d\d)\. Each lesson lasts (\d+) min/.exec(t))) {
      const S = mins(m[1]!), L = Number(m[2]); let x: RegExpMatchArray | null;
      if ((x = /must finish by (\d+:\d\d), with one break of (\d+) min/.exec(t))) { const free = mins(x[1]!) - S - Number(x[2]); return [Math.floor(free / L), free % L]; }
      const n = Number(/there are (\d+) lessons in a row/.exec(t)![1]), b = (x = /there is a break of (\d+) min/.exec(t)) ? Number(x[1]) : 0;
      return clock(S + n * L + b);
    }
    if ((m = /each match lasts (\d+) min and the teams play (\d+) matches/.exec(t))) { const T = Number(m[1]) * Number(m[2]); return [Math.floor(T / 60), T % 60]; }
    if ((m = /each of the (\d+) runners takes (\d+) min (\d+) s for one lap/.exec(t))) { const T = Number(m[1]) * (60 * Number(m[2]) + Number(m[3])); return [Math.floor(T / 60), T % 60]; }
    if ((m = /first match starts at (\d+:\d\d)\. There are (\d+) matches of (\d+) min.*a break of (\d+) min/.exec(t))) { const n = Number(m[2]); return clock(mins(m[1]!) + n * Number(m[3]) + (n - 1) * Number(m[4])); }
    if ((m = /leaves Yaounde at (\d+:\d\d) and reaches Ngaoundere at (\d+:\d\d) the next morning/.exec(t))) { const T = mins(m[2]!) + 1440 - mins(m[1]!); return /How many hours/.test(t) ? T / 60 : [Math.floor(T / 60), T % 60]; }
    if ((m = /should leave Yaounde at (\d+:\d\d)\. The journey takes (\d+) h (\d+) min, but the train leaves (\d+) min late/.exec(t))) return clock(mins(m[1]!) + 60 * Number(m[2]) + Number(m[3]) + Number(m[4]));
    if ((m = /chicks are sold (\d+) days after hatching/.exec(t))) { const D = Number(m[1]); return [Math.floor(D / 7), D % 7]; }
    if ((m = /solar lamp lasts (\d+) hours/.exec(t))) { const H = Number(m[1]); return [Math.floor(H / 24), H % 24]; }
    if ((m = /a vaccine every (\d+) days\. The first vaccine is on a ([A-Za-z]+)\..*vaccine number (\d+)/.exec(t))) {
      const day = WEEK[(WEEK.indexOf(m[2]!) + (Number(m[3]) - 1) * Number(m[1])) % 7];
      return only(i, (l) => l === day);
    }
    return `situation inconnue : ${t}`;
  },

  "situ-fraction-egales": (i) => {
    const t = `${i.statement} ${i.question}`;
    let m: RegExpMatchArray | null;
    if ((m = /divides a field into (\d+) equal plots and plants maize on (\d+) of them/.exec(t))) {
      const b = Number(m[1]), a = Number(m[2]); let x: RegExpMatchArray | null;
      if ((x = /identical field into (\d+) equal plots\./.exec(t))) return (Number(x[1]) * a) / b;
      if ((x = /plants (\d+) plots of maize/.exec(t))) return (Number(x[1]) * b) / a;
    }
    if ((m = /marked out of (\d+), Ngono scores (\d+)/.exec(t))) {
      const T = Number(m[1]), S = Number(m[2]);
      if (/same fraction/.test(t)) return only(i, (l) => { const x = /(\d+) out of (\d+)/.exec(l)!; return Number(x[1]) * T === Number(x[2]) * S; });
      return low(S, T);
    }
    if ((m = /reads for (\d+) minutes/.exec(t))) return low(Number(m[1]), 60);
    if ((m = /lasted (\d+)\/(\d+) of an hour/.exec(t))) return (60 * Number(m[1])) / Number(m[2]);
    if (/Three runners trained/.test(t)) {
      const run: Record<string, number> = {};
      for (const x of i.statement.matchAll(/([A-Z][a-z]+) for (\d+)\/(\d+) of an hour/g)) run[x[1]!] = (60 * Number(x[2])) / Number(x[3]);
      for (const x of i.statement.matchAll(/([A-Z][a-z]+) for (\d+) minutes/g)) run[x[1]!] = Number(x[2]);
      return only(i, (l) => { const [p, q] = l.split(" and ") as [string, string]; return run[p] !== undefined && run[p] === run[q]; });
    }
    if ((m = /multiplies the numerator and the denominator of (\d+)\/(\d+) by (\d+)/.exec(t))) return [Number(m[1]) * Number(m[3]), Number(m[2]) * Number(m[3])];
    if ((m = /divides the numerator and the denominator of (\d+)\/(\d+) by (\d+)/.exec(t))) return [Number(m[1]) / Number(m[3]), Number(m[2]) / Number(m[3])];
    if ((m = /([A-Z][a-z]+) writes (\d+)\/(\d+) = (\d+)\/(\d+) and ([A-Z][a-z]+) writes (\d+)\/(\d+) = (\d+)\/(\d+)/.exec(t))) {
      const v = m.slice(1).map((x) => (/^\d+$/.test(x) ? Number(x) : x)) as Any[];
      const ok1 = v[1] * v[4] === v[2] * v[3], ok2 = v[6] * v[9] === v[7] * v[8];
      const want = ok1 && ok2 ? "Both" : ok1 ? v[0] : ok2 ? v[5] : "Neither";
      return only(i, (l) => l === want);
    }
    if ((m = /equal to (\d+)\/(\d+) whose numerator and denominator add up to (\d+)/.exec(t))) { const a = Number(m[1]), b = Number(m[2]), k = Number(m[3]) / (a + b); return [a * k, b * k]; }
    return `situation inconnue : ${t}`;
  },

  "situ-figures-planes": (i) => {
    const t = `${i.statement} ${i.question}`;
    let m: RegExpMatchArray | null, want: string | undefined;
    if (/plot of land in Dschang/.test(t)) {
      want = /4 sides of \d+ m and 4 right angles/.test(t) ? "square" : /4 right angles; its opposite sides/.test(t) ? "rectangle" : /4 sides of \d+ m but no right angle/.test(t) ? "rhombus" : /3 sides of \d+ m each/.test(t) ? "equilateral triangle" : undefined;
    } else if (/surveyor measures/.test(t)) {
      if ((m = /4 sides measure \d+ m and its diagonals (\d+) m and (\d+) m/.exec(t))) want = m[1] === m[2] ? "square" : "rhombus";
      else if (/4 sides measure \d+ m and its two diagonals have the same length/.test(t)) want = "square";
      else if ((m = /opposite sides measure (\d+) m and (\d+) m and its two diagonals have the same length/.exec(t))) want = m[1] === m[2] ? "square" : "rectangle";
    } else if (/triangular field/.test(t)) {
      if (/three sides of/.test(t)) want = "equilateral triangle";
      else if (/two sides of \d+ m that meet at a right angle/.test(t)) want = "right isosceles triangle";
      else if ((m = /sides of (\d+) m, (\d+) m and (\d+) m/.exec(t))) {
        const s = m.slice(1).map(Number), eq2 = new Set(s).size < 3, right = /one right angle/.test(t);
        want = right ? (eq2 ? "right isosceles triangle" : "right-angled triangle") : eq2 ? "isosceles triangle" : undefined;
      }
    }
    if (want) return only(i, (l) => l === want);
    if ((m = /round hut in Ngaoundere has a diameter of (\d+) m/.exec(t))) return Number(m[1]) / 2;
    if ((m = /round hut in Ngaoundere has a radius of (\d+) m/.exec(t))) return 2 * Number(m[1]);
    if ((m = /rope of (\d+) m\. Five posts stand at (.+?) m from the stake/.exec(t))) { const R = Number(m[1]); return m[2]!.split(/, | and /).map(Number).filter((x) => x <= R).length; }
    if ((m = /(\d+) round tables, each with a diameter of (\d+) cm/.exec(t))) return [Number(m[2]) / 2, Number(m[1]) * Number(m[2])];
    if (/the teacher draws/.test(t)) {
      const count = (re: RegExp) => sum([...i.statement.matchAll(re)].map((x) => Number(x[1])));
      const sq = count(/(\d+) squares?\b/g), re = count(/(\d+) rectangles?\b/g), tr = count(/(\d+) triangles?\b/g), rh = count(/(\d+) rhombus(?:es)? with no right angle/g), rt = count(/(\d+) right-angled triangles?\b/g);
      const sides = 4 * (sq + re + rh) + 3 * (tr + rt), rights = 4 * (sq + re) + rt;
      return /sides and how many right angles/.test(t) ? [sides, rights] : /right angles/.test(t) ? rights : sides;
    }
    if (/cuts a square sheet of side \d+ cm along one of its diagonals/.test(t)) want = "two right isosceles triangles";
    else if (/cuts a rectangular sheet of (\d+) cm by (\d+) cm along both/.test(t)) want = "four isosceles triangles";
    else if ((m = /rhombus-shaped sheet, with sides of \d+ cm and diagonals of (\d+) cm and (\d+) cm/.exec(t))) want = m[1] === m[2] ? "four right isosceles triangles" : "four identical right-angled triangles";
    else if (/cuts a square sheet of side \d+ cm along both of its diagonals/.test(t)) want = "four right isosceles triangles";
    if (want) return only(i, (l) => l === want);
    return `situation inconnue : ${t}`;
  },

  "situ-frequences": (i) => {
    const t = `${i.statement} ${i.question}`;
    let m: RegExpMatchArray | null;
    if ((m = /pupils of a class in Bertoua: ([\d, ]+)\./.exec(t))) {
      const ms = m[1]!.split(", ").map(Number), N = ms.length, [lo, hi] = /the class \[(\d+), (\d+)\[/.exec(t)!.slice(1).map(Number) as [number, number];
      const n = ms.filter((x) => x >= lo && x < hi).length;
      if (/How many marks/.test(t)) return n;
      if (/cumulative/.test(t)) return [n, (100 * ms.filter((x) => x < hi).length) / N];
      return (100 * n) / N;
    }
    if ((m = /survey of (\d+) households in Garoua, the relative frequency of households with a solar panel is (\d+)%/.exec(t))) return (Number(m[1]) * Number(m[2])) / 100;
    if ((m = /(\d+) households have a solar panel, which is a relative frequency of (\d+)%/.exec(t))) return (100 * Number(m[1])) / Number(m[2]);
    if (/how many TV sets they own/.test(t)) {
      const K = sum([...i.statement.matchAll(/\d TV sets?: (\d+)/g)].map((x) => Number(x[1]))), p = Number(/" is (\d+)%/.exec(t)![1]), N = (100 * K) / (100 - p);
      return [N - K, N];
    }
    if ((m = /goals per match .* are: ([\d, and]+)\./.exec(t))) {
      const C = m[1]!.split(/, | and /).map(Number), f = C.map((c, k) => c - (k ? C[k - 1]! : 0)), N = C[C.length - 1]!; let x: RegExpMatchArray | null;
      if ((x = /exactly (\d+) goals?, and what percentage of the matches had at most (\d+) goals?/.exec(t))) return [f[Number(x[1])]!, (100 * C[Number(x[2])]!) / N];
      if ((x = /exactly (\d+) goals?\?/.exec(t))) return f[Number(x[1])]!;
      if ((x = /at least (\d+) goals?\?/.exec(t))) return sum(f.slice(Number(x[1])));
    }
    if (/school library/.test(t)) {
      const fs = [...i.statement.matchAll(/(\d) visits?: (\d+(?:\.\d+)?|\?)/g)].map((x) => (x[2] === "?" ? NaN : Number(x[2]))), j = fs.findIndex((x) => Number.isNaN(x)), miss = 1 - sum(fs.filter((x) => !Number.isNaN(x)));
      fs[j] = miss; let x: RegExpMatchArray | null;
      if ((x = /(\d+) pupils answered/.exec(t))) return Number(x[1]) * miss;
      if ((x = /"at most (\d) visits?"/.exec(t))) return [100 * miss, 100 * sum(fs.slice(0, Number(x[1]) + 1))];
      return miss;
    }
    return `situation inconnue : ${t}`;
  },

  "situ-intervalles": (i) => {
    const t = `${i.statement} ${i.question}`;
    let m: RegExpMatchArray | null;
    const lab = (lo: number | string, lc: boolean, hi: number | string, hc: boolean) => `${lc ? "[" : "]"}${lo}, ${hi}${hc ? "]" : "["}`;
    const ages = (s: string) => { const a = /(at least|more than) (\d+) years old and (?:at most (\d+) years old|younger than (\d+))/.exec(s)!; return { lo: Number(a[2]), lc: a[1] === "at least", hi: Number(a[3] ?? a[4]), hc: a[3] !== undefined }; };
    if (/candidates must be/.test(t)) {
      const g = ages(t);
      if (/Which interval/.test(t)) return only(i, (l) => l === lab(g.lo, g.lc, g.hi, g.hc));
      return (g.hc ? g.hi : g.hi - 1) - (g.lc ? g.lo : g.lo + 1) + 1;
    }
    if (/Exam 1 accepts candidates/.test(t)) {
      const [s1, s2] = i.statement.split("Exam 2") as [string, string], a = ages(s1), b = ages(s2);
      const lo = Math.max(a.lo, b.lo), lc = a.lo === b.lo ? a.lc && b.lc : a.lo > b.lo ? a.lc : b.lc, hi = Math.min(a.hi, b.hi), hc = a.hi === b.hi ? a.hc && b.hc : a.hi < b.hi ? a.hc : b.hc;
      return only(i, (l) => l === lab(lo, lc, hi, hc));
    }
    const deg = (l: string) => nb(/(−?[\d.]+) °C/.exec(l)![1]!);
    if ((m = /kept between (\d+) °C and (\d+) °C, both included/.exec(t))) { const lo = Number(m[1]), hi = Number(m[2]); return only(i, (l) => deg(l) >= lo && deg(l) <= hi); }
    if ((m = /warmer than (\d+) °C and at most (\d+) °C.*readings: (.*?)\.$/.exec(i.statement))) { const lo = Number(m[1]), hi = Number(m[2]); return [...m[3]!.matchAll(/(−?[\d.]+) °C/g)].map((x) => nb(x[1]!)).filter((x) => x > lo && x <= hi).length; }
    if ((m = /must stay in \[(\d+), (\d+)\] \(in °C\)\. The alarm rings/.exec(t))) return only(i, (l) => l === `]−∞, ${m![1]}[ ∪ ]${m![2]}, +∞[`);
    if ((m = /cuts a beam of (\d+) m into (\d+) equal pieces/.exec(t))) {
      const x = Number(m[1]) / Number(m[2]);
      return /to the tenth/.test(t) ? [Math.floor(10 * x) / 10, (Math.floor(10 * x) + 1) / 10] : [Math.floor(x), Math.floor(x) + 1];
    }
    if ((m = /square field in Bertoua has an area of (\d+) m²/.exec(t))) { const s = Math.sqrt(Number(m[1])); return [Math.floor(s), Math.floor(s) + 1, Math.floor(10 * s) / 10, (Math.floor(10 * s) + 1) / 10]; }
    if ((m = /a bolt must measure (\d+) mm, with a tolerance of ([\d.]+) mm either way/.exec(t))) {
      const lo = Number(m[1]) - Number(m[2]), hi = Number(m[1]) + Number(m[2]);
      return only(i, (l) => { const x = /^\[([\d.]+), ([\d.]+)\]$/.exec(l); return !!x && Math.abs(Number(x[1]) - lo) < 1e-9 && Math.abs(Number(x[2]) - hi) < 1e-9; });
    }
    if ((m = /a machine accepts bolts whose length is in \[([\d.]+), ([\d.]+)\]/.exec(t))) { const a = Number(m[1]), b = Number(m[2]); return [(a + b) / 2, (b - a) / 2]; }
    if ((m = /machine A accepts lengths in \[([\d.]+), ([\d.]+)\] and machine B accepts lengths in \[([\d.]+), ([\d.]+)\]/.exec(t))) {
      const [a, b, c, d] = m.slice(1).map(Number) as [number, number, number, number], lo = Math.max(a, c), hi = Math.min(b, d);
      return [lo, hi, hi - lo];
    }
    return `situation inconnue : ${t}`;
  },

  "situ-variation": (i) => {
    const t = `${i.statement} ${i.question}`;
    let m: RegExpMatchArray | null;
    if ((m = /(\d+) litres of petrol cost ([\d,]+) FCFA/.exec(t))) {
      const k = nb(m[2]!) / Number(m[1]), b = /cost of (\d+) litres|How much do (\d+) litres cost/.exec(t), Y = /bought with ([\d,]+) FCFA/.exec(t);
      if (/Find the constant k/.test(t)) return [k, k * Number(b![1] ?? b![2]), nb(Y![1]!) / k];
      if (b) return k * Number(b[1] ?? b[2]);
      if (Y) return nb(Y[1]!) / k;
    }
    if ((m = /takes (\d+) h at an average speed of (\d+) km\/h/.exec(t))) {
      const D = Number(m[1]) * Number(m[2]); let x: RegExpMatchArray | null;
      if ((x = /time at (\d+) km\/h, in hours and minutes/.exec(t))) { const M = (60 * D) / Number(x[1]); return [D, Math.floor(M / 60), M % 60]; }
      if ((x = /How many hours does it take at (\d+) km\/h/.exec(t))) return D / Number(x[1]);
      if ((x = /make the journey in (\d+) h/.exec(t))) return D / Number(x[1]);
    }
    if ((m = /Feeding (\d+) goats for (\d+) days costs ([\d,]+) FCFA/.exec(t))) {
      const k = nb(m[3]!) / (Number(m[1]) * Number(m[2])); let x: RegExpMatchArray | null;
      if ((x = /to feed (\d+) goats for (\d+) days/.exec(t))) return k * Number(x[1]) * Number(x[2]);
      if ((x = /can (\d+) goats be fed with ([\d,]+) FCFA/.exec(t))) return nb(x[2]!) / (k * Number(x[1]));
    }
    if ((m = /(\d+) workers dig (\d+) m of trench in (\d+) days.*do (\d+) workers need to dig (\d+) m/.exec(t))) {
      const [w1, L1, t1, w2, L2] = m.slice(1).map(Number) as [number, number, number, number, number];
      return ((t1 * w1) / L1) * (L2 / w2);
    }
    if (/braking distance of a car varies directly as the square of its speed/.test(t)) {
      let x: RegExpMatchArray | null;
      if ((x = /If the speed is multiplied by (\d+)/.exec(t))) return Number(x[1]) ** 2;
      if ((x = /If the braking distance is multiplied by (\d+)/.exec(t))) return Math.sqrt(Number(x[1]));
      const a = /At (\d+) km\/h it is (\d+) m\./.exec(t)!, v = Number(a[1]), D = Number(a[2]);
      if ((x = /braking distance at (\d+) km\/h/.exec(t))) return D * (Number(x[1]) / v) ** 2;
      if ((x = /At what speed is the braking distance (\d+) m/.exec(t))) return v * Math.sqrt(Number(x[1]) / D);
    }
    return `situation inconnue : ${t}`;
  },
};
