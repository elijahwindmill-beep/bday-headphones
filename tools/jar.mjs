// Reads the Jar's public amount and goal, the same request the Jar page makes. Prints JSON.
// Usage: node tools/jar.mjs [short jar id]   (default: the link in config.js)
import { readFileSync } from 'node:fs';
import { createECDH } from 'node:crypto';
const cfg = readFileSync(new URL('../config.js', import.meta.url), 'utf8');
const id = process.argv[2] || cfg.match(/^\s*jarUrl:\s*"https:\/\/send\.monobank\.ua\/jar\/(\w+)"/m)?.[1];
if (!id) { console.error('No Jar link in config.js yet'); process.exit(0); }
const Pc = createECDH('prime256v1').generateKeys('base64');
const r = await fetch('https://send.monobank.ua/api/handler', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ c: 'hello', clientId: id, referer: '', Pc }), signal: AbortSignal.timeout(20000)
});
const j = await r.json();
// An empty Jar comes without jarAmount
const amount = j.jarAmount ?? 0;
if (j.clientType !== 'jar' || !j.extJarId || !Number.isFinite(amount)) throw new Error('Unexpected answer from monobank, status ' + r.status);
console.log(JSON.stringify({ jar: id, longId: j.extJarId, amount, goal: j.jarGoal || 0, closed: j.jarStatus !== 'ACTIVE', at: Date.now() }));
