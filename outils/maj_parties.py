#!/usr/bin/env python3
"""Régénère site/data/parties.js à partir du tableur du tournoi (export .xlsx).

Usage : python3 outils/maj_parties.py chemin/vers/tournoi.xlsx
Lit l'onglet PLANNING (grille jours x semaines) et l'onglet EQUIPES
(code -> noms). N'exporte ni téléphone ni adresse mail.
"""
import sys, re, json, datetime, pathlib
import openpyxl
from zoneinfo import ZoneInfo

JOURS = ["samedi", "dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi"]
SERIES = [("ABC", "Hors série"), ("DEFG", "Série 1"), ("HIJKLM", "Série 2"), ("NOP", "Série 3")]
PARTIE = re.compile(r"([A-Pa-p])\s*-?\s*(\d{1,3})\s*(?:vs|/|-)\s*([A-Pa-p])\s*-?\s*(\d{1,3})", re.I)
HEURE = re.compile(r"^\s*(\d{1,2})\s*[hH]\s*(\d{0,2})\s*$")
# Colonne « PARTIES À RECALER » : « 30/12 à 16h », « 31/12 a 10h30 »
RECALE = re.compile(r"(\d{1,2})\s*/\s*(\d{1,2})(?:\s*/\s*(\d{2,4}))?\D+?(\d{1,2})\s*[hH:]\s*(\d{0,2})")


def serie(lettre):
    for lettres, nom in SERIES:
        if lettre.upper() in lettres:
            return nom
    return ""


def court(nom_complet):
    """'Arnaud Pétrissans' -> 'A. Pétrissans'"""
    morceaux = str(nom_complet).split()
    if len(morceaux) < 2:
        return str(nom_complet).strip().title()
    return morceaux[0][0].upper() + ". " + " ".join(m.title() for m in morceaux[1:])


def equipes(wb):
    noms = {}
    ws = wb["EQUIPES"]
    for ligne in ws.iter_rows(values_only=True):
        code = ligne[0]
        if not code or not re.match(r"^[A-P]-\d+$", str(code).strip()):
            continue
        numero = int(str(code).split("-")[1])
        prenom, nom, partenaire = ligne[2], ligne[3], ligne[6]
        j1 = (str(prenom).strip()[0].upper() + ". " + str(nom).strip().title()) if prenom and nom else ""
        j2 = court(partenaire) if partenaire else ""
        noms[numero] = " / ".join(x for x in (j1, j2) if x)
    return noms


def parties(wb, noms):
    ws = wb["PLANNING"]
    lignes = list(ws.iter_rows(values_only=True))
    semaines = {}  # colonne -> (libellé, samedi)
    for c, v in enumerate(lignes[1]):
        if v and c >= 1:
            semaines[c] = str(v).split()[0]
    samedis = {}
    for c, v in enumerate(lignes[4]):  # ligne « Samedi »
        if isinstance(v, datetime.datetime):
            samedis[c] = v.date()
    sortie, decalage = [], None
    for ligne in lignes[4:]:
        tete = str(ligne[0] or "").strip()
        if tete.lower() in JOURS:
            decalage = JOURS.index(tete.lower())
            continue
        if tete.lower().startswith("légende"):
            break
        h = HEURE.match(tete)
        if not h or decalage is None:
            continue
        heure = "%02d:%s" % (int(h.group(1)), (h.group(2) or "00").zfill(2))
        for c, cellule in enumerate(ligne):
            if c not in samedis or not cellule:
                continue
            m = PARTIE.search(str(cellule))
            if not m:
                continue
            l1, n1, l2, n2 = m.group(1).upper(), int(m.group(2)), m.group(3).upper(), int(m.group(4))
            jour = samedis[c] + datetime.timedelta(days=decalage)
            sortie.append({
                "date": jour.isoformat(),
                "heure": heure,
                "semaine": semaines.get(c, ""),
                "phase": "Poules" if semaines.get(c, "").startswith("S") else "Phase finale",
                "serie": serie(l1),
                "poule": l1 if l1 == l2 else l1 + "/" + l2,
                "eq1": noms.get(n1, "Équipe %d" % n1),
                "eq2": noms.get(n2, "Équipe %d" % n2),
            })
    sortie += a_recaler(lignes, samedis, semaines, noms)
    sortie.sort(key=lambda p: (p["date"], p["heure"]))
    return sortie


def partie(jour, heure, m, semaine, noms):
    l1, n1, l2, n2 = m.group(1).upper(), int(m.group(2)), m.group(3).upper(), int(m.group(4))
    return {
        "date": jour.isoformat(),
        "heure": heure,
        "semaine": semaine,
        "phase": "Poules" if semaine.startswith("S") else "Phase finale",
        "serie": serie(l1),
        "poule": l1 if l1 == l2 else l1 + "/" + l2,
        "eq1": noms.get(n1, "Équipe %d" % n1),
        "eq2": noms.get(n2, "Équipe %d" % n2),
    }


def a_recaler(lignes, samedis, semaines, noms):
    """Parties de la colonne « PARTIES À RECALER » qui ont déjà une date et une heure.
    Celles sans date ne sont pas affichées."""
    tete = None
    for r, ligne in enumerate(lignes):
        for c, v in enumerate(ligne):
            if v and "recaler" in str(v).lower():
                tete = (r, c)
                break
        if tete:
            break
    if not tete or not samedis:
        return []
    debut, fin = min(samedis.values()), max(samedis.values()) + datetime.timedelta(days=6)
    sortie = []
    for ligne in lignes[tete[0] + 1:]:
        if tete[1] >= len(ligne):
            continue
        m = PARTIE.search(str(ligne[tete[1]] or ""))
        quand = ligne[tete[1] + 1] if tete[1] + 1 < len(ligne) else None
        if not m or not quand:
            continue
        if isinstance(quand, datetime.datetime):
            jour, heure = quand.date(), quand.strftime("%H:%M")
            if heure == "00:00":
                continue
        else:
            d = RECALE.search(str(quand))
            if not d:
                continue
            jj, mm, aa, hh, mi = d.groups()
            ans = [int(aa) + (2000 if int(aa) < 100 else 0)] if aa else [debut.year, fin.year]
            jour = None
            for an in ans:
                try:
                    j = datetime.date(an, int(mm), int(jj))
                except ValueError:
                    continue
                if debut <= j <= fin:
                    jour = j
                    break
            if not jour:
                continue
            heure = "%02d:%s" % (int(hh), (mi or "00").zfill(2))
        col = [c for c, s in samedis.items() if s <= jour < s + datetime.timedelta(days=7)]
        sortie.append(partie(jour, heure, m, semaines.get(col[0], "") if col else "", noms))
    return sortie


def main():
    source = sys.argv[1]
    wb = openpyxl.load_workbook(source, data_only=True)
    liste = parties(wb, equipes(wb))
    donnees = {
        "tournoi": "Tournoi de baline 2026",
        "maj": datetime.datetime.now(ZoneInfo("Europe/Paris")).strftime("%Y-%m-%dT%H:%M"),
        "parties": liste,
    }
    cible = pathlib.Path(__file__).resolve().parent.parent / "site" / "data" / "parties.js"
    cible.write_text("window.TOURNOI = " + json.dumps(donnees, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
    print(len(liste), "parties écrites dans", cible)


if __name__ == "__main__":
    main()
