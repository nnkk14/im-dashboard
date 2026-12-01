# Automatische Prüfung bei jedem Hochladen (GitHub Actions) und lokal:
#   python werkzeuge/ci_pruefung.py [Pfad zu index.html]
# 1. Syntax des Skripts in index.html mit Node prüfen
# 2. Alle Bereiche der App mit Beispieldaten auf Handy, Tablet (hochkant und quer, seit V82) und großem Bildschirm öffnen
# 3. Meldet Elemente, die auf einer Seite breiter als der Bildschirm sind (außer seitlich wischbare Leisten)
# 4. Content-Security-Policy prüfen (werkzeuge/csp.py, seit V92)
# Beendet sich mit Fehlercode, wenn etwas kaputt ist.
import os, re, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright
P = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else "index.html")
html = open(P, encoding="utf-8").read()
fehler = []
v = re.search(r'const VERSION="(\d+)"', html)
if not v:
    fehler.append("Keine Versionsnummer (const VERSION) gefunden")
js = max(re.findall(r"<script>([\s\S]*?)</script>", html), key=len)
with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as f:
    f.write(js)
r = subprocess.run(["node", "-e", f'new Function(require("fs").readFileSync({f.name!r},"utf8"))'], capture_output=True, text=True)
if r.returncode:
    zeilen = r.stderr.strip().splitlines() or ["?"]
    fehler.append("Syntaxfehler: " + next((z for z in zeilen if "Error" in z), zeilen[0])[:300])
# 4. Content-Security-Policy (seit V92): Prüfsummen der Skriptblöcke aktuell, keine Inline-Handler. CSP-Verstöße erscheinen als Konsolenfehler.
r = subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "csp.py"), P, "--pruefen"], capture_output=True, text=True)
if r.returncode:
    fehler.append("CSP: " + (r.stdout.strip() or r.stderr.strip())[:300])
SCHRITTE = [("heute", "setTab('heute')"), ("plan", "setTab('training');setSub('plan')"), ("fortschritt", "setSub('fort')"), ("verlauf", "setSub('verlauf')"),
    ("erholung", "setTab('erholung')"), ("einstellungen", "open('mSet')"), ("hilfe", "close('mSet');open('mHelp')"), ("feedback", "close('mHelp');openFb()"),
    ("verpflegung", "close('mFb');openFuel()"), ("checkin", "close('mFuel');close('mInfo');openChk()"), ("rueckblick", "close('mChk');wrapOpen&&wrapOpen('week')"),
    ("einheit", "close('mWrap');setTab('training');setSub('verlauf');actInfo(DATA.activities[DATA.activities.length-1])"), ("woche", "close('mInfo');weekInfo(addDays(today(),-7))")]
os.makedirs("pruefung", exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, w, h in [("handy", 390, 844), ("tablet_hoch", 820, 1180), ("tablet_quer", 1180, 820), ("gross", 1280, 860)]:
        ctx = b.new_context(viewport={"width": w, "height": h}, timezone_id="Europe/Berlin")
        pg = ctx.new_page()
        pg.on("pageerror", lambda e, n=name: fehler.append(f"{n} JS: {e}"))
        pg.on("console", lambda m, n=name: m.type == "error" and "net::" not in m.text and "ERR_" not in m.text and "Failed to load resource" not in m.text and fehler.append(f"{n} Konsole: {m.text[:300]}"))
        pg.add_init_script("localStorage.setItem('imOnb','true')")
        pg.goto("file://" + P)
        pg.wait_for_timeout(3500)
        for s, code in SCHRITTE:
            try:
                pg.evaluate(code); pg.wait_for_timeout(400); pg.screenshot(path=f"pruefung/{name}_{s}.png")
                if s in ("heute", "plan", "fortschritt", "verlauf", "erholung"):
                    zu = pg.evaluate("""(()=>{const W=document.documentElement.clientWidth;const sc=e=>{for(let a=e.parentElement;a;a=a.parentElement){const o=getComputedStyle(a).overflowX;if(o==='auto'||o==='scroll'||o==='hidden')return true}return false};
                      return [...document.querySelectorAll('section *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>W+2&&e.offsetParent&&!sc(e)}).slice(0,3).map(e=>(e.className&&e.className.baseVal===undefined?e.className:e.tagName)+' '+Math.round(e.getBoundingClientRect().right-W)+' px')})()""")
                    if zu:
                        print(f"Hinweis {name} {s}: breiter als der Bildschirm: {zu}")
            except Exception as e:
                fehler.append(f"{name} {s}: {str(e)[:200]}")
        try:
            t = pg.evaluate("(document.getElementById('apperr')||{}).textContent||''")
        except Exception as e:
            t = ""; fehler.append(f"{name}: App nicht geladen ({str(e)[:120]})")
        if t.strip():
            fehler.append(f"{name} Fehleranzeige der App: {t[:200]}")
        ctx.close()
    b.close()
print("Version", v.group(1) if v else "?")
if fehler:
    print("FEHLER:")
    for x in fehler:
        print("  " + x)
    sys.exit(1)
print("Keine Fehler.")
