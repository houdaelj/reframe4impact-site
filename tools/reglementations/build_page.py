#!/usr/bin/env python3
"""Génère public/fr/reglementations/index.html.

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
OUT = PUB / "fr" / "reglementations" / "index.html"

TITLE = "Cartographie réglementaire ESG : qui impose quoi, à qui et quand · ReFrame 4Impact"
DESC = ("Les réglementations durabilité et ESG qui s'appliquent aux entreprises marocaines et aux "
        "exportateurs vers l'Union européenne : textes, dates d'application, profils et secteurs concernés, sources officielles.")
URL = "https://reframe4impact.com/fr/reglementations/"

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
<h1>Cartographie réglementaire ESG : qui impose quoi, à qui et quand</h1>
</div></section>

<section class="rg-guide"><div class="wrap">
<div class="rg-step"><p class="rg-sl"><span>1</span>Qui impose ?</p><div class="rg-tier rg-t1" id="rg-regs"></div></div>
<div class="rg-arrow" aria-hidden="true"></div>
<div class="rg-step"><p class="rg-sl"><span>2</span>Quoi ? <em id="rg-txh"></em></p><div class="rg-tier rg-t2" id="rg-texts" aria-live="polite"></div></div>
<div class="rg-arrow" aria-hidden="true"></div>
<div class="rg-step"><p class="rg-sl"><span>3</span>À qui ?</p><div class="rg-tier rg-t3" id="rg-profs"></div></div>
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
<p class="eyebrow">Et pour votre entreprise ?</p>
<h2>Quels textes s'appliquent vraiment à vous, et par quoi commencer ?</h2>
<p>ReFrame 4Impact accompagne les entreprises marocaines et les exportateurs dans leur démarche RSE et leur mise en conformité ESG, du diagnostic au reporting.</p>
<div style="display:flex;flex-wrap:wrap;gap:12px"><a class="btn btn-primary" href="https://calendly.com/contact-reframe4impact/30min" rel="noopener" target="_blank">Réserver un échange <span class="arr">→</span></a><a class="btn btn-ghost" href="https://academie.reframe4impact.com/" rel="noopener" target="_blank">Parcours CBAM de l'Académie</a></div>
</div>
</div>
</div></div>
</main>"""


def build():
    tpl = TPL.read_text(encoding="utf-8")
    d = json.loads(DATA.read_text(encoding="utf-8"))
    out = re.sub(r"<main>.*?</main>", lambda m: main_html(d), tpl, count=1, flags=re.S)
    # <head> : titre, description, adresses
    out = re.sub(r"<title>.*?</title>", f"<title>{e(TITLE)}</title>", out, count=1)
    out = re.sub(r'(<meta property="og:title" content=")[^"]*', lambda m: m.group(1) + e(TITLE), out)
    out = re.sub(r'(<meta name="description" content=")[^"]*', lambda m: m.group(1) + e(DESC), out)
    out = re.sub(r'(<meta property="og:description" content=")[^"]*', lambda m: m.group(1) + e(DESC), out)
    out = re.sub(r'(<meta name="twitter:title" content=")[^"]*', lambda m: m.group(1) + e(TITLE), out)
    out = re.sub(r'(<meta name="twitter:description" content=")[^"]*', lambda m: m.group(1) + e(DESC), out)
    out = out.replace("https://reframe4impact.com/fr/academie/", URL)
    # pas de version anglaise pour l'instant
    out = re.sub(r'<link rel="alternate" hreflang="en"[^>]*>\n?', "", out)
    out = re.sub(r'<link rel="alternate" hreflang="x-default"[^>]*>\n?', "", out)
    out = out.replace('href="/en/academy/" hreflang="en"', 'href="/en/" hreflang="en"')
    out = out.replace('href="/fr/academie/" hreflang="fr"', 'href="/fr/reglementations/" hreflang="fr"')
    # navigation : plus de page courante
    out = out.replace('<a aria-current="page" class="acad" href="/fr/academie/">', '<a class="acad" href="/fr/academie/">')
    out = out.replace('<a href="/fr/reglementations/">Réglementations</a>', '<a aria-current="page" href="/fr/reglementations/">Réglementations</a>', 1)
    out = out.replace('<link rel="stylesheet" href="/assets/style.css">',
                      f'<link rel="stylesheet" href="/assets/style.css">\n<link rel="stylesheet" href="/assets/reglementations/carto.css?v={e(d["version"])}">\n{ROUTE}')
    # la cartographie garde son édition spéciale « La Route » (Familjen Grotesk), à la demande de Houda (22/12)
    out = out.replace("family=Archivo:wdth,wght@62..125,400..800&", "family=Familjen+Grotesk:wght@400;500;600;700&")
    out = out.replace('<meta name="theme-color" content="#FEFDFB">', '<meta name="theme-color" content="#F1EBDF">')
    out = out.replace('<script src="/assets/site.js" defer></script>',
                      f'<script src="/assets/site.js" defer></script>\n<script src="/assets/reglementations/carto.js?v={e(d["version"])}" defer></script>')
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(out, encoding="utf-8")
    print(f"OK {OUT.relative_to(ROOT)} ({len(d['textes'])} textes)")


if __name__ == "__main__":
    build()
