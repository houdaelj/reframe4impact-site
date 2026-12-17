/* Cartographie réglementaire ReFrame 4Impact : charge data.json et construit filtres, frise, carte, échéances et fiches. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]; }); };
  var root = $("rg-app");
  if (!root) return;
  var MIN = 2003, MAX = 2030;
  var D, byId = {};
  var S = { year: new Date().getFullYear(), prof: null, reg: null, sect: "tous", orig: "all", cur: null };
  var timer = null;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" });
  var fdate = function (iso) { var p = iso.split("-"); return fmt.format(new Date(+p[0], +p[1] - 1, +p[2])); };
  var isExt = function (t) { return t.j !== "MA"; };

  fetch(root.getAttribute("data-src")).then(function (r) { return r.json(); }).then(init).catch(function () {
    $("rg-rows").innerHTML = '<p class="rg-empty">La cartographie n\'a pas pu être chargée. Rechargez la page.</p>';
  });

  function init(data) {
    D = data;
    D.textes.forEach(function (t) { byId[t.id] = t; });
    if (S.year > MAX) S.year = MAX;
    if (S.year < MIN) S.year = MIN;
    $("rg-yr").value = S.year;
    // filtres
    $("rg-prof").innerHTML = '<option value="">Tous les profils</option>' + D.profils.map(function (p) { return '<option value="' + p.id + '">' + esc(p.n) + "</option>"; }).join("");
    $("rg-sect").innerHTML = '<option value="tous">Tous les secteurs</option>' + D.secteurs.map(function (s) { return '<option value="' + s.code + '">' + esc(s.nom) + "</option>"; }).join("");
    // carte : colonnes latérales
    $("rg-cr").innerHTML = D.regulateurs.map(function (r) {
      return '<button type="button" class="rg-side' + (r.id === "ue" || r.id === "uk" ? " ext" : "") + '" id="r-' + r.id + '" data-k="reg" data-id="' + r.id + '" aria-pressed="false">' + esc(r.n) + "<small>" + esc(r.s) + "</small></button>";
    }).join("");
    $("rg-cp").innerHTML = D.profils.map(function (p) {
      return '<button type="button" class="rg-side" id="p-' + p.id + '" data-k="prof" data-id="' + p.id + '" aria-pressed="false">' + esc(p.n) + "<small>" + esc(p.s) + "</small></button>";
    }).join("");
    buildNodes();
    buildRows();
    bind();
    readHash();
    update();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
    if (window.ResizeObserver) new ResizeObserver(draw).observe($("rg-cols"));
  }

  function buildNodes() {
    var list = D.textes.filter(origOk);
    var ma = list.filter(function (t) { return !isExt(t); }), ex = list.filter(isExt);
    var node = function (t) {
      return '<button type="button" class="rg-node ' + t.s + '" id="n-' + t.id + '" data-id="' + t.id + '"><b>' + esc(t.n) + "</b>" + (t.due ? '<span class="due">' + t.due + "</span>" : "") + "<i>" + t.y + "</i></button>";
    };
    var h = "";
    if (ma.length) h += (ex.length ? '<p class="rg-group">Textes marocains</p>' : "") + ma.map(node).join("");
    if (ex.length) h += '<p class="rg-group">Marchés d\'export</p>' + ex.map(node).join("");
    $("rg-ct").innerHTML = h;
  }

  function buildRows() {
    var st = D.statuts, sec = {}, th = {};
    D.secteurs.forEach(function (s) { sec[s.code] = s.nom; });
    D.themes.forEach(function (s) { th[s.code] = s.nom; });
    var regN = {}; D.regulateurs.forEach(function (r) { regN[r.id] = r.n; });
    var profN = {}; D.profils.forEach(function (p) { profN[p.id] = p.n; });
    var ordered = D.textes.slice().sort(function (a, b) { return a.y - b.y || a.n.localeCompare(b.n, "fr"); });
    $("rg-rows").innerHTML = ordered.map(function (t) {
      var sectTxt = t.sect.indexOf("tous") >= 0 ? "Tous les secteurs" : t.sect.map(function (c) { return sec[c]; }).join(", ");
      var li = function (arr) { return "<ul>" + arr.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>"; };
      return '<details class="rg-row" id="t-' + t.id + '"><summary>' +
        '<div class="y">' + t.y + "</div>" +
        "<div><h3>" + esc(t.n) + '</h3><p class="ref">' + esc(t.titre) + '</p><p class="short">' + esc(t.d) + '</p><span class="rg-more">Voir le détail et les sources</span></div>' +
        '<div class="rg-tags"><span class="rg-tag j">' + esc(regN[t.r[0]] && t.j !== "MA" ? regN[t.r[0]] : "Maroc") + '</span><span class="rg-tag st"><i class="sw ' + t.s + '"></i>' + esc(st[t.s]) + "</span>" + (t.due ? '<span class="rg-tag due">' + t.due + "</span>" : "") +
        t.p.map(function (x) { return '<span class="rg-tag">' + esc(profN[x]) + "</span>"; }).join("") + "</div></summary>" +
        '<div class="rg-body">' +
        (t.note ? '<p class="note full">' + esc(t.note) + "</p>" : "") +
        "<div><h4>Référence</h4><p>" + esc(t.ref) + "</p></div>" +
        "<div><h4>Porté par</h4><p>" + t.r.map(function (x) { return esc(regN[x]); }).join(", ") + "</p></div>" +
        "<div><h4>Qui est concerné</h4><p>" + esc(t.qui) + "</p></div>" +
        "<div><h4>Secteurs et thèmes</h4><p>" + esc(sectTxt) + "<br>" + t.themes.map(function (c) { return esc(th[c]); }).join(", ") + "</p></div>" +
        (t.obl.length ? '<div class="full"><h4>Ce que ça implique</h4>' + li(t.obl) + "</div>" : "") +
        (t.dates.length ? '<div><h4>Dates clés</h4><ul class="rg-dates">' + t.dates.map(function (d) { return '<li><time datetime="' + d.d + '">' + fdate(d.d) + "</time><span>" + esc(d.l) + "</span></li>"; }).join("") + "</ul></div>" : "") +
        "<div><h4>Sources</h4><ul>" + t.src.map(function (s) { return '<li><a href="' + esc(s.u) + '" target="_blank" rel="noopener">' + esc(s.t) + " ↗</a></li>"; }).join("") + "</ul></div>" +
        (t.exp ? '<div class="full exp"><h4>Pour un exportateur</h4><p>' + esc(t.exp) + "</p></div>" : "") +
        (t.academie ? '<div class="full"><a class="btn btn-primary" href="' + esc(t.academie) + '" target="_blank" rel="noopener">Suivre le parcours de l\'Académie <span class="arr">→</span></a></div>' : "") +
        "</div></details>";
    }).join("");
  }

  function origOk(t) { return S.orig === "all" || (S.orig === "MA" ? !isExt(t) : isExt(t)); }
  function match(t) {
    if (S.prof && t.p.indexOf(S.prof) < 0) return false;
    if (S.reg && t.r.indexOf(S.reg) < 0) return false;
    if (S.sect !== "tous" && t.sect.indexOf("tous") < 0 && t.sect.indexOf(S.sect) < 0) return false;
    return true;
  }

  function update() {
    $("rg-yv").textContent = S.year;
    $("rg-yr").value = S.year;
    D.textes.forEach(function (t) {
      var n = $("n-" + t.id);
      if (n) {
        n.classList.toggle("fut", t.y > S.year);
        n.classList.toggle("dim", t.y <= S.year && !match(t));
        n.classList.toggle("sel", S.cur === t.id);
      }
      $("t-" + t.id).classList.toggle("dim", !(origOk(t) && match(t)));
    });
    document.querySelectorAll("#rg-ct .rg-group").forEach(function (g) {
      var any = false, n = g.nextElementSibling;
      while (n && !n.classList.contains("rg-group")) { if (!n.classList.contains("dim") && !n.classList.contains("fut")) any = true; n = n.nextElementSibling; }
      g.classList.toggle("empty", !any);
    });
    D.regulateurs.forEach(function (r) { $("r-" + r.id).setAttribute("aria-pressed", S.reg === r.id); });
    D.profils.forEach(function (p) { $("p-" + p.id).setAttribute("aria-pressed", S.prof === p.id); });
    $("rg-prof").value = S.prof || "";
    $("rg-sect").value = S.sect;
    document.querySelectorAll("[data-orig]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-orig") === S.orig); });
    // compteurs
    var v = D.textes.filter(function (t) { return origOk(t) && match(t) && t.y <= S.year; });
    var c = function (s) { return v.filter(function (t) { return t.s === s; }).length; };
    var who = [];
    if (S.prof) who.push(D.profils.filter(function (p) { return p.id === S.prof; })[0].n.toLowerCase());
    if (S.sect !== "tous") who.push(D.secteurs.filter(function (s) { return s.code === S.sect; })[0].nom.toLowerCase());
    if (S.reg) who.push("porté par " + D.regulateurs.filter(function (r) { return r.id === S.reg; })[0].n);
    $("rg-count").innerHTML = "<span><b>En " + S.year + (who.length ? " · " + esc(who.join(" · ")) : "") + " :</b></span>" +
      ["force", "avenir", "prep", "vol"].map(function (s) { return '<span><i class="sw ' + s + '"></i>' + c(s) + " " + esc(D.statuts[s].toLowerCase()) + "</span>"; }).join("");
    var nl = D.textes.filter(function (t) { return origOk(t) && match(t); }).length;
    $("rg-nlist").textContent = nl + (nl > 1 ? " textes" : " texte");
    dues();
    draw();
    writeHash();
  }

  function dues() {
    var today = new Date().toISOString().slice(0, 10), out = [];
    D.textes.forEach(function (t) {
      if (!origOk(t) || !match(t)) return;
      t.dates.forEach(function (d) { if (d.d >= today) out.push({ t: t, d: d }); });
    });
    out.sort(function (a, b) { return a.d.d < b.d.d ? -1 : 1; });
    $("rg-dues").innerHTML = out.length ? out.slice(0, 8).map(function (o) {
      return '<a href="#t-' + o.t.id + '" data-open="' + o.t.id + '"><span class="when">' + fdate(o.d.d) + '</span><span class="what">' + esc(o.t.n) + '</span><span class="lbl">' + esc(o.d.l) + "</span></a>";
    }).join("") : '<p class="rg-empty">Aucune échéance à venir pour cette sélection.</p>';
  }

  function draw() {
    var sv = $("rg-sv"); if (!sv || !D) return;
    var box = sv.getBoundingClientRect(), o = [];
    var pt = function (el, right) { var b = el.getBoundingClientRect(); return [(right ? b.right : b.left) - box.left, b.top + b.height / 2 - box.top]; };
    var cv = function (a, b) { var dx = (b[0] - a[0]) * 0.5; return "M" + a[0] + "," + a[1] + "C" + (a[0] + dx) + "," + a[1] + " " + (b[0] - dx) + "," + b[1] + " " + b[0] + "," + b[1]; };
    var sel = S.prof || S.reg || S.sect !== "tous";
    D.textes.forEach(function (t) {
      var n = $("n-" + t.id); if (!n || t.y > S.year) return;
      var on = match(t), hot = S.cur === t.id || (sel && on);
      var cls = "l" + (t.s === "prep" ? " prep" : "") + (hot ? " hot" : sel && !on ? " cold" : "");
      t.r.forEach(function (x) { o.push('<path class="' + cls + '" d="' + cv(pt($("r-" + x), 1), pt(n, 0)) + '"/>'); });
      t.p.forEach(function (x) { o.push('<path class="' + cls + '" d="' + cv(pt(n, 1), pt($("p-" + x), 0)) + '"/>'); });
    });
    sv.innerHTML = o.join("");
  }

  function openRow(id) {
    var r = $("t-" + id); if (!r) return;
    if (r.classList.contains("dim")) { S.prof = null; S.reg = null; S.sect = "tous"; S.orig = "all"; buildNodes(); update(); }
    r.open = true;
    r.classList.remove("flash"); void r.offsetWidth; r.classList.add("flash");
    r.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }

  function stop() { clearInterval(timer); timer = null; $("rg-play").textContent = "Lecture"; }

  function bind() {
    $("rg-yr").addEventListener("input", function (e) { S.year = +e.target.value; update(); });
    $("rg-play").addEventListener("click", function () {
      if (timer) { stop(); return; }
      if (S.year >= MAX) S.year = MIN;
      $("rg-play").textContent = "Pause";
      timer = setInterval(function () { S.year++; update(); if (S.year >= MAX) stop(); }, reduce ? 150 : 400);
    });
    $("rg-prof").addEventListener("change", function (e) { S.prof = e.target.value || null; S.cur = null; update(); });
    $("rg-sect").addEventListener("change", function (e) { S.sect = e.target.value; S.cur = null; update(); });
    document.querySelectorAll("[data-orig]").forEach(function (b) {
      b.addEventListener("click", function () { S.orig = b.getAttribute("data-orig"); S.cur = null; buildNodes(); update(); });
    });
    $("rg-reset").addEventListener("click", function () { S.prof = null; S.reg = null; S.sect = "tous"; S.orig = "all"; S.cur = null; buildNodes(); update(); });
    $("rg-cols").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var id = b.getAttribute("data-id");
      if (b.classList.contains("rg-node")) { S.cur = S.cur === id ? null : id; update(); if (S.cur) openRow(id); return; }
      var k = b.getAttribute("data-k");
      S[k] = S[k] === id ? null : id; S.cur = null; update();
    });
    root.addEventListener("click", function (e) {
      var a = e.target.closest("[data-open]"); if (!a) return;
      e.preventDefault(); openRow(a.getAttribute("data-open"));
    });
  }

  // état partageable dans l'adresse : #profil=exp&secteur=engrais
  function writeHash() {
    var p = [];
    if (S.prof) p.push("profil=" + S.prof);
    if (S.sect !== "tous") p.push("secteur=" + S.sect);
    if (S.orig !== "all") p.push("origine=" + S.orig);
    var h = p.length ? "#" + p.join("&") : "";
    if (location.hash !== h && !/^#t-/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search + h);
  }
  function readHash() {
    var h = location.hash.slice(1);
    if (/^t-/.test(h)) { setTimeout(function () { openRow(h.slice(2)); }, 60); return; }
    h.split("&").forEach(function (kv) {
      var p = kv.split("="), v = decodeURIComponent(p[1] || "");
      if (p[0] === "profil" && D.profils.some(function (x) { return x.id === v; })) S.prof = v;
      if (p[0] === "secteur" && D.secteurs.some(function (x) { return x.code === v; })) S.sect = v;
      if (p[0] === "origine" && (v === "MA" || v === "ext")) { S.orig = v; buildNodes(); }
    });
  }
})();
