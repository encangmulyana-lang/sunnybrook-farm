"""Take the four gate screenshots of Sunnybrook Farm with Playwright.

Usage: PYTHONPATH=~/.local/lib/python3.12/site-packages python3 take-shots.py
Loads game/index.html over http://localhost:8080 (serve.ts must be running)
with ?shot= scenes (deterministic, seeded), waits for the staged frame,
and saves JPEGs into screenshots/.
"""
import json
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
SHOTS = [
    ("1-farm.jpg", "farm"),
    ("2-harvest.jpg", "harvest"),
    ("3-shop.jpg", "shop"),
    ("4-evening.jpg", "evening"),
]

def main():
    shot_dir = ROOT / "screenshots"
    shot_dir.mkdir(exist_ok=True)
    errors = []
    results = {}
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 1280, "height": 800})
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        for name, scene in SHOTS:
            url = f"http://localhost:8080/index.html?shot={scene}&seed=7"
            page.goto(url, wait_until="load")
            page.wait_for_function("window.__shotReady === true")
            page.wait_for_timeout(300)
            path = shot_dir / name
            page.screenshot(path=str(path), type="jpeg", quality=82)
            results[name] = path.stat().st_size
        # Playability probe: load the real game (no ?shot) and check it runs.
        page.goto("http://localhost:8080/index.html", wait_until="load")
        page.wait_for_timeout(500)
        probe = page.evaluate("""() => {
          const c = document.getElementById('game');
          return { canvas: !!c, width: c.width, height: c.height,
                   title: document.title };
        }""")
        browser.close()
    print(json.dumps({"errors": errors, "sizes": results, "probe": probe}, indent=2))

if __name__ == "__main__":
    main()
