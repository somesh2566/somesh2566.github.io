# Usage: python scripts/set-why.py <slug> <json file with {"why":[[thing,reason],...], optional "swatch":{...}, "techniques":[...], "style":..}>
import json,re,sys
slug,f=sys.argv[1],sys.argv[2]
d=json.load(open(f,encoding='utf-8'))
p='src/config/site.ts'
s=open(p,encoding='utf-8').read()
i=s.index(f"slug: '{slug}'"); end=s.index("\n  },",i)
blk=s[i:end]
q=lambda t:"'"+t.replace("\\","\\\\").replace("'","\\'")+"'"
if 'why' in d:
    items=",\n".join(f"        {{ thing: {q(a)}, reason: {q(b)} }}" for a,b in d['why'])
    blk=re.sub(r"why: \[[\s\S]*?\n?\s*\],?\n|why: \[\],\n", f"why: [\n{items},\n      ],\n", blk, count=1)
if 'swatch' in d:
    sw=d['swatch']; blk=re.sub(r"swatch: \{[^}]*\}", f"swatch: {{ bg: '{sw['bg']}', ink: '{sw['ink']}', accent: '{sw['accent']}' }}", blk)
if 'techniques' in d:
    blk=re.sub(r"techniques: \[[^\]]*\]", "techniques: ["+", ".join(q(t) for t in d['techniques'])+"]", blk)
for k in ('style','industry','previewFont'):
    if k in d: blk=re.sub(rf"{k}: (\"[^\"]*\"|'(?:[^'\\]|\\.)*')", f"{k}: {q(d[k])}", blk, count=1)
s=s[:i]+blk+s[end:]
open(p,'w',encoding='utf-8').write(s)
print('updated',slug)
