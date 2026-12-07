#!/usr/bin/env python3
"""
Genererer EKSEMPELDATA til kandidater, storkredse og opstillingskredse (js/kandidater.js).

Kandidater og kredse er opdigtede:
  * kandidatnavne er fiktive (tilfældige kombinationer – ingen kobling til rigtige personer),
  * stemmerne til Folketingsvalg 2026 er de officielle kommunetal (Danmarks Statistik), fordelt på forenklede opstillingskredse,
  * runde 14: de 92 RIGTIGE opstillingskredse og de OFFICIELLE kreds- og tillægsmandater pr. storkreds og parti (DST 2026);
    stemmerne i kommuner, der er delt mellem flere kredse, er et skøn; kandidatnavne og personlige stemmer er fiktive.

Kommunalvalg 2025: hver kommune får kandidater pr. parti med personlige stemmer; de øverste (= partiets mandater) er valgt.
Folketingsvalg: 3 landsdele, 10 storkredse, 92 opstillingskredse, 135 kredsmandater + 40 tillægsmandater = 175.

Kør (efter generate_data.py):  python3 tools/generate_kandidater.py
"""
import hashlib
import json
import math
import random
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
D = json.loads((ROOT / "js" / "data.js").read_text(encoding="utf-8").split("window.DATA = ", 1)[1].rstrip().rstrip(";"))
PARTIES = list(D["parties"].keys())
KOM = {k["id"]: k for k in D["kommuner"]}


def rng(*parts):
    return random.Random(int(hashlib.md5("|".join(parts).encode()).hexdigest()[:12], 16))


def slug(name):
    s = name.lower()
    for a, b in (("æ", "ae"), ("ø", "o"), ("å", "aa"), ("–", "-")):
        s = s.replace(a, b)
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


FIRST_F = ["Anna", "Birgit", "Camilla", "Dorte", "Eva", "Freja", "Gitte", "Hanne", "Ida", "Jette", "Karen", "Lene", "Maja", "Nanna", "Olivia", "Pernille", "Rikke", "Sofie", "Tina", "Ulla", "Vibeke", "Winnie", "Yrsa", "Astrid", "Bodil", "Cecilie", "Dagmar", "Emilie", "Frederikke", "Gunhild", "Helle", "Inger", "Julie", "Katrine", "Lise", "Malene", "Nina", "Ruth", "Signe", "Trine"]
FIRST_M = ["Anders", "Bent", "Carsten", "Dennis", "Erik", "Frands", "Gustav", "Henrik", "Ivan", "Jens", "Knud", "Lars", "Martin", "Niels", "Ole", "Palle", "Rasmus", "Søren", "Thomas", "Ulrik", "Viggo", "Walther", "Aksel", "Benjamin", "Christian", "Daniel", "Emil", "Flemming", "Gert", "Hans", "Ib", "Jesper", "Kasper", "Leif", "Mads", "Nikolaj", "Oskar", "Peter", "Rune", "Steffen"]
LAST = ["Aagesen", "Bohnstedt", "Clausager", "Dalhoff", "Egebjerg", "Fjordbak", "Gammelgaard", "Hesselbjerg", "Illum", "Jessing", "Kjeldgaard", "Lundtoft", "Mossing", "Nyrup-Holm", "Ottosen", "Pilgaard", "Qvist", "Rosenlund", "Skovgaard", "Tolstrup", "Ulstrup", "Vestergren", "Winther-Holm", "Ahlmann", "Brandstrup", "Cordtsen", "Dybdahl", "Ejlersen", "Fogtmann", "Grønlykke", "Harritsø", "Ingvorsen", "Jerslev", "Kaasgaard", "Lykkeberg", "Munkholm", "Nedergaard", "Olufsen", "Plougmann", "Rasch", "Sandbæk", "Tarp", "Uhrenholt", "Vindeløv", "Wedell", "Zachariassen", "Agerskov", "Bendixen", "Christoffersen", "Damgaard", "Eskildsen", "Frisenvang", "Gylling", "Hvidberg", "Iversen-Lund", "Johannesen", "Krogsgaard", "Lindegaard", "Mølgaard", "Nørskov", "Overgaard", "Pagh", "Ravnsbæk", "Skjoldager", "Thorning-Vad", "Ulriksen", "Vium", "Westergaard", "Ørnsholt", "Åkjær", "Bruun-Lau", "Dyrberg", "Elkjær", "Fabricius-Dam", "Gadegaard", "Hjortshøj", "Isaksen", "Jonassen", "Kollerup", "Lassen-Brix", "Mikkelstrup", "Nygaard-Rye", "Orla-Dahl", "Poulstrup", "Risgaard", "Stilling", "Trolle-Bay", "Vangsgaard", "Ølgaard"]


class Namer:
    def __init__(self, seed):
        self.r = rng("navne", seed)
        self.used = set()

    def next(self):
        while True:
            f = self.r.choice(FIRST_F + FIRST_M)
            if self.r.random() < 0.3:
                f += " " + self.r.choice(FIRST_F + FIRST_M) if self.r.random() < 0.5 else ""
            n = f + " " + self.r.choice(LAST)
            if n not in self.used:
                self.used.add(n)
                return n


def dhondt(votes, seats):
    res = {p: 0 for p in votes}
    for _ in range(seats):
        best = max(votes, key=lambda p: (votes[p] / (res[p] + 1), votes[p], p))
        res[best] += 1
    return res


def alloc(total, weights):
    s = sum(weights)
    raw = [total * w / s for w in weights]
    out = [int(x) for x in raw]
    for i in sorted(range(len(raw)), key=lambda i: raw[i] - out[i], reverse=True)[: total - sum(out)]:
        out[i] += 1
    return out


# ------------------------------------------------------------------ Kommunalvalg 2025: kandidater
def kv_candidates():
    namer = Namer("kv")
    out = {}
    for k in D["kommuner"]:
        R = k["results"]["kv2025"]
        r = rng(k["id"], "kandidater")
        per_party = {}
        for p, V in R["votes"].items():
            m = R["mandates"].get(p, 0)
            n = min(18, max(2, m + r.randint(2, 5)))
            w = [1 / (i + 1) ** r.uniform(0.7, 1.1) * math.exp(r.gauss(0, 0.35)) for i in range(n)]
            personal = int(V * r.uniform(0.74, 0.88))
            vs = sorted(alloc(personal, w), reverse=True)
            per_party[p] = [[namer.next(), v] for v in vs]
        out[k["id"]] = per_party
    return out


# ------------------------------------------------------------------ Folketingsvalg (eksempel)
STORKREDSE = [
    ("koebenhavn", "Københavns Storkreds"),
    ("omegn", "Københavns Omegns Storkreds"),
    ("nordsjaelland", "Nordsjællands Storkreds"),
    ("bornholm", "Bornholms Storkreds"),
    ("sjaelland", "Sjællands Storkreds"),
    ("fyn", "Fyns Storkreds"),
    ("sydjylland", "Sydjyllands Storkreds"),
    ("oestjylland", "Østjyllands Storkreds"),
    ("vestjylland", "Vestjyllands Storkreds"),
    ("nordjylland", "Nordjyllands Storkreds"),
]
# Runde 14: den RIGTIGE valgkredsinddeling (folketingsvalgloven, bilag 1 – valgkredsfortegnelsen fra 1.1.2007):
# 10 storkredse og 92 opstillingskredse. Kommuner, der er delt mellem flere kredse, fordeles med et skøn (se SPLIT).
OK_LIST = {
    "koebenhavn": [("Østerbro", ["København"]), ("Sundbyvester", ["København"]), ("Indre By", ["København"]), ("Sundbyøster", ["København"]),
                   ("Nørrebro", ["København"]), ("Utterslev", ["København"]), ("Brønshøj", ["København"]), ("Valby", ["København"]), ("Vesterbro", ["København"]),
                   ("Falkoner", ["Frederiksberg"]), ("Slots", ["Frederiksberg"]), ("Tårnby", ["Tårnby", "Dragør"])],
    "omegn": [("Gentofte", ["Gentofte"]), ("Lyngby", ["Lyngby-Taarbæk"]), ("Gladsaxe", ["Gladsaxe"]), ("Rødovre", ["Rødovre", "Herlev"]), ("Hvidovre", ["Hvidovre"]),
              ("Brøndby", ["Brøndby", "Ishøj", "Vallensbæk"]), ("Taastrup", ["Høje-Taastrup", "Albertslund"]), ("Ballerup", ["Ballerup", "Glostrup"])],
    "nordsjaelland": [("Helsingør", ["Helsingør"]), ("Fredensborg", ["Fredensborg", "Hørsholm"]), ("Hillerød", ["Hillerød", "Gribskov"]),
                      ("Frederikssund", ["Frederikssund", "Halsnæs"]), ("Egedal", ["Egedal", "Furesø"]), ("Rudersdal", ["Rudersdal", "Allerød"])],
    "bornholm": [("Rønne", ["Bornholm"]), ("Aakirkeby", ["Bornholm"])],
    "sjaelland": [("Lolland", ["Lolland"]), ("Guldborgsund", ["Guldborgsund"]), ("Vordingborg", ["Vordingborg"]), ("Næstved", ["Næstved"]), ("Fakse", ["Faxe", "Stevns"]),
                  ("Køge", ["Køge", "Lejre"]), ("Greve", ["Greve", "Solrød"]), ("Roskilde", ["Roskilde"]), ("Holbæk", ["Holbæk"]), ("Kalundborg", ["Kalundborg", "Odsherred"]),
                  ("Ringsted", ["Ringsted", "Sorø"]), ("Slagelse", ["Slagelse"])],
    "fyn": [("Odense Øst", ["Odense"]), ("Odense Vest", ["Odense"]), ("Odense Syd", ["Odense"]), ("Assens", ["Assens"]), ("Middelfart", ["Middelfart", "Nordfyns"]),
            ("Nyborg", ["Nyborg", "Kerteminde"]), ("Svendborg", ["Svendborg", "Langeland"]), ("Faaborg", ["Faaborg-Midtfyn", "Ærø"])],
    "sydjylland": [("Sønderborg", ["Sønderborg"]), ("Aabenraa", ["Aabenraa"]), ("Tønder", ["Tønder"]), ("Esbjerg By", ["Esbjerg", "Fanø"]), ("Esbjerg Omegn", ["Esbjerg"]),
                   ("Varde", ["Varde"]), ("Vejen", ["Vejen", "Billund"]), ("Vejle Nord", ["Vejle"]), ("Vejle Syd", ["Vejle"]), ("Fredericia", ["Fredericia"]),
                   ("Kolding Nord", ["Kolding"]), ("Kolding Syd", ["Kolding"]), ("Haderslev", ["Haderslev"])],
    "oestjylland": [("Aarhus Syd", ["Aarhus"]), ("Aarhus Vest", ["Aarhus"]), ("Aarhus Nord", ["Aarhus"]), ("Aarhus Øst", ["Aarhus"]), ("Djurs", ["Norddjurs", "Syddjurs"]),
                    ("Randers Nord", ["Randers"]), ("Randers Syd", ["Randers"]), ("Favrskov", ["Favrskov"]), ("Skanderborg", ["Skanderborg", "Odder", "Samsø"]),
                    ("Horsens", ["Horsens"]), ("Hedensted", ["Hedensted"])],
    "vestjylland": [("Struer", ["Struer", "Lemvig"]), ("Skive", ["Skive"]), ("Viborg Vest", ["Viborg"]), ("Viborg Øst", ["Viborg"]), ("Silkeborg Nord", ["Silkeborg"]),
                    ("Silkeborg Syd", ["Silkeborg"]), ("Ikast", ["Ikast-Brande"]), ("Herning Syd", ["Herning"]), ("Herning Nord", ["Herning"]), ("Holstebro", ["Holstebro"]),
                    ("Ringkøbing", ["Ringkøbing-Skjern"])],
    "nordjylland": [("Frederikshavn", ["Frederikshavn", "Læsø"]), ("Hjørring", ["Hjørring"]), ("Brønderslev", ["Brønderslev", "Jammerbugt"]), ("Thisted", ["Thisted", "Morsø"]),
                    ("Himmerland", ["Vesthimmerland", "Rebild"]), ("Mariagerfjord", ["Mariagerfjord"]), ("Aalborg Øst", ["Aalborg"]), ("Aalborg Vest", ["Aalborg"]), ("Aalborg Nord", ["Aalborg"])],
}
# skønnet andel af en delt kommune (vælgere) pr. kreds – de officielle grænser følger gader og sogne, ikke tal
SPLIT = {("Esbjerg", "Esbjerg By"): 0.55, ("Esbjerg", "Esbjerg Omegn"): 0.45, ("Bornholm", "Rønne"): 0.45, ("Bornholm", "Aakirkeby"): 0.55}
# Officielle kreds- og tillægsmandater pr. storkreds og parti, folketingsvalget 24.3.2026 (Danmarks Statistik, redegørelse tabel 10;
# storkredsenes antal kredsmandater: bekendtgørelse nr. 526 af 22.5.2025)
OFF_KREDS = {
    "koebenhavn": {"A": 3, "B": 2, "C": 2, "F": 3, "I": 1, "M": 1, "O": 1, "Ø": 3, "Å": 1},
    "omegn": {"A": 3, "B": 1, "C": 1, "F": 2, "I": 1, "M": 1, "O": 1, "Ø": 1},
    "nordsjaelland": {"A": 3, "B": 1, "C": 1, "F": 1, "I": 1, "M": 1, "O": 1, "V": 1},
    "bornholm": {"A": 1, "V": 1},
    "sjaelland": {"A": 5, "C": 1, "F": 3, "I": 2, "M": 2, "O": 3, "V": 2, "Æ": 1, "Ø": 1},
    "fyn": {"A": 4, "C": 1, "F": 2, "I": 1, "M": 1, "O": 1, "V": 1, "Ø": 1},
    "sydjylland": {"A": 5, "C": 1, "F": 2, "I": 2, "M": 1, "O": 2, "V": 3, "Æ": 1},
    "oestjylland": {"A": 5, "B": 1, "C": 2, "F": 3, "I": 2, "M": 1, "O": 1, "V": 2, "Æ": 1, "Ø": 1},
    "vestjylland": {"A": 3, "C": 1, "F": 1, "I": 1, "M": 1, "O": 1, "V": 3, "Æ": 2},
    "nordjylland": {"A": 5, "C": 1, "F": 1, "I": 1, "M": 1, "O": 1, "V": 2, "Æ": 2},
}
OFF_TILL = {
    "koebenhavn": {"B": 1, "I": 1, "M": 1},
    "omegn": {"O": 1, "V": 1, "Å": 1},
    "nordsjaelland": {"C": 1, "F": 1, "H": 1, "M": 1, "Æ": 1, "Ø": 1},
    "bornholm": {},
    "sjaelland": {"B": 1, "C": 1, "H": 1, "I": 1, "O": 1, "Å": 1},
    "fyn": {"B": 1, "V": 1, "Æ": 1},
    "sydjylland": {"H": 1, "M": 1, "O": 1, "Æ": 1, "Ø": 1},
    "oestjylland": {"A": 1, "H": 1, "M": 1, "O": 1, "V": 1, "Å": 1},
    "vestjylland": {"B": 1, "I": 1, "Ø": 1},
    "nordjylland": {"B": 1, "F": 1, "I": 1, "Ø": 1, "Å": 1},
}
SK_OF = {}
for _sk, _lst in OK_LIST.items():
    for _nm, _koms in _lst:
        for _k in _koms:
            SK_OF[_k] = _sk
assert len(SK_OF) == 98 and sum(len(v) for v in OK_LIST.values()) == 92, (len(SK_OF), sum(len(v) for v in OK_LIST.values()))
assert sum(sum(v.values()) for v in OFF_KREDS.values()) == 135 and sum(sum(v.values()) for v in OFF_TILL.values()) == 40

POL_ORDER = ["Ø", "Å", "F", "A", "B", "M", "K", "C", "V", "I", "Æ", "D", "H", "O", "L"]


def build_kredse():
    """De 92 rigtige opstillingskredse. En delt kommune fordeles ligeligt (eller efter SPLIT) mellem sine kredse."""
    byname = {k["name"]: k for k in D["kommuner"]}
    nparts = {}
    for sk, lst in OK_LIST.items():
        for nm, koms in lst:
            for k in koms:
                nparts[k] = nparts.get(k, 0) + 1
    kredse = []
    for sk, _ in STORKREDSE:
        for nm, koms in OK_LIST[sk]:
            ids = [byname[k]["id"] for k in koms]
            share = [SPLIT.get((k, nm), 1 / nparts[k] * math.exp(rng("andel", k, nm).gauss(0, 0.09))) if nparts[k] > 1 else 1 for k in koms]
            kredse.append({"name": nm, "sk": sk, "kom": ids, "share": share})
    for kr in kredse:
        kr["id"] = slug(kr["name"])
    return kredse


def fv():
    namer = Namer("fv")
    kredse = build_kredse()
    out_k = []
    # runde 10: kredsenes stemmer er de OFFICIELLE kommunetal fra folketingsvalget 2026 (Danmarks Statistik, FVKOM),
    # fordelt på de forenklede opstillingskredse. Kandidatnavnene er stadig fiktive.
    byid = {x["id"]: x for x in D["kommuner"]}
    parts = {}  # kommune -> liste af (kreds, andel)
    for kr in kredse:
        for kid, sh in zip(kr["kom"], kr["share"]):
            parts.setdefault(kid, []).append((kr["id"], sh))
    kv = {kr["id"]: {"electorate": 0, "cast": 0, "valid": 0, "votes": {}} for kr in kredse}
    for kid, lst in parts.items():
        R = byid[kid]["results"]["fv"]
        w = [sh for _, sh in lst]
        wv = w if len(lst) == 1 else [sh * math.exp(rng("deltagelse", kid, kid2).gauss(0, 0.025)) for (kid2, sh) in lst]
        for f in ("electorate", "cast", "valid"):
            for (kid2, _), x in zip(lst, alloc(R[f], w if f == "electorate" else wv)):
                kv[kid2][f] += x
        w = wv
        P = [p for p, n in R["votes"].items() if n]
        if len(lst) == 1:
            for p in P:
                kv[lst[0][0]]["votes"][p] = kv[lst[0][0]]["votes"].get(p, 0) + R["votes"][p]
            continue
        # delt kommune: partierne står ikke lige stærkt i alle bydele. Et fast (seedet) skøn, tilpasset (IPF), så hver kreds
        # beholder sin andel af kommunens gyldige stemmer, og hvert parti sit officielle kommunetal.
        tot = sum(R["votes"][p] for p in P)
        rows = [tot * sh / sum(w) for sh in w]
        M = [[R["votes"][p] * sh / sum(w) * math.exp(rng(kid, kid2, p).gauss(0, 0.2)) for p in P] for (kid2, sh) in lst]
        for _ in range(60):
            for i, row in enumerate(M):
                f = rows[i] / sum(row); M[i] = [x * f for x in row]
            for j, p in enumerate(P):
                f = R["votes"][p] / sum(M[i][j] for i in range(len(M)))
                for i in range(len(M)): M[i][j] *= f
        for j, p in enumerate(P):
            for i, x in enumerate(alloc(R["votes"][p], [M[i][j] for i in range(len(M))])):
                if x:
                    kid2 = lst[i][0]; kv[kid2]["votes"][p] = kv[kid2]["votes"].get(p, 0) + x
    for kr in kredse:
        r = rng(kr["id"], "fv")
        K = kv[kr["id"]]
        votes = K["votes"]
        if any(len(parts[k]) > 1 for k in kr["kom"]):  # delt kommune: gyldige = summen af partiernes stemmer
            v0 = K["valid"]; K["valid"] = sum(votes.values()); K["cast"] = max(K["valid"], K["cast"] + K["valid"] - v0)
        cands = {}
        for p, v in votes.items():
            cands[p] = [namer.next(), int(v * r.uniform(0.5, 0.82))]
        out_k.append({"id": kr["id"], "name": kr["name"], "sk": kr["sk"], "kom": kr["kom"], "electorate": K["electorate"], "cast": K["cast"], "valid": K["valid"],
                      "turnout": round(K["cast"] / K["electorate"] * 100, 1), "votes": votes, "c": cands})

    # runde 14: de officielle mandater – kredsmandater pr. storkreds (bek. 526/2025) og partiernes kreds- og tillægsmandater pr. storkreds (DST)
    sk_elec = {sk: sum(k["electorate"] for k in out_k if k["sk"] == sk) for sk, _ in STORKREDSE}
    seats = {sk: sum(OFF_KREDS[sk].values()) for sk, _ in STORKREDSE}
    allp = sorted({p for k in out_k for p in k["votes"]})
    nat = {p: sum(k["votes"].get(p, 0) for k in out_k) for p in allp}
    target = dict(D["elections"]["fv"]["seatsBy"]["land"])  # officielle mandater
    elected = {}   # (kreds_id, parti) -> 1 kreds / 2 tillæg
    kreds_seats = {p: 0 for p in nat}
    tillaeg = {p: 0 for p in nat}
    sk_man = {sk: dict(OFF_KREDS[sk]) for sk, _ in STORKREDSE}
    sk_till = {sk: dict(OFF_TILL[sk]) for sk, _ in STORKREDSE}
    for sk, _ in STORKREDSE:
        here = [k for k in out_k if k["sk"] == sk]
        for p, n in OFF_KREDS[sk].items():
            kreds_seats[p] = kreds_seats.get(p, 0) + n
            for k in sorted([k for k in here if p in k["c"]], key=lambda k: -k["c"][p][1])[:n]:
                elected[(k["id"], p)] = 1
        for p, n in OFF_TILL[sk].items():
            tillaeg[p] = tillaeg.get(p, 0) + n
            for k in sorted([k for k in here if p in k["c"] and (k["id"], p) not in elected], key=lambda k: -k["c"][p][1])[:n]:
                elected[(k["id"], p)] = 2
    for p in target:
        assert kreds_seats.get(p, 0) + tillaeg.get(p, 0) == target[p], (p, kreds_seats.get(p), tillaeg.get(p), target[p])
    for k in out_k:
        k["c"] = {p: [c[0], c[1], elected.get((k["id"], p), 0)] for p, c in k["c"].items()}
    nat_seats = {p: {"kreds": kreds_seats.get(p, 0), "tillaeg": tillaeg.get(p, 0)} for p in nat}
    return {
        "name": "Folketingsvalg 2026", "date": "24. marts 2026",
        "seats": 175, "kredsSeats": 135, "tillaegSeats": 40,
        "nationalVotes": nat, "nationalSeats": nat_seats, "polOrder": POL_ORDER,
        "storkredse": [{"id": sk, "name": nm, "seats": seats[sk], "mandates": sk_man[sk], "tillaeg": sk_till[sk], "electorate": sk_elec[sk],
                        "kredse": [k["id"] for k in out_k if k["sk"] == sk]} for sk, nm in STORKREDSE],
        "kredse": out_k,
    }


def main():
    data = {"kv2025": kv_candidates(), "fv": fv()}
    out = ROOT / "js" / "kandidater.js"
    out.write_text("// GENERERET af tools/generate_kandidater.py – EKSEMPELDATA og FIKTIVE NAVNE, ikke rigtige personer eller resultater\nwindow.KAND = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    F = data["fv"]
    print(f"Skrev {out} ({out.stat().st_size // 1024} kB). Opstillingskredse: {len(F['kredse'])}; storkredse: {len(F['storkredse'])}")
    print("Kredsmandater pr. storkreds:", {s["name"].replace(" Storkreds", ""): s["seats"] for s in F["storkredse"]})
    tot = {p: v["kreds"] + v["tillaeg"] for p, v in F["nationalSeats"].items() if v["kreds"] + v["tillaeg"]}
    print("Mandater i alt:", sum(tot.values()), tot)
    print("Valgte kandidater:", sum(1 for k in F["kredse"] for c in k["c"].values() if c[2]))


if __name__ == "__main__":
    main()
