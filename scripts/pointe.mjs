// essai seulement : lance la construction et dit, toutes les 10 s, la mémoire prise sur la machine
import { spawn } from "node:child_process"; import { readFileSync } from "node:fs"; import { cpus } from "node:os";
const lu = () => { const m = Object.fromEntries(readFileSync("/proc/meminfo", "utf8").split("\n").filter(Boolean).map((l) => { const [k, v] = l.split(":"); return [k, parseInt(v) / 1024]; })); return [m.MemTotal - m.MemAvailable, m.MemTotal]; };
let max = 0, pic = 0, t = 0; const [, total] = lu(); console.log(`MEM total ${Math.round(total)} Mo, ${cpus().length} processeurs`);
const i = setInterval(() => { const [u] = lu(); t += 0.5; pic = Math.max(pic, u); max = Math.max(max, u); if (t % 10 === 0) { console.log(`MEM ${t}s ${Math.round(pic)} Mo`); pic = 0; } }, 500);
const p = spawn("npm", ["run", "build", "-w", "@p2/web"], { stdio: "inherit" }); p.on("exit", (c) => { clearInterval(i); console.log(`MEM pointe ${Math.round(max)} Mo en ${t}s`); process.exit(c ?? 1); });
