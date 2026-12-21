#!/usr/bin/env python3
"""Planning des créneaux du trinquet pour le site (fenêtre « Le planning de la semaine »).

Entrée : un fichier texte avec une ligne par réservation Giltza, au format
    2026-12-21T16:30:00Z|2026-12-21T18:00:00Z|true
(début | fin | réservation récurrente).
Attention : malgré le « Z », Giltza donne l'heure LOCALE de Paris (vérifié le 21/12/2026 :
le planning public affiche à 16 h 30 la réservation notée 16:30:00Z). Le script ne convertit donc rien. Les lignes qui ne suivent pas ce
format sont ignorées. Les données viennent de l'API publique de Giltza :
    https://app.giltza.fr/services/giltza-api/api/public/places/380/events?eventType=RESERVATION&startDate=AAAA-MM-JJ&endDate=AAAA-MM-JJ
Une réservation récurrente est un créneau à l'année ; les autres sont des réservations ponctuelles.

La semaine affichée va du samedi au vendredi, comme le calendrier du tournoi :
le site est mis à jour le vendredi à midi et le planning vaut jusqu'au vendredi suivant.

Usage :
    python3 outils/maj_planning.py reservations.txt [--samedi 2026-12-26]
Sans --samedi, prend le prochain samedi (heure de Paris).
Écrit site/data/planning.js. Aucun nom de joueur n'est conservé.
"""
import argparse
import json
import re
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

PARIS = ZoneInfo("Europe/Paris")
LIGNE = re.compile(r"^\s*(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?Z)\s*\|\s*(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?Z)\s*\|\s*(true|false)\s*$")
SORTIE = Path(__file__).resolve().parent.parent / "site" / "data" / "planning.js"


def lire_heure(txt):
    """Heure de Paris, telle que Giltza l'affiche (le « Z » final est ignoré)."""
    return datetime.fromisoformat(txt.rstrip("Z")).replace(tzinfo=PARIS)


def prochain_samedi(aujourdhui):
    return aujourdhui + timedelta(days=(5 - aujourdhui.weekday()) % 7 or 7)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("entree")
    ap.add_argument("--samedi", help="premier jour affiché (un samedi), AAAA-MM-JJ")
    ap.add_argument("--sortie", default=str(SORTIE))
    a = ap.parse_args()

    maintenant = datetime.now(PARIS)
    samedi = date.fromisoformat(a.samedi) if a.samedi else prochain_samedi(maintenant.date())
    if samedi.weekday() != 5:
        sys.exit(f"{samedi} n'est pas un samedi")
    vendredi = samedi + timedelta(days=6)

    creneaux, ignorees, hors = [], 0, 0
    for brute in Path(a.entree).read_text(encoding="utf-8").splitlines():
        m = LIGNE.match(brute)
        if not m:
            ignorees += bool(brute.strip())
            continue
        debut, fin = lire_heure(m.group(1)), lire_heure(m.group(2))
        if fin <= debut:
            sys.exit(f"Fin avant le début : {brute}")
        if not (samedi <= debut.date() <= vendredi):
            hors += 1
            continue
        if fin.date() != debut.date():  # une partie qui passe minuit s'arrête à 24 h
            fin = datetime.combine(debut.date(), datetime.max.time(), PARIS)
        creneaux.append({
            "date": debut.date().isoformat(),
            "debut": debut.strftime("%H:%M"),
            "fin": "24:00" if fin.time() == datetime.max.time() else fin.strftime("%H:%M"),
            "annee": m.group(3) == "true",
        })

    creneaux.sort(key=lambda c: (c["date"], c["debut"]))
    vus, uniques = set(), []
    for c in creneaux:
        cle = (c["date"], c["debut"], c["fin"])
        if cle not in vus:
            vus.add(cle)
            uniques.append(c)

    donnees = {
        "du": samedi.isoformat(),
        "au": vendredi.isoformat(),
        "maj": maintenant.isoformat(timespec="minutes"),
        "creneaux": uniques,
    }
    Path(a.sortie).write_text(
        "// Généré par outils/maj_planning.py — ne pas modifier à la main\n"
        "window.PLANNING = " + json.dumps(donnees, ensure_ascii=False, indent=1) + ";\n",
        encoding="utf-8",
    )
    annee = sum(c["annee"] for c in uniques)
    print(f"Semaine du {samedi} au {vendredi} : {len(uniques)} créneaux "
          f"({annee} à l'année, {len(uniques) - annee} réservés), "
          f"{hors} hors semaine, {ignorees} lignes ignorées → {a.sortie}")


if __name__ == "__main__":
    main()
