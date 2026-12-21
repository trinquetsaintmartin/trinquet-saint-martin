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
  /* ---------- Planning de la semaine (relevé Giltza) ---------- */
  var P = window.PLANNING;
  var blocP = document.getElementById("planning");
  if (blocP && P && P.du && P.creneaux) {
    var JOURS_COURTS = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
    var H0 = 7, H1 = 23;
    var grille = document.getElementById("planning-grille");
    var du = date(P.du);
    function minutes(hhmm) { var p = hhmm.split(":"); return +p[0] * 60 + +p[1]; }
    function heureTexte(hhmm) { var p = hhmm.split(":"); return +p[0] + " h" + (p[1] !== "00" ? " " + p[1] : ""); }
    grille.appendChild(el("div", "pg-coin"));
    for (var j = 0; j < 7; j++) {
      var d = plus(du, j);
      var tete = el("div", "pg-jour" + (d.getDay() === 0 || d.getDay() === 6 ? " pg-weekend" : ""));
      tete.appendChild(el("b", null, JOURS_COURTS[d.getDay()]));
      tete.appendChild(el("span", null, d.getDate() + "/" + (d.getMonth() + 1)));
      grille.appendChild(tete);
    }
    var heures = el("div", "pg-heures");
    for (var h = H0; h < H1; h += 2) {
      var lab = el("span", null, h + " h");
      lab.style.top = "calc(var(--h) * " + (h - H0) + ")";
      heures.appendChild(lab);
    }
    grille.appendChild(heures);
    for (var k = 0; k < 7; k++) {
      var jour = plus(du, k), cle = iso(jour);
      var col = el("div", "pg-col" + (jour.getDay() === 0 || jour.getDay() === 6 ? " pg-weekend" : ""));
      P.creneaux.forEach(function (c) {
        if (c.date !== cle) return;
        var a = Math.max(minutes(c.debut), H0 * 60), b = Math.min(minutes(c.fin), H1 * 60);
        if (b <= a) return;
        var nature = c.annee ? "Créneau à l'année" : "Réservé";
        var bloc = el("div", "pg-bloc " + (c.annee ? "pg-annee" : "pg-reserve"), b - a >= 60 ? heureTexte(c.debut) : "");
        bloc.style.top = "calc(var(--h) * " + ((a - H0 * 60) / 60) + ")";
        bloc.style.height = "calc(var(--h) * " + ((b - a) / 60) + " - 2px)";
        bloc.title = heureTexte(c.debut) + " – " + heureTexte(c.fin) + " : " + nature;
        col.appendChild(bloc);
      });
      grille.appendChild(col);
    }
    var au = date(P.au);
    document.getElementById("planning-periode").textContent = "Du samedi " + jourMois(du) + " au vendredi " + jourMois(au);
    var m = new Date(P.maj);
    if (!isNaN(m)) {
      document.getElementById("planning-maj").textContent = "Créneaux relevés le " + JOURS[m.getDay()] + " " + jourMois(m) +
        " à " + m.getHours() + " h" + (m.getMinutes() ? " " + ("0" + m.getMinutes()).slice(-2) : "") +
        ". Un créneau libre ici a pu être réservé depuis : le planning en temps réel est sur Giltza.";
    }
    blocP.hidden = false;
  }
})();
