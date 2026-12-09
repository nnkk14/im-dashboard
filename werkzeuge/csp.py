#!/usr/bin/env python3
"""Content-Security-Policy der App setzen und prüfen (6.6, V92).

Die App läuft auf GitHub Pages ohne eigene Kopfzeilen, deshalb steht die Policy als <meta> im Kopf von index.html.
Skripte sind nur aus dieser Datei (Prüfsumme jedes <script>-Blocks) und von der eigenen Adresse erlaubt.
Jede Änderung am Skript ändert die Prüfsumme. Deshalb vor jedem Push:

  python3 werkzeuge/csp.py index.html          Prüfsummen neu setzen
  python3 werkzeuge/csp.py index.html --pruefen nur prüfen (Fehlercode 1 bei Abweichung, läuft in ci_pruefung.py)

Seit V108 schreibt das Skript auch version.json (liest checkUpdate) und prüft, dass sie zu const VERSION passt.
Stimmt eine Prüfsumme nicht, läuft die App gar nicht. Neue Dienste (Adressen für fetch, Bilder, Schriften) hier eintragen.
"""
import base64, hashlib, json, os, re, sys

QUELLEN = {
    "default-src": ["'self'"],
    "script-src": ["'self'"],  # + Prüfsummen der <script>-Blöcke
    "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
    "font-src": ["'self'", "https://fonts.gstatic.com", "data:"],
    "img-src": ["'self'", "data:", "blob:", "https://tile.openstreetmap.org"],
    "connect-src": ["'self'", "https://intervals.icu", "https://mein-training-server.noahkernhn.workers.dev",
                    "https://api.anthropic.com", "https://api.open-meteo.com", "https://geocoding-api.open-meteo.com",
                    "http://localhost:*", "http://127.0.0.1:*"],
    "worker-src": ["'self'"],
    "manifest-src": ["'self'"],
    "frame-src": ["'none'"],
    "object-src": ["'none'"],
    "base-uri": ["'none'"],
    "form-action": ["'none'"],
}
MARKE = re.compile(r'<meta http-equiv="Content-Security-Policy" content="[^"]*">\n?')
SKRIPT = re.compile(r"<script>(.*?)</script>", re.S)

def policy(html):
    hashes = ["'sha256-" + base64.b64encode(hashlib.sha256(m.group(1).encode("utf-8")).digest()).decode() + "'"
              for m in SKRIPT.finditer(html)]
    teile = []
    for k, v in QUELLEN.items():
        teile.append(k + " " + " ".join(v + (hashes if k == "script-src" else [])))
    return "; ".join(teile)

def main():
    p = sys.argv[1] if len(sys.argv) > 1 else "index.html"
    html = open(p, encoding="utf-8").read()
    ohne = MARKE.sub("", html)
    v = re.search(r'const VERSION="(\d+)"', html)
    vj, vtext = os.path.join(os.path.dirname(os.path.abspath(p)), "version.json"), json.dumps({"version": v.group(1) if v else ""}) + "\n"
    meta = '<meta http-equiv="Content-Security-Policy" content="' + policy(ohne) + '">\n'
    if "--pruefen" in sys.argv:
        m = MARKE.search(html)
        if not m or m.group(0).rstrip("\n") != meta.rstrip("\n"):
            print("CSP veraltet oder fehlt: python3 werkzeuge/csp.py " + p + " ausführen")
            sys.exit(1)
        if re.search(r'\son[a-z]+="', ohne) or "javascript:" in ohne:
            print("Inline-Handler (on…=\") oder javascript:-Link gefunden, die CSP blockiert sie")
            sys.exit(1)
        if not v or not os.path.exists(vj) or open(vj, encoding="utf-8").read() != vtext:
            print("version.json passt nicht zu const VERSION: python3 werkzeuge/csp.py " + p + " ausführen")
            sys.exit(1)
        print("CSP ok (" + str(len(SKRIPT.findall(ohne))) + " Skriptblöcke)")
        return
    neu = ohne.replace('<meta charset="utf-8">\n', '<meta charset="utf-8">\n' + meta, 1)
    if neu == ohne:
        sys.exit("<meta charset=\"utf-8\"> nicht gefunden")
    open(p, "w", encoding="utf-8").write(neu)
    open(vj, "w", encoding="utf-8").write(vtext)
    print("CSP gesetzt, version.json " + vtext.strip())

if __name__ == "__main__":
    main()
