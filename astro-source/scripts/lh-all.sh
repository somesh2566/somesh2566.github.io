#!/usr/bin/env bash
# Runs Lighthouse (mobile, default throttling) on every page of the production preview and prints a summary table.
BASE=${BASE:-http://127.0.0.1:4322}
OUT=.lighthouse
mkdir -p "$OUT"
PAGES=${PAGES:-"/ /lab /credits /work/maison-lumen /work/vessel /work/fieldnote /work/ossature /work/noise-works /work/bright-smile /work/atelier-vela /work/grain-and-ground /work/pop-fizz /work/tidewatch"}
for p in $PAGES; do
  name=$(echo "$p" | sed 's#^/##; s#/#-#g'); [ -z "$name" ] && name=home
  lighthouse "$BASE$p" --quiet --chrome-flags="--headless=new" --output=json --output-path="$OUT/$name.json" >/dev/null 2>&1
  node -e "
    const r=require('./$OUT/$name.json');const c=r.categories,a=r.audits;
    const s=k=>Math.round(c[k].score*100);
    console.log(['$p'.padEnd(24),s('performance'),s('accessibility'),s('best-practices'),s('seo'),
      (a['largest-contentful-paint'].numericValue/1000).toFixed(1)+'s',a['cumulative-layout-shift'].numericValue.toFixed(3),
      Math.round(a['total-blocking-time'].numericValue)+'ms',Math.round(a['total-byte-weight'].numericValue/1024)+'KB'].join('\t'))" 2>/dev/null || echo "$p FAILED"
done
