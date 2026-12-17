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

TITLE = "Cartographie réglementaire ESG · Maroc et export · ReFrame 4Impact"
DESC = ("Les réglementations durabilité et ESG qui s'appliquent aux entreprises marocaines et aux "
        "exportateurs vers l'Union européenne : textes, dates d'application, profils et secteurs concernés, sources officielles.")
URL = "https://reframe4impact.com/fr/reglementations/"

e = html.escape


def main_html(d):
    statuts = d["statuts"]
    noscript = "".join(
        f"<li><strong>{e(t['n'])}</strong> ({t['y']}, {e(statuts[t['s']].lower())}) : {e(t['d'])} "
        f"<a href=\"{e(t['src'][0]['u'])}\">Source</a></li>"
        for t in sorted(d["textes"], key=lambda t: (t["y"], t["n"]))
    )
    pays = (
        '<button type="button" class="chip" aria-pressed="true">Maroc</button>'
        '<button type="button" class="chip" disabled>Tunisie <small>bientôt</small></button>'
        '<button type="button" class="chip" disabled>Sénégal <small>bientôt</small></button>'
        '<button type="button" class="chip" disabled>Côte d\'Ivoire <small>bientôt</small></button>'
    )
    return f"""<main id="rg-app" data-src="/assets/reglementations/data.json?v={e(d['version'])}">
<section class="rg-hero"><div class="wrap">
<p class="eyebrow" style="color:var(--green)">Cartographie réglementaire</p>
<h1 style="margin-top:16px">Qui impose <mark>quoi</mark>, à qui, et à partir de quand.</h1>
<p class="lead">Les réglementations durabilité et ESG qui s'appliquent aux entreprises au Maroc, et celles de leurs marchés d'export. Choisissez votre profil et votre secteur, faites défiler les années, ouvrez une fiche pour lire le détail et la source officielle.</p>
<div class="rg-country" role="group" aria-label="Pays"><span class="lbl">Pays</span>{pays}</div>
</div></section>

<div class="rg-bar" role="region" aria-label="Filtres"><div class="wrap">
<label for="rg-prof">Profil <select id="rg-prof"></select></label>
<label for="rg-sect">Secteur <select id="rg-sect"></select></label>
<div class="rg-seg" role="group" aria-label="Origine des textes">
<button type="button" class="chip" data-orig="all" aria-pressed="true">Tous les textes</button>
<button type="button" class="chip" data-orig="MA" aria-pressed="false">Textes marocains</button>
<button type="button" class="chip" data-orig="ext" aria-pressed="false">Marchés d'export</button>
</div>
<button type="button" class="rg-reset" id="rg-reset">Réinitialiser</button>
</div></div>

<section class="block" style="padding-top:36px"><div class="wrap" style="display:block">
<p class="eyebrow">La frise</p>
<div class="rg-time">
<div class="rg-year" id="rg-yv" aria-live="polite">2026</div>
<div class="rg-slide"><input type="range" id="rg-yr" min="2003" max="2030" step="1" value="2026" aria-label="Année"><button type="button" class="rg-play" id="rg-play">Lecture</button></div>
<div class="rg-ticks" aria-hidden="true"><span>2003</span><span>2010</span><span>2017</span><span>2024</span><span>2030</span></div>
</div>
<div class="rg-count" id="rg-count"></div>

<div class="rg-map" aria-label="Carte des régulateurs, textes et profils concernés">
<svg id="rg-sv" aria-hidden="true"></svg>
<div class="rg-cols" id="rg-cols">
<div class="rg-cw"><p class="rg-ch">Qui l'impose</p><div class="rg-col side" id="rg-cr"></div></div>
<div class="rg-cw"><p class="rg-ch">Texte</p><div class="rg-col" id="rg-ct"></div></div>
<div class="rg-cw"><p class="rg-ch">Qui est concerné</p><div class="rg-col side" id="rg-cp"></div></div>
</div>
</div>
<p class="rg-hint">Touchez un régulateur ou un profil pour voir ses liens, un texte pour ouvrir sa fiche. Les pastilles orange indiquent la prochaine échéance.</p>
</div></section>

<section class="block"><div class="wrap" style="display:block">
<p class="eyebrow">À venir</p>
<h2 style="font-size:clamp(28px,3.4vw,40px);margin:12px 0 22px">Les prochaines échéances</h2>
<div class="rg-due" id="rg-dues"></div>
</div></section>

<section class="block"><div class="wrap" style="display:block">
<p class="eyebrow">Les fiches · <span id="rg-nlist"></span></p>
<h2 style="font-size:clamp(28px,3.4vw,40px);margin:12px 0 22px">Le détail de chaque texte</h2>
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
<div style="display:flex;flex-wrap:wrap;gap:12px"><a class="btn btn-primary" href="https://calendly.com/contact-reframe4impact/30min" rel="noopener" target="_blank">Réserver un échange <span class="arr">→</span></a><a class="btn btn-ghost" href="https://academie-reframe4impact.netlify.app/" rel="noopener" target="_blank">Parcours CBAM de l'Académie</a></div>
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
    out = out.replace('<link rel="stylesheet" href="/assets/style.css">',
                      f'<link rel="stylesheet" href="/assets/style.css">\n<link rel="stylesheet" href="/assets/reglementations/carto.css?v={e(d["version"])}">')
    out = out.replace('<script src="/assets/site.js" defer></script>',
                      f'<script src="/assets/site.js" defer></script>\n<script src="/assets/reglementations/carto.js?v={e(d["version"])}" defer></script>')
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(out, encoding="utf-8")
    print(f"OK {OUT.relative_to(ROOT)} ({len(d['textes'])} textes)")


if __name__ == "__main__":
    build()
