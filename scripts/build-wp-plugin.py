#!/usr/bin/env python3
"""
Sync canonical game CSS/JS into the WordPress plugin folder and
generate a turnkey `wordpress/melon-flap-clouds.zip` archive ready
for WordPress Admin -> Plugins -> Add New -> Upload Plugin.
"""
import os
import shutil
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PLUGIN_DIR = ROOT / "wordpress" / "melon-flap-clouds"
ASSETS_DIR = PLUGIN_DIR / "assets"
ZIP_OUT = ROOT / "wordpress" / "melon-flap-clouds.zip"

JS_FILES = [
    "config.js",
    "storage.js",
    "leaderboard.js",
    "audio.js",
    "particles.js",
    "watermelon.js",
    "obstacles.js",
    "renderer.js",
    "engine.js",
    "main.js",
]


def sync_assets() -> None:
    css_dest = ASSETS_DIR / "css"
    js_dest = ASSETS_DIR / "js"
    css_dest.mkdir(parents=True, exist_ok=True)
    js_dest.mkdir(parents=True, exist_ok=True)

    shutil.copy2(ROOT / "css" / "game.css", css_dest / "game.css")
    for fname in JS_FILES:
        shutil.copy2(ROOT / "js" / fname, js_dest / fname)


def build_zip() -> None:
    if ZIP_OUT.exists():
        ZIP_OUT.unlink()

    with zipfile.ZipFile(ZIP_OUT, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for dirpath, _dirnames, filenames in os.walk(PLUGIN_DIR):
            for fname in sorted(filenames):
                if fname == ".DS_Store":
                    continue
                full_path = Path(dirpath) / fname
                rel_path = full_path.relative_to(PLUGIN_DIR.parent)
                zf.write(full_path, rel_path.as_posix())


def main() -> None:
    sync_assets()
    build_zip()
    print(f"Synced {len(JS_FILES)} JS files + CSS and created {ZIP_OUT}")


if __name__ == "__main__":
    main()
