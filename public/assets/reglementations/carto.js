/* Cartographie réglementaire ReFrame 4Impact, page Maroc.
   Onglet 1 (par défaut) « Par profil d'entreprise » : profils > organismes et marchés (lignes orange) > textes > fiche sur place.
   Onglet 2 « Par organisme ou marché » : qui fixe les exigences > textes et référentiels > entreprises concernées, aide pas à pas à la demande.
   Puis prochaines échéances et fiches détaillées. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]; }); };
  var root = $("rg-app");
  if (!root) return;
  var D, byId = {}, regN = {}, profN = {};
  var S = { tab: "prof", prof: [], open: null, reg: null, txt: null, help: false };
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  var fdate = function (iso) { var p = iso.split("-"); return fmt.format(new Date(+p[0], +p[1] - 1, +p[2])); };
  var today = new Date().toISOString().slice(0, 10);
  var ACADEMIE = { "ue-cbam": "https://academie.reframe4impact.com/", "uk-cbam": "https://academie.reframe4impact.com/" };

  // Icônes au trait, angles vifs
  var I = 'viewBox="0 0 48 48" width="46" height="46" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="miter" stroke-linecap="square" aria-hidden="true"';
  var ICON = {
    cot: '<svg ' + I + '><path d="M6 17 24 7l18 10H6Z"/><path d="M8 40h32M6 44h36M11 21v15M37 21v15"/><path d="M15 33l5-5 4 3 7-8"/><path d="M27 23h4v4"/></svg>',
    ban: '<svg ' + I + '><path d="M6 17 24 7l18 10H6Z"/><circle cx="24" cy="13" r="1.6"/><path d="M8 40h32M6 44h36M11 21v15M19 21v15M29 21v15M37 21v15"/></svg>',
    ind: '<svg ' + I + '><path d="M5 42V24l9 5v-5l9 5v-5l9 5V9h6v33H5Z"/><path d="M10 34h5M19 34h5M28 34h5"/></svg>',
    exp: '<svg ' + I + '><path d="M6 30h36l-5 8H11l-5-8Z"/><path d="M14 30v-7h9v7M23 23h10v7M18 23v-5h6v5"/><path d="M4 43c3 0 3-2 6-2s3 2 6 2 3-2 6-2 3 2 6 2 3-2 6-2 3 2 6 2"/></svg>',
    pme: '<svg ' + I + '><path d="M7 19 10 8h28l3 11"/><path d="M7 19c0 3 2 4 4.2 4s4.2-1 4.2-4c0 3 2 4 4.2 4s4.2-1 4.2-4c0 3 2 4 4.2 4s4.2-1 4.2-4c0 3 2 4 4.2 4S41 22 41 19H7Z"/><path d="M9 23v19h30V23M14 42V30h8v12M27 30h7v6h-7z"/></svg>'
  };
  var FLAG = {
    ue: '<svg class="flag" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#1B3A93"/>' +
      [0,1,2,3,4,5,6,7,8,9,10,11].map(function (i) { var a = i * Math.PI / 6; return '<circle cx="' + (15 + 6 * Math.sin(a)).toFixed(2) + '" cy="' + (10 - 6 * Math.cos(a)).toFixed(2) + '" r=".9" fill="#F4C430"/>'; }).join("") + "</svg>",
    uk: '<svg class="flag" viewBox="0 0 60 40" aria-hidden="true"><rect width="60" height="40" fill="#012169"/><path d="M0 0l60 40M60 0 0 40" stroke="#fff" stroke-width="8"/><path d="M0 0l60 40M60 0 0 40" stroke="#C8102E" stroke-width="3"/><path d="M30 0v40M0 20h60" stroke="#fff" stroke-width="12"/><path d="M30 0v40M0 20h60" stroke="#C8102E" stroke-width="7"/></svg>'
  };

  fetch(root.getAttribute("data-src")).then(function (r) { return r.json(); }).then(init).catch(function () {
    $("rg-pcards").innerHTML = '<p class="rg-empty">La cartographie n\'a pas pu être chargée. Rechargez la page.</p>';
  });

  function init(data) {
    D = data;
    D.textes.forEach(function (t) { byId[t.id] = t; });
    D.regulateurs.forEach(function (r) { regN[r.id] = r.n; });
    D.profils.forEach(function (p) { profN[p.id] = p.n; });
    buildRows();
    dues();
    readHash();
    renderTabs();
    renderProf();
    renderOrg();
    root.addEventListener("click", onClick);
    root.addEventListener("keydown", onKey);
    if (window.ResizeObserver) new ResizeObserver(drawLines).observe($("rg-flow"));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawLines);
  }

  var byYear = function (a, b) { return a.y - b.y || a.n.localeCompare(b.n, "fr"); };
  function textsOf(reg) { return D.textes.filter(function (t) { return t.r.indexOf(reg) >= 0; }).sort(byYear); }
  function nextDate(t) { var f = t.dates.filter(function (d) { return d.d >= today; }); return f.length ? f[0] : null; }

  /* ---------- Onglets ---------- */
  function renderTabs() {
    ["prof", "org"].forEach(function (k) {
      var on = S.tab === k, t = $("rg-tab-" + k);
      t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1;
      $("rg-p-" + k).hidden = !on;
    });
    if (S.tab === "prof") drawLines();
  }

  /* ---------- Onglet 1 : par profil ---------- */
  function renderProf() {
    $("rg-pcards").innerHTML = D.profils.map(function (p) {
      var on = S.prof.indexOf(p.id) >= 0;
      return '<button type="button" class="rg-pc" data-prof="' + p.id + '" aria-pressed="' + on + '">' + ICON[p.id] + "<b>" + esc(p.n) + "</b></button>";
    }).join("");
    var box = $("rg-markets");
    box.classList.toggle("empty", !S.prof.length);
    if (!S.prof.length) { box.innerHTML = '<p class="rg-pick">Choisissez un ou plusieurs profils : les textes qui peuvent vous concerner s\'affichent ici, regroupés par organisme ou marché.</p>'; drawLines(); writeHash(); return; }
    var list = D.textes.filter(function (t) { return t.p.some(function (x) { return S.prof.indexOf(x) >= 0; }); });
    var groups = D.regulateurs.map(function (r) {
      return { r: r, t: list.filter(function (t) { return t.r[0] === r.id; }).sort(byYear) };
    }).filter(function (g) { return g.t.length; });
    box.innerHTML = groups.map(function (g) {
      return '<section class="rg-mk" data-mk="' + g.r.id + '"><header>' + (FLAG[g.r.id] || "") + "<h2>" + esc(g.r.n) + '</h2><span class="n">' + g.t.length + (g.t.length > 1 ? " textes" : " texte") + "</span></header>" +
        g.t.map(function (t) {
          var open = S.open === t.id;
          return '<div class="rg-it' + (open ? " open" : "") + '"><button type="button" class="rg-itb" data-open-it="' + t.id + '" aria-expanded="' + open + '" aria-controls="f-' + t.id + '"><span><b>' + esc(t.n) + "</b><small>" + esc(t.sous) + '</small></span><i class="chev" aria-hidden="true"></i></button>' +
            (open ? fiche(t) : "") + "</div>";
        }).join("") + "</section>";
    }).join("");
    drawLines();
    writeHash();
  }

  function fiche(t) {
    var li = function (arr) { return "<ul>" + arr.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>"; };
    var fut = t.dates.filter(function (d) { return d.d >= today; });
    var dates = fut.length ? fut : t.dates;
    return '<div class="rg-fiche" id="f-' + t.id + '">' +
      '<p class="st"><i class="sw ' + t.s + '"></i>' + esc(D.statuts[t.s]) + "</p>" +
      "<p>" + esc(t.d) + "</p>" +
      "<h3>Qui est concerné</h3><p>" + esc(t.qui) + "</p>" +
      (dates.length ? "<h3>" + (fut.length ? "Échéances" : "Dates clés") + '</h3><ul class="rg-dates">' + dates.map(function (d) { return '<li><time datetime="' + d.d + '">' + fdate(d.d) + "</time><span>" + esc(d.l) + "</span></li>"; }).join("") + "</ul>" : "") +
      (t.obl.length ? "<h3>Comment se préparer</h3>" + li(t.obl) : "") +
      (t.exp ? '<p class="exp"><b>Pour un exportateur :</b> ' + esc(t.exp) + "</p>" : "") +
      (t.note ? '<p class="note">' + esc(t.note) + "</p>" : "") +
      "<h3>Sources</h3><ul>" + t.src.map(function (s) { return '<li><a href="' + esc(s.u) + '" target="_blank" rel="noopener">' + esc(s.t) + " ↗</a></li>"; }).join("") + "</ul>" +
      (ACADEMIE[t.id] ? '<p><a class="btn btn-primary" href="' + ACADEMIE[t.id] + '" target="_blank" rel="noopener">Découvrir le parcours <span class="arr">→</span></a></p>' : "") +
      "</div>";
  }

  // Lignes orange : des profils choisis vers chaque organisme ou marché
  function drawLines() {
    var sv = $("rg-lines"); if (!sv || !D) return;
    if (S.tab !== "prof" || !S.prof.length) { sv.innerHTML = ""; return; }
    var fb = $("rg-flow").getBoundingClientRect();
    var cards = S.prof.map(function (id) { return root.querySelector('[data-prof="' + id + '"]'); }).filter(Boolean);
    var boxes = Array.prototype.slice.call(root.querySelectorAll(".rg-mk"));
    if (!cards.length || !boxes.length) { sv.innerHTML = ""; return; }
    var top = Math.max.apply(null, cards.map(function (c) { return c.getBoundingClientRect().bottom; })) - fb.top;
    var firstRow = Math.min.apply(null, boxes.map(function (b) { return b.getBoundingClientRect().top; })) - fb.top;
    var bus = top + (firstRow - top) / 2;
    var o = [], xs = [];
    var dot = function (x, y) { o.push('<rect x="' + (x - 3.5) + '" y="' + (y - 3.5) + '" width="7" height="7"/>'); };
    cards.forEach(function (c) { var r = c.getBoundingClientRect(), x = r.left + r.width / 2 - fb.left; xs.push(x); o.push('<path d="M' + x + "," + (r.bottom - fb.top) + "V" + bus + '"/>'); dot(x, bus); });
    boxes.forEach(function (b) {
      var r = b.getBoundingClientRect(), x = r.left + Math.min(r.width / 2, 60) - fb.left, y = r.top - fb.top;
      xs.push(x);
      if (y - bus < 70) { o.push('<path d="M' + x + "," + bus + "V" + y + '"/>'); dot(x, y); }
    });
    o.push('<path d="M' + Math.min.apply(null, xs) + "," + bus + "H" + Math.max.apply(null, xs) + '"/>');
    // marchés sur une deuxième rangée : une descente le long de la marge gauche
    var low = boxes.filter(function (b) { return b.getBoundingClientRect().top - fb.top - bus >= 70; });
    if (low.length) {
      var lx = 6;
      var ly = Math.max.apply(null, low.map(function (b) { var r = b.getBoundingClientRect(); return r.top - fb.top + 22; }));
      o.push('<path d="M' + Math.min.apply(null, xs) + "," + bus + "H" + lx + "V" + ly + '"/>');
      low.forEach(function (b) { var r = b.getBoundingClientRect(), y = r.top - fb.top + 22; o.push('<path d="M' + lx + "," + y + "H" + (r.left - fb.left) + '"/>'); dot(r.left - fb.left, y); });
    }
    sv.innerHTML = o.join("");
  }

  /* ---------- Onglet 2 : par organisme ou marché ---------- */
  function renderOrg() {
    $("rg-help").hidden = !S.help;
    $("rg-help-t").setAttribute("aria-expanded", S.help);
    $("rg-help-t").textContent = S.help ? "Masquer l'aide" : "Afficher l'aide pas à pas";
    $("rg-regs").innerHTML = D.regulateurs.map(function (r) {
      var n = textsOf(r.id).length;
      return '<button type="button" class="rg-box reg" data-reg="' + r.id + '" aria-pressed="' + (S.reg === r.id) + '">' + (FLAG[r.id] || "") +
        "<b>" + esc(r.n) + "</b><small>" + esc(r.s) + '</small><span class="ct">' + n + (n > 1 ? " textes" : " texte") + "</span></button>";
    }).join("");
    var t = S.txt ? byId[S.txt] : null;
    // étape 2
    if (!S.reg) {
      $("rg-txh").textContent = "";
      $("rg-texts").innerHTML = "";
    } else {
      $("rg-txh").textContent = regN[S.reg];
      $("rg-texts").innerHTML = textsOf(S.reg).map(function (x) {
        return '<button type="button" class="rg-box txt" data-txt="' + x.id + '" aria-pressed="' + (S.txt === x.id) + '"><b>' + esc(x.n) + "</b><small>" + esc(x.sous) + '</small><small class="st"><i class="sw ' + x.s + '"></i>' + esc(D.statuts[x.s]) + "</small></button>";
      }).join("");
    }
    // étape 3
    $("rg-profs").innerHTML = !t ? "" : D.profils.map(function (p) {
      var on = t.p.indexOf(p.id) >= 0;
      return '<div class="rg-box prof' + (on ? " on" : "") + '">' + ICON[p.id] + "<b>" + esc(p.n) + "</b>" + (on ? '<small class="chk">À vérifier</small>' : "") + "</div>";
    }).join("");
    // zones vides masquées hors aide
    $("rg-s2").hidden = !S.reg && !S.help; $("rg-a1").hidden = $("rg-s2").hidden;
    $("rg-s3").hidden = !t && !S.help; $("rg-a2").hidden = $("rg-s3").hidden;
    $("rg-a1").classList.toggle("on", !!S.reg); $("rg-a2").classList.toggle("on", !!t);
    // consignes de l'aide
    var h = { 1: "Sélectionnez un organisme ou un marché pour afficher les textes associés.",
      2: S.reg ? "Sélectionnez un texte pour identifier les entreprises concernées." : "Les textes associés à votre sélection apparaîtront ici.",
      3: t ? "Ce texte est susceptible de concerner les profils suivants." : "Les profils d'entreprises concernés seront mis en évidence ici." };
    root.querySelectorAll(".rg-hint").forEach(function (p) { p.textContent = h[p.getAttribute("data-h")]; p.hidden = !S.help; });
    card(t);
    writeHash();
  }

  function card(t) {
    var c = $("rg-card");
    if (!t) { c.className = "rg-card"; c.hidden = true; c.innerHTML = ""; return; }
    c.hidden = false;
    var list = textsOf(S.reg), i = list.indexOf(t), nd = nextDate(t);
    c.className = "rg-card";
    c.innerHTML =
      '<p class="st"><i class="sw ' + t.s + '"></i>' + esc(D.statuts[t.s]) + (nd ? ' <span class="nx">Prochaine échéance : ' + fdate(nd.d) + "</span>" : "") + "</p>" +
      "<h3>" + esc(t.n) + '</h3><p class="ref">' + esc(t.titre) + "</p>" +
      '<p class="lead">' + esc(t.d) + "</p>" +
      (t.exp ? '<p class="exp"><b>Pour un exportateur :</b> ' + esc(t.exp) + "</p>" : "") +
      (ACADEMIE[t.id] ? '<p><a class="btn btn-primary" href="' + ACADEMIE[t.id] + '" target="_blank" rel="noopener">Découvrir le parcours <span class="arr">→</span></a></p>' : "") +
      '<div class="rg-nav">' +
      '<button type="button" class="rg-btn" data-step="-1"' + (i <= 0 ? " disabled" : "") + ">← Texte précédent</button>" +
      '<span class="rg-pos">' + (i + 1) + " sur " + list.length + "</span>" +
      '<button type="button" class="rg-btn primary" data-step="1"' + (i >= list.length - 1 ? " disabled" : "") + ">Texte suivant →</button>" +
      '<a class="rg-link" href="#t-' + t.id + '" data-open="' + t.id + '">Fiche complète et sources</a></div>';
  }

  /* ---------- Événements ---------- */
  function onClick(e) {
    var b = e.target.closest("[role=tab],[data-prof],[data-open-it],[data-reg],[data-txt],[data-step],[data-open],#rg-reset,#rg-help-t");
    if (!b) return;
    if (b.getAttribute("role") === "tab") { S.tab = b.id.replace("rg-tab-", ""); renderTabs(); writeHash(); return; }
    if (b.id === "rg-reset") { S.prof = []; S.open = null; S.reg = null; S.txt = null; renderProf(); renderOrg(); return; }
    if (b.id === "rg-help-t") { S.help = !S.help; renderOrg(); return; }
    if (b.hasAttribute("data-prof")) {
      var id = b.getAttribute("data-prof"), k = S.prof.indexOf(id);
      if (k >= 0) S.prof.splice(k, 1); else S.prof.push(id);
      S.open = null; renderProf();
      var f = root.querySelector('[data-prof="' + id + '"]'); if (f) f.focus();
      return;
    }
    if (b.hasAttribute("data-open-it")) {
      var t = b.getAttribute("data-open-it");
      S.open = S.open === t ? null : t; renderProf();
      var nb = root.querySelector('[data-open-it="' + t + '"]'); if (nb) nb.focus();
      return;
    }
    if (b.hasAttribute("data-reg")) {
      var r = b.getAttribute("data-reg");
      S.reg = S.reg === r ? null : r; S.txt = null; renderOrg();
      var rb = root.querySelector('[data-reg="' + r + '"]'); if (rb) rb.focus();
      return;
    }
    if (b.hasAttribute("data-txt")) {
      var x = b.getAttribute("data-txt");
      S.txt = S.txt === x ? null : x; renderOrg();
      var xb = root.querySelector('[data-txt="' + x + '"]'); if (xb) xb.focus();
      if (S.txt) reveal();
      return;
    }
    if (b.hasAttribute("data-step")) {
      var list = textsOf(S.reg), i = list.indexOf(byId[S.txt]) + (+b.getAttribute("data-step"));
      if (list[i]) { S.txt = list[i].id; renderOrg(); var sb = $("rg-card").querySelector('[data-step="' + b.getAttribute("data-step") + '"]'); if (sb && !sb.disabled) sb.focus(); }
      return;
    }
    if (b.hasAttribute("data-open")) { e.preventDefault(); openRow(b.getAttribute("data-open")); }
  }
  function onKey(e) {
    var t = e.target; if (t.getAttribute("role") !== "tab") return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      S.tab = S.tab === "prof" ? "org" : "prof"; renderTabs(); $("rg-tab-" + S.tab).focus(); writeHash(); e.preventDefault();
    }
  }
  function reveal() {
    var c = $("rg-card"), r = c.getBoundingClientRect();
    if (r.top > window.innerHeight - 80) $("rg-s3").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }

  /* ---------- Échéances et fiches ---------- */
  function dues() {
    var out = [];
    D.textes.forEach(function (t) { t.dates.forEach(function (d) { if (d.d >= today) out.push({ t: t, d: d }); }); });
    out.sort(function (a, b) { return a.d.d < b.d.d ? -1 : 1; });
    $("rg-dues").innerHTML = out.slice(0, 8).map(function (o) {
      return '<a href="#t-' + o.t.id + '" data-open="' + o.t.id + '"><span class="when">' + fdate(o.d.d) + '</span><span class="what">' + esc(o.t.n) + '</span><span class="lbl">' + esc(o.d.l) + "</span></a>";
    }).join("");
  }

  function buildRows() {
    var sec = {}, th = {};
    D.secteurs.forEach(function (s) { sec[s.code] = s.nom; });
    D.themes.forEach(function (s) { th[s.code] = s.nom; });
    var ordered = D.textes.slice().sort(byYear);
    $("rg-nlist").textContent = "(" + ordered.length + ")";
    var li = function (arr) { return "<ul>" + arr.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>"; };
    $("rg-rows").innerHTML = ordered.map(function (t) {
      var sectTxt = t.sect.indexOf("tous") >= 0 ? "Tous les secteurs" : t.sect.map(function (c) { return sec[c]; }).join(", ");
      return '<details class="rg-row" id="t-' + t.id + '"><summary>' +
        '<div class="y">' + t.y + "</div>" +
        "<div><h3>" + esc(t.n) + '</h3><p class="ref">' + esc(t.titre) + '</p><span class="rg-more">Voir le détail et les sources</span></div>' +
        '<div class="rg-tags"><span class="rg-tag j">' + esc(t.j === "MA" ? "Maroc" : regN[t.r[0]]) + '</span><span class="rg-tag st"><i class="sw ' + t.s + '"></i>' + esc(D.statuts[t.s]) + "</span>" + (t.due ? '<span class="rg-tag due">' + t.due + "</span>" : "") + "</div></summary>" +
        '<div class="rg-body">' +
        '<p class="full">' + esc(t.d) + "</p>" +
        (t.note ? '<p class="note full">' + esc(t.note) + "</p>" : "") +
        "<div><h4>Référence</h4><p>" + esc(t.ref) + "</p></div>" +
        "<div><h4>Porté par</h4><p>" + t.r.map(function (x) { return esc(regN[x]); }).join(", ") + "</p></div>" +
        "<div><h4>Qui est concerné</h4><p>" + esc(t.qui) + '</p><p style="margin-top:6px;color:var(--muted)">' + t.p.map(function (x) { return esc(profN[x]); }).join(", ") + "</p></div>" +
        "<div><h4>Secteurs et thèmes</h4><p>" + esc(sectTxt) + "<br>" + t.themes.map(function (c) { return esc(th[c]); }).join(", ") + "</p></div>" +
        (t.obl.length ? '<div class="full"><h4>Ce que ça implique</h4>' + li(t.obl) + "</div>" : "") +
        (t.dates.length ? '<div><h4>Dates clés</h4><ul class="rg-dates">' + t.dates.map(function (d) { return '<li><time datetime="' + d.d + '">' + fdate(d.d) + "</time><span>" + esc(d.l) + "</span></li>"; }).join("") + "</ul></div>" : "") +
        "<div><h4>Sources</h4><ul>" + t.src.map(function (s) { return '<li><a href="' + esc(s.u) + '" target="_blank" rel="noopener">' + esc(s.t) + " ↗</a></li>"; }).join("") + "</ul></div>" +
        (t.exp ? '<div class="full exp"><h4>Pour un exportateur</h4><p>' + esc(t.exp) + "</p></div>" : "") +
        (ACADEMIE[t.id] ? '<div class="full"><a class="btn btn-primary" href="' + ACADEMIE[t.id] + '" target="_blank" rel="noopener">Découvrir le parcours <span class="arr">→</span></a></div>' : "") +
        "</div></details>";
    }).join("");
  }

  function openRow(id) {
    var r = $("t-" + id); if (!r) return;
    r.open = true;
    r.classList.remove("flash"); void r.offsetWidth; r.classList.add("flash");
    r.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }

  /* ---------- Adresse partageable ---------- */
  // #profil=exp,pme  |  #qui=bam&texte=bam-2w2025  |  #t-<id>
  function writeHash() {
    var h = "";
    if (S.tab === "prof" && S.prof.length) h = "#profil=" + S.prof.join(",");
    if (S.tab === "org") h = "#qui=" + (S.reg || "") + (S.txt ? "&texte=" + S.txt : "");
    if (h === "#qui=") h = "#organismes";
    if (location.hash !== h && !/^#t-/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search + h);
  }
  function readHash() {
    var h = location.hash.slice(1);
    if (/^t-/.test(h)) { setTimeout(function () { openRow(h.slice(2)); }, 60); return; }
    if (h === "organismes") { S.tab = "org"; return; }
    h.split("&").forEach(function (kv) {
      var p = kv.split("="), v = decodeURIComponent(p[1] || "");
      if (p[0] === "profil") S.prof = v.split(",").filter(function (x) { return profN[x]; });
      if (p[0] === "qui" && regN[v]) { S.tab = "org"; S.reg = v; }
      if (p[0] === "texte" && byId[v]) { S.tab = "org"; S.txt = v; }
    });
    if (S.txt && (!S.reg || byId[S.txt].r.indexOf(S.reg) < 0)) S.reg = byId[S.txt].r[0];
  }
})();
