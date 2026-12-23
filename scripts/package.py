#!/usr/bin/env python3
"""
Package SweaterTabs for:
1. Chrome Web Store upload ZIP (dist/sweatertabs-chrome-web-store.zip) — pure chrome_url_overrides.newtab
2. Local unpacked Chrome build (~/Library/Application Support/SweaterTabs for Chrome)
3. Local unpacked Dia build (~/Library/Application Support/SweaterTabs for Dia) — includes background.js for Dia Cmd+T!
4. Self-contained GitHub Pages mirror of scenes/ & icons/ inside docs/
"""
import json
import pathlib
import shutil
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
DOCS = ROOT / "docs"

EXTENSION_FILES = [
    "manifest.json",
    "newtab.html",
    "styles.css",
    "app.js",
    "scenes/plush.js",
    "scenes/santa-argyle.js",
    "icons/icon16.png",
    "icons/icon48.png",
    "icons/icon128.png",
]

def main():
    for rel in EXTENSION_FILES:
        if not (ROOT / rel).exists():
            raise FileNotFoundError(f"Missing required extension file: {rel}")

    # 1. Sync scenes/ & icons/ into docs/
    for sub in ("scenes", "icons"):
        dst = DOCS / sub
        if dst.exists():
            shutil.rmtree(dst)
        shutil.copytree(ROOT / sub, dst)
    print("Synced scenes/ & icons/ into docs/")

    # 2. Build clean Chrome Web Store ZIP (no background.js / no tabs permission!)
    DIST.mkdir(parents=True, exist_ok=True)
    zip_path = DIST / "sweatertabs-chrome-web-store.zip"
    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for rel in EXTENSION_FILES:
            zf.write(ROOT / rel, arcname=rel)
    print(f"Built Chrome Web Store ZIP: {zip_path} ({zip_path.stat().st_size:,} bytes)")

    # 3. Deploy unpacked builds to permanent Chrome & Dia folders
    app_support = pathlib.Path.home() / "Library" / "Application Support"
    base_manifest = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))

    # Chrome build
    chrome_dir = app_support / "SweaterTabs for Chrome"
    chrome_dir.mkdir(parents=True, exist_ok=True)
    for rel in EXTENSION_FILES:
        out_file = chrome_dir / rel
        out_file.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(ROOT / rel, out_file)
    bg_chrome = chrome_dir / "background.js"
    if bg_chrome.exists():
        bg_chrome.unlink()
    print(f"Deployed Chrome build to: {chrome_dir}")

    # Dia build (adds background.js + tabs permission so Cmd+T opens SweaterTabs!)
    dia_dir = app_support / "SweaterTabs for Dia"
    dia_dir.mkdir(parents=True, exist_ok=True)
    for rel in EXTENSION_FILES:
        if rel == "manifest.json":
            continue
        out_file = dia_dir / rel
        out_file.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(ROOT / rel, out_file)
    shutil.copy2(ROOT / "background.js", dia_dir / "background.js")
    dia_manifest = dict(base_manifest)
    dia_manifest["name"] = "SweaterTabs for Dia"
    dia_manifest["permissions"] = list(dict.fromkeys(list(base_manifest.get("permissions", [])) + ["tabs"]))
    dia_manifest["background"] = {"service_worker": "background.js"}
    (dia_dir / "manifest.json").write_text(json.dumps(dia_manifest, indent=2) + "\n", encoding="utf-8")
    print(f"Deployed Dia build (with Cmd+T redirect) to: {dia_dir}")

if __name__ == "__main__":
    main()
