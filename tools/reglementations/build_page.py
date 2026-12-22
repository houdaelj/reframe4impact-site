#!/usr/bin/env python3
"""Génère la section Réglementations du site :
- public/fr/reglementations/index.html : carte du monde cliquable (entrée de la section) ;
- public/fr/reglementations/maroc/index.html : cartographie du Maroc (parcours en 3 clics).

L'en-tête, le pied de page et les balises <head> sont copiés depuis la page
Académie déjà générée (public/fr/academie/index.html), pour rester aligné sur le
site. Le contenu vient de public/assets/reglementations/data.json ; une liste
statique des textes est ajoutée dans <noscript> pour les moteurs de recherche.

Usage : python3 tools/reglementations/build_page.py
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PUB = ROOT / "public"
TPL = PUB / "fr" / "academie" / "index.html"
DATA = PUB / "assets" / "reglementations" / "data.json"
OUT_HUB = PUB / "fr" / "reglementations" / "index.html"
OUT = PUB / "fr" / "reglementations" / "maroc" / "index.html"
MONDE = Path(__file__).resolve().parent / "monde.json"

TITLE = "Maroc : réglementation ESG, qui impose quoi, à qui et quand · ReFrame 4Impact"
HUB_TITLE = "Cartographie réglementaire ESG par pays · ReFrame 4Impact"
HUB_DESC = ("Carte du monde des réglementations durabilité et ESG : qui impose quoi, à qui et quand, pays par pays. "
            "Disponible pour le Maroc, avec les textes européens qui touchent ses exportateurs.")
HUB_URL = "https://reframe4impact.com/fr/reglementations/"
DESC = ("Les réglementations durabilité et ESG qui s'appliquent aux entreprises marocaines et aux "
        "exportateurs vers l'Union européenne : textes, dates d'application, profils et secteurs concernés, sources officielles.")
URL = "https://reframe4impact.com/fr/reglementations/maroc/"

e = html.escape


# Édition spéciale « La Route » de la cartographie (planche M2, Identité mère ; board C « La route de l'export ») :
# sable quadrillé, outremer, orange. Le reste du site est passé à la piste D le 22/12. Pas de mono (règle anti-modèle).
ROUTE = """<style>
:root{--paper:#F1EBDF;--surface:#F7F2E8;--surface-2:#F7F2E8;--line:#D6CCB8;--ink:#1B2A5E;--muted:#3A4A82;--soft:#4A5788;
--accent:#1B2A5E;--accent-ink:#F1EBDF;--accent-soft:#D9DDEA;--orange:#D9622B;--terra:#B84A1C;--hl-bg:#E8DFCC;
--btn-bg:#1B2A5E;--btn-ink:#F1EBDF;--btn-hover:#14204A;
--band:#1B2A5E;--band-ink:#F1EBDF;--band-soft:#C3C9DE;--band-line:#3A4A82;
--logo-ink:#1B2A5E;--logo-ring:#C9B79A;--logo-leaf:#1B2A5E;--logo-sub:#3A4A82;
--font:"Familjen Grotesk","Helvetica Neue",Arial,system-ui,sans-serif;--serif:var(--font)}
body{background-color:#F1EBDF;background-image:linear-gradient(#E4DCCB 1px,transparent 1px),linear-gradient(90deg,#E4DCCB 1px,transparent 1px);background-size:40px 40px}
header.top{background:color-mix(in srgb,#F1EBDF 94%,transparent)}
h1,h2,h3{font-weight:600;letter-spacing:-.02em;color:#1B2A5E}
nav.main a[aria-current="page"]::after{background:#D9622B}
footer{--logo-ink:#F1EBDF;--logo-ring:#C9B79A;--logo-leaf:#F1EBDF;--logo-sub:#C3C9DE}
.ft-claim em{color:#E8A27F}
.acad-band{background:#1B2A5E;color:#F1EBDF;border:0}
.acad-band h2{color:#F1EBDF}
.acad-band p{color:#C3C9DE}
.acad-band .btn-primary,footer .btn-primary{--btn-bg:#D9622B;--btn-ink:#1B1B1B;--btn-hover:#E8733C}
.acad-band .btn-ghost{color:#F1EBDF;box-shadow:inset 0 0 0 1px #F1EBDF}
.acad-band .btn-ghost:hover{background:#3A4A82}
main [class*="rg-"],main [class*="rg-"] *{border-radius:0!important}
.rg-sl span{border-radius:0!important;background:#D9622B!important;color:#1B1B1B!important}
</style>"""

def main_html(d):
    statuts = d["statuts"]
    noscript = "".join(
        f"<li><strong>{e(t['n'])}</strong> ({t['y']}, {e(statuts[t['s']].lower())}) : {e(t['d'])} "
        f"<a href=\"{e(t['src'][0]['u'])}\">Source</a></li>"
        for t in sorted(d["textes"], key=lambda t: (t["y"], t["n"]))
    )
    return f"""<main id="rg-app" data-src="/assets/reglementations/data.json?v={e(d['version'])}">
<section class="rg-head"><div class="wrap">
<a class="rg-back" href="/fr/reglementations/">← Carte du monde</a>
<h1>Quels textes concernent votre entreprise ?</h1>
<div class="rg-tabs">
<div role="tablist" aria-label="Mode d'exploration">
<button type="button" role="tab" id="rg-tab-prof" aria-controls="rg-p-prof" aria-selected="true">Par profil d'entreprise</button>
<button type="button" role="tab" id="rg-tab-org" aria-controls="rg-p-org" aria-selected="false" tabindex="-1">Par organisme ou marché</button>
</div>
<button type="button" class="rg-reset" id="rg-reset"><svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M3 8a5 5 0 1 0 1.5-3.6M3 2.5v2.8h2.8" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>Réinitialiser</button>
</div>
</div></section>

<section class="rg-panel" id="rg-p-prof" role="tabpanel" aria-labelledby="rg-tab-prof"><div class="wrap">
<div class="rg-flow" id="rg-flow">
<div class="rg-pcards" id="rg-pcards" role="group" aria-label="Profils d'entreprise"></div>
<svg class="rg-lines" id="rg-lines" aria-hidden="true"></svg>
<div class="rg-markets" id="rg-markets" aria-live="polite"></div>
</div>
</div></section>

<section class="rg-panel" id="rg-p-org" role="tabpanel" aria-labelledby="rg-tab-org" hidden><div class="wrap">
<div class="rg-helpbar"><button type="button" class="rg-help-t" id="rg-help-t" aria-expanded="false">Afficher l'aide pas à pas</button></div>
<div class="rg-help" id="rg-help" hidden>
<h2>Explorez les réglementations de durabilité au Maroc</h2>
<p>Sélectionnez un organisme ou un marché, puis un texte pour découvrir les entreprises susceptibles d'être concernées.</p>
</div>
<div class="rg-step"><h2 class="rg-sl"><span>1</span>Qui fixe les exigences ?</h2><p class="rg-hint" data-h="1">Sélectionnez un organisme ou un marché pour afficher les textes associés.</p><div class="rg-tier rg-t1" id="rg-regs"></div></div>
<div class="rg-arrow" id="rg-a1" aria-hidden="true"></div>
<div class="rg-step" id="rg-s2"><h2 class="rg-sl"><span>2</span>Quels textes et référentiels ? <em id="rg-txh"></em></h2><p class="rg-hint" data-h="2"></p><div class="rg-tier rg-t2" id="rg-texts" aria-live="polite"></div></div>
<div class="rg-arrow" id="rg-a2" aria-hidden="true"></div>
<div class="rg-step" id="rg-s3"><h2 class="rg-sl"><span>3</span>Quelles entreprises sont concernées ?</h2><p class="rg-hint" data-h="3"></p><div class="rg-tier rg-t3" id="rg-profs"></div></div>
<div class="rg-card" id="rg-card" aria-live="polite"></div>
</div></section>

<section class="block"><div class="wrap" style="display:block">
<h2 class="rg-h2">Quand ? Les prochaines échéances</h2>
<div class="rg-due" id="rg-dues"></div>
</div></section>

<section class="block"><div class="wrap" style="display:block">
<h2 class="rg-h2">Tous les textes en détail <small id="rg-nlist"></small></h2>
<div class="rg-list" id="rg-rows"></div>
<noscript><ul>{noscript}</ul></noscript>
<p class="rg-disc" style="margin-top:22px">Page d'information, pas un avis juridique : vérifiez toujours les textes officiels avant de décider. Contenu vérifié au {e(d['verifie'])}. Les dates marquées « calculée » sont déduites des délais publiés. Une erreur ou un texte manquant ? Écrivez-nous à contact@reframe4impact.com.</p>
</div></section>

<div class="block"><div class="wrap" style="display:block">
<div class="acad-band" style="grid-template-columns:1fr">
<div style="display:grid;gap:14px">
<h2>Quels textes s'appliquent vraiment à vous, et par quoi commencer ?</h2>
<p>ReFrame 4Impact accompagne les entreprises marocaines et les exportateurs dans leur démarche RSE et leur mise en conformité ESG, du diagnostic au reporting.</p>
<div style="display:flex;flex-wrap:wrap;gap:12px"><a class="btn btn-primary" href="https://calendly.com/contact-reframe4impact/30min" rel="noopener" target="_blank">Réserver un échange <span class="arr">→</span></a><a class="btn btn-ghost" href="https://academie.reframe4impact.com/" rel="noopener" target="_blank">Parcours CBAM de l'Académie</a></div>
</div>
</div>
</div></div>
</main>"""


def page(tpl, d, main, title, desc, url, js=True):
    out = re.sub(r"<main>.*?</main>", lambda m: main, tpl, count=1, flags=re.S)
    out = re.sub(r"<title>.*?</title>", f"<title>{e(title)}</title>", out, count=1)
    for key in ('property="og:title"', 'name="twitter:title"'):
        out = re.sub(r'(<meta ' + key + r' content=")[^"]*', lambda m: m.group(1) + e(title), out)
    for key in ('name="description"', 'property="og:description"', 'name="twitter:description"'):
        out = re.sub(r'(<meta ' + key + r' content=")[^"]*', lambda m: m.group(1) + e(desc), out)
    out = out.replace("https://reframe4impact.com/fr/academie/", url)
    # pas de version anglaise pour l'instant
    out = re.sub(r'<link rel="alternate" hreflang="en"[^>]*>\n?', "", out)
    out = re.sub(r'<link rel="alternate" hreflang="x-default"[^>]*>\n?', "", out)
    out = out.replace('href="/en/academy/" hreflang="en"', 'href="/en/" hreflang="en"')
    out = out.replace('href="/fr/academie/" hreflang="fr"', f'href="{url.replace("https://reframe4impact.com", "")}" hreflang="fr"')
    # navigation : la section Réglementations est la page courante
    out = out.replace('<a aria-current="page" class="acad" href="/fr/academie/">', '<a class="acad" href="/fr/academie/">')
    out = out.replace('<a href="/fr/reglementations/">Réglementations</a>', '<a aria-current="page" href="/fr/reglementations/">Réglementations</a>', 1)
    out = out.replace('<link rel="stylesheet" href="/assets/style.css">',
                      f'<link rel="stylesheet" href="/assets/style.css">\n<link rel="stylesheet" href="/assets/reglementations/carto.css?v={e(d["version"])}">\n{ROUTE}')
    # la cartographie garde son édition spéciale « La Route » (Familjen Grotesk), à la demande de Houda (22/12)
    out = out.replace("family=Archivo:wdth,wght@62..125,400..800&", "family=Familjen+Grotesk:wght@400;500;600;700&")
    out = out.replace('<meta name="theme-color" content="#FEFDFB">', '<meta name="theme-color" content="#F1EBDF">')
    if js:
        out = out.replace('<script src="/assets/site.js" defer></script>',
                          f'<script src="/assets/site.js" defer></script>\n<script src="/assets/reglementations/carto.js?v={e(d["version"])}" defer></script>')
    return out


def hub_html(d):
    m = json.loads(MONDE.read_text(encoding="utf-8"))
    n_ma = sum(1 for t in d["textes"] if t["j"] == "MA")
    n_ext = len(d["textes"]) - n_ma
    cx, cy = m["maC"]
    (bx0, by0), (bx1, by1) = m["maB"]
    ex, ey = m["euCtr"]
    lx, ly = bx0 - 100, cy + 2  # étiquette du Maroc, dans l'Atlantique
    svg = f"""<svg class="wm" viewBox="0 0 {m['w']} {m['h']}" data-mobile="330 40 370 300" role="img" aria-labelledby="wm-t">
<title id="wm-t">Carte du monde : le Maroc est disponible, l'Union européenne arrive bientôt</title>
<path class="wm-c" d="{m['rest']}"/>
<g class="wm-eu" tabindex="0" role="note" aria-label="Union européenne : bientôt"><path d="{m['euC']}"/></g>
<a class="wm-ma" href="/fr/reglementations/maroc/" aria-label="Maroc : ouvrir la cartographie">
<path d="{m['ma']}"/>
<line x1="{lx + 62:.1f}" y1="{ly - 4:.1f}" x2="{cx - 6:.1f}" y2="{cy:.1f}"/>
<text x="{lx:.1f}" y="{ly - 8:.1f}" class="wm-l1">Maroc</text>
<text x="{lx:.1f}" y="{ly + 8:.1f}" class="wm-l2">Ouvrir</text>
</a>
<text x="{ex + 20:.1f}" y="{ey - 34:.1f}" class="wm-eu-l" aria-hidden="true">Union européenne, bientôt</text>
</svg>"""
    return f"""<main id="rg-hub">
<section class="rg-head"><div class="wrap">
<h1>Cartographie réglementaire ESG : qui impose quoi, à qui et quand</h1>
<p class="rg-intro">Les réglementations durabilité et ESG, pays par pays : les textes, les autorités qui les portent, les entreprises concernées et les échéances, chacun avec sa source officielle. Cliquez sur un pays pour l'explorer.</p>
</div></section>

<section class="rg-world"><div class="wrap">
{svg}
</div></section>

<section class="rg-places"><div class="wrap">
<a class="rg-place on" href="/fr/reglementations/maroc/">
<h2>Maroc</h2>
<p>Notre terrain d'expertise. ReFrame 4Impact est un cabinet marocain : nous suivons au quotidien les textes de l'État, de l'AMMC, de Bank Al-Maghrib, de l'ACAPS et de la CGEM, et les règles européennes qui s'imposent aux exportateurs marocains.</p>
<p class="rg-num"><strong>{n_ma}</strong> textes marocains et <strong>{n_ext}</strong> textes de ses marchés d'export, vérifiés au {e(d['verifie'])}.</p>
<span class="btn btn-primary">Explorer le Maroc <span class="arr">→</span></span>
</a>
<div class="rg-place soon">
<h2>Union européenne</h2>
<p>CSRD, CSDDD, CBAM, EUDR, emballages, écoconception : la cartographie européenne est en préparation. En attendant, les textes européens qui touchent les exportateurs marocains figurent déjà dans la page Maroc.</p>
<p class="rg-soon">Bientôt disponible</p>
</div>
<p class="rg-ask">Un pays vous intéresse ? <a href="/fr/contact/">Dites-le nous</a>, nous priorisons les prochaines cartes selon vos demandes.</p>
</div></section>

<section class="block"><div class="wrap" style="display:block">
<p class="rg-disc">Page d'information, pas un avis juridique : vérifiez toujours les textes officiels avant de décider.</p>
</div></section>
</main>
<script>
(function(){{var s=document.querySelector('svg.wm');if(!s)return;var full=s.getAttribute('viewBox'),mob=s.getAttribute('data-mobile'),mq=matchMedia('(max-width:700px)');
function f(){{s.setAttribute('viewBox',mq.matches?mob:full)}}f();mq.addEventListener?mq.addEventListener('change',f):mq.addListener(f);}})();
</script>"""


def build():
    tpl = TPL.read_text(encoding="utf-8")
    d = json.loads(DATA.read_text(encoding="utf-8"))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(page(tpl, d, main_html(d), TITLE, DESC, URL), encoding="utf-8")
    OUT_HUB.write_text(page(tpl, d, hub_html(d), HUB_TITLE, HUB_DESC, HUB_URL, js=False), encoding="utf-8")
    print(f"OK {OUT_HUB.relative_to(ROOT)} et {OUT.relative_to(ROOT)} ({len(d['textes'])} textes)")


if __name__ == "__main__":
    build()
