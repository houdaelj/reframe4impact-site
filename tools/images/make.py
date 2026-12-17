import re,sys
import os; os.makedirs("tools/images/out", exist_ok=True)
defs=open('tools/logo-defs.txt').read()
css=open('public/assets/style.css').read()
root=re.search(r':root\{[^}]*\}',css).group(0)
pcss='\n'.join(sorted(set(re.findall(r'\.p-[a-z,\.\-]*\{[^}]*\}',css))))
T={'fr':('Faire de la durabilité un levier de <span class="hl">résilience</span>, de <span class="hl">performance</span> et d’<span class="hl">impact</span>.','Conseil ESG et durabilité · Maroc – France','Changer de regard, accélérer l’impact.'),
   'en':('Turning social and environmental sustainability into <span class="hl">resilience</span>, <span class="hl">performance</span> and <span class="hl">impact</span>.','ESG &amp; sustainability consulting · Morocco – France','Shifting perspectives, driving impact.')}
for l,(h,sub,tag) in T.items():
    open(f'tools/images/out/{l}.html','w').write(f'''<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@500&display=swap">
<style>{root}{pcss}
*{{margin:0;box-sizing:border-box}}
body{{width:1200px;height:627px;background:var(--paper);font-family:var(--body);color:var(--ink);display:grid;grid-template-columns:1fr 360px;overflow:hidden}}
.l{{padding:56px 0 52px 72px;display:flex;flex-direction:column}}
.logo{{width:250px;height:80px}}
h1{{font-family:var(--hero);font-weight:700;font-size:52px;line-height:1.08;letter-spacing:-.03em;margin-top:auto;max-width:15ch}}
.hl{{background:var(--hl-bg);padding:0 .12em}}
.sub{{margin-top:28px;font:500 17px/1 var(--mono);color:var(--muted);letter-spacing:.02em}}
.r{{background:var(--green);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;color:#F2F5F1}}
.r svg{{width:190px;height:214px;--logo-ink:#F2F5F1;--logo-leaf:#7FBF9B}}
.tag{{font:600 22px/1.3 var(--hero);text-align:center;max-width:14ch}}
.url{{font:500 15px/1 var(--mono);opacity:.75}}
</style></head><body>{defs}
<div class="l"><svg class="logo"><use href="#r4i-logo"/></svg><h1>{h}</h1><div class="sub">{sub}</div></div>
<div class="r"><svg><use href="#r4i-mark"/></svg><div class="tag">{tag}</div><div class="url">reframe4impact.com</div></div>
</body></html>''')
# icône carrée (apple-touch-icon / logo organisation)
open('tools/images/out/icon.html','w').write(f'''<!doctype html><html><head><meta charset="utf-8"><style>{root}{pcss}
*{{margin:0}}body{{width:512px;height:512px;background:var(--paper);display:grid;place-items:center}}svg{{width:330px;height:372px}}</style></head><body>{defs}<svg><use href="#r4i-mark"/></svg></body></html>''')
