#!/usr/bin/env node
// Compares a planned site with the shared design log so new work does not repeat old work.
//   node repeat-check.mjs --list
//   node repeat-check.mjs --name "X" --display "Font" --body "Font" --ground "#hex" --accent "#hex" --hero <code> --cta <code> --lead <code>
//        [--brand "accent=their signboard is yellow; display=their logo font"]   allow a repeat, with the reason
//        [--scan path/to/site]   also check that recent headline fonts are not used in the site's own files
//        [--add] [--kind client|own|concept] [--signature "..."] [--shot hero.jpg]   save the finished site to the log
// Exit code: 0 clear, 1 repeats found, 2 wrong input. Log: ~/.claude/design-log/log.json (or set DESIGN_LOG).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const HEROES = ['split', 'full-photo', 'full-scene', 'type-only', 'centred-object', 'working-tool', 'catalogue', 'editorial-page',
  'poster', 'map-or-plan', 'conversation', 'timeline', 'film', 'index-list'];
export const CTAS = ['button-plus-link', 'single-button', 'inline-form', 'object-is-the-button', 'phone-or-chat', 'bar', 'text-link'];
export const LEADS = ['real-material', 'frontend-design', 'ui-ux-pro-max', 'taste-skill', 'motionsites', 'theme-factory', 'brand-guide', 'figma'];
const WINDOW = 5, OVERUSED = 1 / 3;

const args = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  if (!argv[i].startsWith('--')) fail(`Unexpected "${argv[i]}". Put values with spaces in quotes.`);
  const next = argv[i + 1];
  args[argv[i].slice(2)] = next === undefined || next.startsWith('--') ? true : argv[++i];
}
const file = process.env.DESIGN_LOG || path.join(os.homedir(), '.claude', 'design-log', 'log.json');
let log = [];
if (fs.existsSync(file)) {
  try { log = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); } catch (e) { fail(`The design log could not be read (${e.message}). Fix ${file}; do not overwrite it.`); }
}
function fail(m) { console.error(m); process.exit(2); }

// Colour name from OKLCH, so #F2C230 and #FFD23F both count as "yellow".
export function family(hex) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map(c => c + c).join('') : m[1];
  const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), q = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  const L = .2104542553 * l + .793617785 * q - .0040720468 * s, A = 1.9779984951 * l - 2.428592205 * q + .4505937099 * s, B = .0259040371 * l + .7827717662 * q - .808675766 * s;
  const C = Math.hypot(A, B), H = (Math.atan2(B, A) * 180 / Math.PI + 360) % 360;
  const tone = L > .85 ? 'light' : L < .4 ? 'dark' : 'mid';
  if (C < .035) return `${tone} neutral`;
  const hue = H < 12 ? 'pink' : H < 38 ? 'red' : H < 72 ? 'orange' : H < 112 ? 'yellow' : H < 165 ? 'green' : H < 222 ? 'teal' : H < 280 ? 'blue' : H < (tone === 'dark' ? 342 : 322) ? 'purple' : 'pink';
  return tone === 'mid' ? hue : `${tone} ${hue}`;
}
const hueOf = hex => (family(hex) || '').replace(/^(light|dark|mid) /, '');
const font = s => String(s || '').toLowerCase().replace(/["']/g, '').replace(/\b(variable|vf)\b/g, '').replace(/\s+/g, ' ').trim();

if (args.list) {
  if (!log.length) { console.log('No history yet.'); process.exit(0); }
  console.log(`Newest first. The first ${WINDOW} that are not marked "set" are off limits.\n`);
  for (const e of [...log].reverse()) console.log(`${e.date}  ${e.name}${e.set ? ` [set: ${e.set}]` : ''}\n    ${e.display} / ${e.body} | ${e.ground} ${family(e.ground)} + ${e.accent} ${family(e.accent)} | hero: ${e.hero} | cta: ${e.cta} | lead: ${e.lead}\n    ${e.signature || ''}${e.shot ? `\n    picture: ${path.join(path.dirname(file), e.shot)}` : ''}`);
  process.exit(0);
}
for (const k of ['name', 'display', 'body', 'ground', 'accent', 'hero', 'cta', 'lead']) if (typeof args[k] !== 'string') fail(`Missing --${k}. Run with --list to see past sites.`);
for (const k of ['ground', 'accent']) if (!family(args[k])) fail(`--${k} must be a hex colour such as "#1a2b3c".`);
for (const [k, list] of [['hero', HEROES], ['cta', CTAS], ['lead', LEADS]]) if (!list.includes(args[k])) fail(`--${k} must be one of: ${list.join(', ')}`);

const reasons = Object.fromEntries((typeof args.brand === 'string' ? args.brand : '').split(';').map(s => s.split('=').map(x => x.trim())).filter(x => x[0] && x[1]));
const past = log.filter(e => e.name !== args.name);
const recent = past.filter(e => !e.set).slice(-WINDOW);
const stop = [], warn = [], ok = [];
const flag = (k, m) => reasons[k] ? ok.push(`${k}: repeat allowed. ${m} Reason: ${reasons[k]}`) : stop.push(`${k}: ${m}`);
const names = a => a.map(e => e.name).join(', ');

let hit = recent.filter(e => font(e.display) === font(args.display));
if (hit.length) flag('display', `"${args.display}" was the headline font on ${names(hit)}.`);
else if ((hit = past.filter(e => font(e.display) === font(args.display))).length) warn.push(`display: used before on ${names(hit)}.`);
if ((hit = recent.filter(e => font(e.body) === font(args.body))).length) warn.push(`body: "${args.body}" also on ${names(hit)}.`);

// Neutral accents (black, white) are not a colour habit, so they only warn.
hit = recent.filter(e => hueOf(e.accent) === hueOf(args.accent));
if (hit.length) hueOf(args.accent) === 'neutral' ? warn.push(`accent: also neutral on ${names(hit)}.`) : flag('accent', `${family(args.accent)} is the same colour family as ${names(hit)}.`);
hit = recent.filter(e => family(e.ground) === family(args.ground) && hueOf(args.ground) !== 'neutral');
if (hit.length) flag('ground', `${family(args.ground)} background also on ${names(hit)}.`);

hit = recent.filter(e => e.hero === args.hero);
const share = past.filter(e => e.hero === args.hero).length;
if (hit.length) flag('hero', `"${args.hero}" first screen also on ${names(hit)}.`);
else if (past.length >= 6 && share / past.length > OVERUSED) flag('hero', `"${args.hero}" is overused: ${share} of ${past.length} past sites.`);
hit = recent.slice(-3).filter(e => e.cta === args.cta);
if (hit.length) warn.push(`cta: "${args.cta}" also on ${names(hit)}.`);
const last = recent.at(-1);
if (last && last.lead === args.lead && !['real-material', 'brand-guide', 'figma'].includes(args.lead)) warn.push(`lead: "${args.lead}" also led ${last.name}. Start from something else.`);

if (typeof args.scan === 'string') {
  if (!fs.existsSync(args.scan)) fail(`--scan path not found: ${args.scan}`);
  const found = new Set(), todo = [args.scan]; let n = 0;
  while (todo.length && n < 4000) {
    const p = todo.pop(), st = fs.statSync(p);
    if (st.isDirectory()) { if (!/^(node_modules|\.git|\.astro|\.next|dist|build)$/.test(path.basename(p)) || p === args.scan) for (const c of fs.readdirSync(p)) todo.push(path.join(p, c)); continue; }
    if (!/\.(css|scss|html|astro|jsx|tsx|vue|svelte|liquid)$/i.test(p) || st.size > 3e6) continue;
    n++;
    for (const m of fs.readFileSync(p, 'utf8').matchAll(/(?:font-family|--[\w-]*(?:font|display|body|serif|sans)[\w-]*)\s*:\s*([^;}{]+)/gi)) for (const f of m[1].split(',')) found.add(font(f));
    // Short form: font: 700 2rem/1 "Name", serif
    for (const m of fs.readFileSync(p, 'utf8').matchAll(/(?:^|[;{\s"'])font\s*:\s*([^;}{]+)/gi)) for (const f of m[1].split(',')) found.add(font(f.replace(/^.*?\d(?:[\w.%]*)(?:\s*\/\s*[\w.%]+)?\s+(?=["'a-z])/i, '')));
  }
  for (const e of recent) if (found.has(font(e.display)) && font(e.display) !== font(args.display)) flag('display', `the site's files use "${e.display}", the headline font from ${e.name}.`);
  if (!found.has(font(args.display))) warn.push(`scan: "${args.display}" was not found in ${args.scan}. Is the logged font the one really used?`);
}

for (const m of stop) console.log('REPEAT  ' + m);
for (const m of warn) console.log('note    ' + m);
for (const m of ok) console.log('ok      ' + m);
console.log(stop.length ? `\n${stop.length} repeat(s). Change them, or give the brand reason with --brand "name=reason".` : '\nClear: nothing important repeats the last sites.');

if (args.add) {
  if (stop.length) { console.log('Not saved.'); process.exit(1); }
  const entry = { date: new Date().toLocaleDateString('sv-SE'), name: args.name, kind: args.kind || 'client', display: args.display, body: args.body, ground: args.ground, accent: args.accent, hero: args.hero, cta: args.cta, lead: args.lead, signature: args.signature || '', ...(Object.keys(reasons).length && { reasons }) };
  fs.mkdirSync(path.join(path.dirname(file), 'heroes'), { recursive: true });
  if (typeof args.shot === 'string') {
    if (!fs.existsSync(args.shot)) fail(`--shot file not found: ${args.shot}`);
    entry.shot = `heroes/${args.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}${path.extname(args.shot)}`;
    fs.copyFileSync(args.shot, path.join(path.dirname(file), entry.shot));
  } else console.log('note    no --shot given: add a first-screen picture so later sites can be compared by eye.');
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify([...past, entry], null, 1) + '\n');
  fs.renameSync(tmp, file);
  console.log(`Saved to ${file}`);
}
process.exit(stop.length ? 1 : 0);
