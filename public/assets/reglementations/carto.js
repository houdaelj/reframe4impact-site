/* Cartographie réglementaire ReFrame 4Impact : parcours guidé en 3 étages
   (qui impose > quoi > à qui), puis prochaines échéances et fiches détaillées. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]; }); };
  var root = $("rg-app");
  if (!root) return;
  var D, byId = {}, regN = {}, profN = {};
  var S = { reg: null, txt: null };
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  var fdate = function (iso) { var p = iso.split("-"); return fmt.format(new Date(+p[0], +p[1] - 1, +p[2])); };
  var today = new Date().toISOString().slice(0, 10);

  fetch(root.getAttribute("data-src")).then(function (r) { return r.json(); }).then(init).catch(function () {
    $("rg-regs").innerHTML = '<p class="rg-empty">La cartographie n\'a pas pu être chargée. Rechargez la page.</p>';
  });

  function init(data) {
    D = data;
    D.textes.forEach(function (t) { byId[t.id] = t; });
    D.regulateurs.forEach(function (r) { regN[r.id] = r.n; });
    D.profils.forEach(function (p) { profN[p.id] = p.n; });
    buildRows();
    dues();
    readHash();
    render();
    root.addEventListener("click", onClick);
  }

  function textsOf(reg) {
    return D.textes.filter(function (t) { return t.r.indexOf(reg) >= 0; })
      .sort(function (a, b) { return a.y - b.y || a.n.localeCompare(b.n, "fr"); });
  }
  function nextDate(t) {
    var f = t.dates.filter(function (d) { return d.d >= today; });
    return f.length ? f[0] : null;
  }

  function render() {
    // 1. régulateurs
    $("rg-regs").innerHTML = D.regulateurs.map(function (r) {
      var n = textsOf(r.id).length;
      return '<button type="button" class="rg-box reg' + (r.id === "ue" || r.id === "uk" ? " ext" : "") + '" data-reg="' + r.id + '" aria-pressed="' + (S.reg === r.id) + '"' + (S.reg && S.reg !== r.id ? ' data-off' : "") + ">" +
        "<b>" + esc(r.n) + "</b><small>" + esc(r.s) + '</small><span class="ct">' + n + (n > 1 ? " textes" : " texte") + "</span></button>";
    }).join("");
    // 2. textes
    if (!S.reg) {
      $("rg-txh").textContent = "";
      $("rg-texts").innerHTML = '<p class="rg-ph">Choisissez d\'abord qui impose, ci-dessus.</p>';
    } else {
      var list = textsOf(S.reg);
      $("rg-txh").textContent = "· " + regN[S.reg];
      $("rg-texts").innerHTML = list.map(function (t) {
        return '<button type="button" class="rg-box txt ' + t.s + '" data-txt="' + t.id + '" aria-pressed="' + (S.txt === t.id) + '"' + (S.txt && S.txt !== t.id ? " data-off" : "") + ">" +
          "<b>" + esc(t.n) + '</b><small><i class="sw ' + t.s + '"></i>' + esc(D.statuts[t.s]) + " · " + t.y + "</small>" +
          (t.due ? '<span class="due">' + t.due + "</span>" : "") + "</button>";
      }).join("");
    }
    // 3. profils
    var t = S.txt ? byId[S.txt] : null;
    $("rg-profs").innerHTML = D.profils.map(function (p) {
      var on = t && t.p.indexOf(p.id) >= 0;
      return '<div class="rg-box prof' + (on ? " on" : "") + (t && !on ? " off" : "") + (!t ? " idle" : "") + '"><b>' + esc(p.n) + "</b><small>" + esc(p.s) + "</small></div>";
    }).join("");
    card(t);
    writeHash();
  }

  function card(t) {
    var c = $("rg-card");
    if (!t) {
      c.className = "rg-card idle";
      c.innerHTML = S.reg ? "<p>Cliquez sur un texte pour voir à qui il s'applique et ce qu'il implique.</p>" : "<p>Trois clics suffisent : qui impose, quel texte, et vous voyez à qui il s'applique.</p>";
      return;
    }
    var list = textsOf(S.reg), i = list.indexOf(t), nd = nextDate(t);
    c.className = "rg-card";
    c.innerHTML =
      '<div class="rg-card-top"><span class="rg-tag st"><i class="sw ' + t.s + '"></i>' + esc(D.statuts[t.s]) + "</span>" +
      (nd ? '<span class="rg-tag due">Prochaine échéance : ' + fdate(nd.d) + "</span>" : "") + "</div>" +
      "<h3>" + esc(t.n) + '</h3><p class="ref">' + esc(t.titre) + "</p>" +
      '<p class="lead">' + esc(t.d) + "</p>" +
      (nd ? '<p class="when"><b>' + fdate(nd.d) + "</b> · " + esc(nd.l) + "</p>" : "") +
      (t.exp ? '<p class="exp"><b>Pour un exportateur :</b> ' + esc(t.exp) + "</p>" : "") +
      (t.note ? '<p class="note">' + esc(t.note) + "</p>" : "") +
      '<div class="rg-nav">' +
      '<button type="button" class="rg-btn" data-step="-1"' + (i <= 0 ? " disabled" : "") + '>← Texte précédent</button>' +
      '<span class="rg-pos">' + (i + 1) + " / " + list.length + "</span>" +
      '<button type="button" class="rg-btn primary" data-step="1"' + (i >= list.length - 1 ? " disabled" : "") + ">Texte suivant →</button>" +
      '<a class="rg-link" href="#t-' + t.id + '" data-open="' + t.id + '">Fiche complète et sources</a></div>';
  }

  function onClick(e) {
    var b = e.target.closest("[data-reg],[data-txt],[data-step],[data-open]");
    if (!b) return;
    if (b.hasAttribute("data-reg")) {
      var r = b.getAttribute("data-reg");
      S.reg = S.reg === r ? null : r; S.txt = null; render();
      if (S.reg) focusSoon("#rg-texts .rg-box");
    } else if (b.hasAttribute("data-txt")) {
      var id = b.getAttribute("data-txt");
      S.txt = S.txt === id ? null : id; render();
      if (S.txt) reveal();
    } else if (b.hasAttribute("data-step")) {
      var list = textsOf(S.reg), i = list.indexOf(byId[S.txt]) + (+b.getAttribute("data-step"));
      if (list[i]) { S.txt = list[i].id; render(); var nb = $("rg-card").querySelector('[data-step="' + b.getAttribute("data-step") + '"]'); if (nb && !nb.disabled) nb.focus(); else reveal(); }
    } else if (b.hasAttribute("data-open")) {
      e.preventDefault(); openRow(b.getAttribute("data-open"));
    }
  }
  function focusSoon(sel) { var el = root.querySelector(sel); if (el && window.innerWidth < 760) el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" }); }
  function reveal() {
    var c = $("rg-card"), r = c.getBoundingClientRect();
    if (r.bottom > window.innerHeight || r.top < 70) $("rg-profs").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }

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
    var ordered = D.textes.slice().sort(function (a, b) { return a.y - b.y || a.n.localeCompare(b.n, "fr"); });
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
        "<div><h4>Qui est concerné</h4><p>" + esc(t.qui) + "</p><p style=\"margin-top:6px;color:var(--muted)\">" + t.p.map(function (x) { return esc(profN[x]); }).join(" · ") + "</p></div>" +
        "<div><h4>Secteurs et thèmes</h4><p>" + esc(sectTxt) + "<br>" + t.themes.map(function (c) { return esc(th[c]); }).join(", ") + "</p></div>" +
        (t.obl.length ? '<div class="full"><h4>Ce que ça implique</h4>' + li(t.obl) + "</div>" : "") +
        (t.dates.length ? '<div><h4>Dates clés</h4><ul class="rg-dates">' + t.dates.map(function (d) { return '<li><time datetime="' + d.d + '">' + fdate(d.d) + "</time><span>" + esc(d.l) + "</span></li>"; }).join("") + "</ul></div>" : "") +
        "<div><h4>Sources</h4><ul>" + t.src.map(function (s) { return '<li><a href="' + esc(s.u) + '" target="_blank" rel="noopener">' + esc(s.t) + " ↗</a></li>"; }).join("") + "</ul></div>" +
        (t.exp ? '<div class="full exp"><h4>Pour un exportateur</h4><p>' + esc(t.exp) + "</p></div>" : "") +
        (t.academie ? '<div class="full"><a class="btn btn-primary" href="' + esc(t.academie) + '" target="_blank" rel="noopener">Suivre le parcours de l\'Académie <span class="arr">→</span></a></div>' : "") +
        "</div></details>";
    }).join("");
  }

  function openRow(id) {
    var r = $("t-" + id); if (!r) return;
    r.open = true;
    r.classList.remove("flash"); void r.offsetWidth; r.classList.add("flash");
    r.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }

  // état partageable : #qui=bam&texte=bam-2w2025 ; #t-<id> ouvre une fiche
  function writeHash() {
    var h = S.reg ? "#qui=" + S.reg + (S.txt ? "&texte=" + S.txt : "") : "";
    if (location.hash !== h && !/^#t-/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search + h);
  }
  function readHash() {
    var h = location.hash.slice(1);
    if (/^t-/.test(h)) { setTimeout(function () { openRow(h.slice(2)); }, 60); return; }
    h.split("&").forEach(function (kv) {
      var p = kv.split("="), v = decodeURIComponent(p[1] || "");
      if (p[0] === "qui" && regN[v]) S.reg = v;
      if (p[0] === "texte" && byId[v]) S.txt = v;
    });
    if (S.txt && (!S.reg || byId[S.txt].r.indexOf(S.reg) < 0)) S.reg = byId[S.txt].r[0];
  }
})();
