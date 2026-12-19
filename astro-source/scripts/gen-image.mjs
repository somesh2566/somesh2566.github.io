// Generates (or edits) one image with the Gemini API (Google AI Studio key) and saves it as PNG.
//
// Setup, once: create a key at https://aistudio.google.com/apikey and put it in the project's .env file:
//   GEMINI_API_KEY=your-key-here
// .env is never published: only dist/ is deployed, and .env is git-ignored.
//
// Usage:
//   node scripts/gen-image.mjs <out.png> "<prompt>" [--aspect 3:2] [--edit input.png] [--model name]
//   node scripts/gen-image.mjs --list            (lists the image-capable models this key can use)
// --edit sends input.png with the prompt, so the model changes that image instead of starting fresh
// (used for Maison Lumen: one noon master, relit as dawn, dusk and night with the same composition).
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const env = existsSync('.env') ? readFileSync('.env', 'utf8') : '';
const KEY = process.env.GEMINI_API_KEY || (env.match(/^GEMINI_API_KEY\s*=\s*"?([^"\r\n]+)"?/m) || [])[1];
if (!KEY) {
  console.error('No GEMINI_API_KEY in .env. Create one at https://aistudio.google.com/apikey');
  process.exit(1);
}
const API = 'https://generativelanguage.googleapis.com/v1beta';
const headers = { 'x-goog-api-key': KEY, 'Content-Type': 'application/json' };

const args = process.argv.slice(2);
if (args[0] === '--list') {
  const res = await fetch(`${API}/models?pageSize=200`, { headers });
  const json = await res.json();
  if (!res.ok) { console.error(res.status, json.error?.message); process.exit(1); }
  for (const m of json.models) if (/image|imagen/i.test(m.name)) console.log(m.name.replace('models/', ''), '|', (m.supportedGenerationMethods || []).join(','));
  process.exit(0);
}

const opt = (flag, def) => { const i = args.indexOf(flag); return i >= 0 ? args.splice(i, 2)[1] : def; };
const aspect = opt('--aspect', '3:2');
const edit = opt('--edit', null);
const model = opt('--model', process.env.GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image');
const [out, prompt] = args;
if (!out || !prompt) {
  console.error('Usage: node scripts/gen-image.mjs <out.png> "<prompt>" [--aspect 3:2] [--edit input.png] [--model name]');
  process.exit(1);
}

const parts = [{ text: prompt }];
if (edit) parts.push({ inline_data: { mime_type: edit.endsWith('.jpg') || edit.endsWith('.jpeg') ? 'image/jpeg' : 'image/png', data: readFileSync(edit).toString('base64') } });
const body = { contents: [{ parts }], generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: aspect } } };

const res = await fetch(`${API}/models/${model}:generateContent`, { method: 'POST', headers, body: JSON.stringify(body) });
const json = await res.json();
if (!res.ok) {
  console.error(`Gemini error ${res.status}: ${json.error?.message || JSON.stringify(json).slice(0, 400)}`);
  process.exit(1);
}
const img = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData || p.inline_data);
if (!img) {
  console.error('No image returned. Finish reason:', json.candidates?.[0]?.finishReason, json.promptFeedback || '');
  process.exit(1);
}
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, Buffer.from((img.inlineData || img.inline_data).data, 'base64'));
console.log('saved', out, `(${model}, ${aspect}${edit ? ', edit of ' + edit : ''})`);
