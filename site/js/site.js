// Trinquet Saint Martin — calendrier du tournoi et actualités
(function () {
  "use strict";

  var JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  var MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

  function date(iso) { var p = iso.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function iso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function jourMois(d) { return (d.getDate() === 1 ? "1er" : d.getDate()) + " " + MOIS[d.getMonth()]; }
  function samediDe(d) { var s = new Date(d.getFullYear(), d.getMonth(), d.getDate()); s.setDate(s.getDate() - ((s.getDay() + 1) % 7)); return s; }
  function plus(d, n) { var r = new Date(d); r.setDate(r.getDate() + n); return r; }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

  /* ---------- Tournoi ---------- */
  var zone = document.getElementById("calendrier");
  var T = window.TOURNOI;
  if (zone && T && T.parties && T.parties.length) {
    var titre = document.getElementById("semaine-titre");
    var prec = document.getElementById("semaine-prec");
    var suiv = document.getElementById("semaine-suiv");
    var filtres = document.querySelectorAll(".filtre");
    var maj = document.getElementById("tournoi-maj");
    var aujourdhui = new Date();
    var premier = samediDe(date(T.parties[0].date));
    var dernier = samediDe(date(T.parties[T.parties.length - 1].date));
    var semaine = samediDe(aujourdhui);
    if (semaine < premier) semaine = premier;
    if (semaine > dernier) semaine = dernier;
    var serie = "";

    function afficher() {
      var fin = plus(semaine, 6);
      titre.textContent = "Du samedi " + jourMois(semaine) + " au vendredi " + jourMois(fin);
      prec.disabled = semaine <= premier;
      suiv.disabled = semaine >= dernier;
      var a = iso(semaine), b = iso(fin), maintenant = iso(aujourdhui);
      var liste = T.parties.filter(function (p) { return p.date >= a && p.date <= b && (!serie || p.serie === serie); });
      zone.textContent = "";
      if (!liste.length) {
        zone.appendChild(el("p", "tournoi-vide", serie ? "Pas de partie en " + serie.toLowerCase() + " cette semaine." : "Pas de partie programmée cette semaine."));
        return;
      }
      var parJour = {};
      liste.forEach(function (p) { (parJour[p.date] = parJour[p.date] || []).push(p); });
      Object.keys(parJour).sort().forEach(function (j) {
        var d = date(j);
        var bloc = el("section", "jour");
        bloc.appendChild(el("h4", null, JOURS[d.getDay()] + " " + jourMois(d)));
        var ul = el("ul");
        parJour[j].forEach(function (p) {
          var li = el("li", "partie" + (p.date < maintenant ? " passee" : ""));
          li.appendChild(el("span", "heure", p.heure.replace(":", " h ").replace(" h 00", " h")));
          var pastille = el("span", "pastille", p.serie);
          pastille.setAttribute("data-serie", p.serie);
          li.appendChild(pastille);
          li.appendChild(el("span", "equipe", p.eq1));
          li.appendChild(el("span", "contre", "contre"));
          li.appendChild(el("span", "equipe", p.eq2));
          ul.appendChild(li);
        });
        bloc.appendChild(ul);
        zone.appendChild(bloc);
      });
    }

    prec.addEventListener("click", function () { semaine = plus(semaine, -7); afficher(); });
    suiv.addEventListener("click", function () { semaine = plus(semaine, 7); afficher(); });
    Array.prototype.forEach.call(filtres, function (b) {
      b.addEventListener("click", function () {
        serie = b.getAttribute("data-serie") || "";
        Array.prototype.forEach.call(filtres, function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        afficher();
      });
    });
    if (maj && T.maj) {
      var m = new Date(T.maj);
      maj.textContent = "Calendrier mis à jour le " + JOURS[m.getDay()] + " " + jourMois(m) + " à " + m.getHours() + " h" + (m.getMinutes() ? " " + ("0" + m.getMinutes()).slice(-2) : "") + ". Les horaires peuvent encore bouger : en cas de doute, écrivez à l'association.";
    }
    afficher();
  }

  /* ---------- Actualités ---------- */
  var actus = document.getElementById("actus");
  if (actus && window.ACTUS && window.ACTUS.length) {
    actus.textContent = "";
    window.ACTUS.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 3).forEach(function (a) {
      var d = date(a.date);
      var art = el("article", "actu");
      var t = el("time", null, jourMois(d) + " " + d.getFullYear());
      t.setAttribute("datetime", a.date);
      art.appendChild(t);
      art.appendChild(el("h3", null, a.titre));
      art.appendChild(el("p", null, a.texte));
      actus.appendChild(art);
    });
  }
})();
