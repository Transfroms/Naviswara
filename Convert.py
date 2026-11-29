import csv
import json

# Benua di OurAirports: AS, EU, NA, SA, AF, OC, AN
data = []
seen = set()

with open("data/airports.csv", "r", encoding="utf-8") as file:
    reader = csv.DictReader(file)

    for row in reader:

        # Ambil bandara besar, menengah, dan kecil
        if row["type"] not in [
            "large_airport",
            "medium_airport",
            "small_airport"
        ]:
            continue

        # Hanya bandara ber-kode IATA (yang melayani penumpang komersial).
        # Tanpa ini, puluhan ribu lapangan terbang kecil ikut masuk dan
        # website menjadi berat serta dropdown bandara tidak bisa dipakai.
        iata = row["iata_code"].strip()
        if not iata or iata in seen:
            continue

        # Lewati data yang koordinatnya kosong
        if not row["latitude_deg"] or not row["longitude_deg"]:
            continue

        seen.add(iata)
        data.append({
            "n": row["name"],
            "i": iata,
            "c": row.get("icao_code") or row["ident"],
            "m": row["municipality"] or row["name"],
            "cc": row["iso_country"],
            "k": row["continent"],
            "t": row["type"],
            "la": round(float(row["latitude_deg"]), 5),
            "lo": round(float(row["longitude_deg"]), 5)
        })

with open("data/airports.json", "w", encoding="utf-8") as file:
    json.dump(data, file, ensure_ascii=False, separators=(",", ":"))

with open("data/airports.js", "w", encoding="utf-8") as file:
    file.write("window.AIRPORTS=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";")

print("Konversi berhasil!")
print("Total bandara:", len(data))
