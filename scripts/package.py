#!/usr/bin/env python3
"""
Package SweaterTabs for:
1. Chrome Web Store upload ZIP (dist/sweatertabs-chrome-web-store.zip)
2. Local unpacked Chrome & Dia installations
3. Self-contained GitHub Pages mirror of scenes/ & icons/ inside docs/
"""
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

    # 1. Sync scenes/ & icons/ into docs/ so GitHub Pages (/docs) is 100% self-contained
    for sub in ("scenes", "icons"):
        dst = DOCS / sub
        if dst.exists():
            shutil.rmtree(dst)
        shutil.copytree(ROOT / sub, dst)
    print("Synced scenes/ & icons/ into docs/")

    # 2. Build clean Chrome Web Store ZIP (zero dev files, zero docs/, zero .DS_Store)
    DIST.mkdir(parents=True, exist_ok=True)
    zip_path = DIST / "sweatertabs-chrome-web-store.zip"
    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for rel in EXTENSION_FILES:
            zf.write(ROOT / rel, arcname=rel)
    print(f"Built Chrome Web Store ZIP: {zip_path} ({zip_path.stat().st_size:,} bytes)")

    # 3. Deploy unpacked builds to permanent Chrome & Dia folders
    app_support = pathlib.Path.home() / "Library" / "Application Support"
    for target_name in ("SweaterTabs for Chrome", "SweaterTabs for Dia"):
        target = app_support / target_name
        target.mkdir(parents=True, exist_ok=True)
        for rel in EXTENSION_FILES:
            out_file = target / rel
            out_file.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(ROOT / rel, out_file)
        print(f"Deployed unpacked extension to: {target}")

if __name__ == "__main__":
    main()
