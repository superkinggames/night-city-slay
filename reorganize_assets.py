#!/usr/bin/env python3
"""
Night City Slay — Assets Directory Reorganizer (reorganize_assets.py)
=====================================================================
Cleans up loose files in assets/ into semantic subfolders, archives or prunes
legacy .txt duplicates, and automatically updates paths in:
  - data/manifest.json
  - data/enemies_roster.js
  - index.html, studio/index.html, audio-studio/index.html

Usage (run from the root of your night-city-slay repo):
  python reorganize_assets.py                  # Dry-run preview (makes NO changes)
  python reorganize_assets.py --apply          # Move files (git mv) + archive .txt + update refs
  python reorganize_assets.py --apply --delete-txt   # Same, but git rm legacy .txt files
  python reorganize_assets.py --apply --keep-txt     # Move .txt files into subfolders too
"""

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path
from urllib.parse import quote, unquote

EXISTING_KEEP_DIRS = {"cyberware", "items", "tarot", "audio"}
ROOT_KEEP_FILES = {"README.md", "read.me", ".gitkeep"}

TARGET_SUBDIRS = [
    "ui",
    "icons",
    "hubs",
    "enemies/logos",
    "enemies/portraits",
    "vfx",
]


def is_git_repo(repo_root: Path) -> bool:
    return (repo_root / ".git").exists()


def is_git_tracked(repo_root: Path, rel_path: Path) -> bool:
    try:
        r = subprocess.run(
            ["git", "ls-files", "--error-unmatch", str(rel_path)],
            cwd=str(repo_root),
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=False,
        )
        return r.returncode == 0
    except FileNotFoundError:
        return False


def move_file(repo_root: Path, src: Path, dst: Path, use_git: bool) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    rel_src = src.relative_to(repo_root)
    rel_dst = dst.relative_to(repo_root)
    if use_git and is_git_tracked(repo_root, rel_src):
        res = subprocess.run(
            ["git", "mv", str(rel_src), str(rel_dst)],
            cwd=str(repo_root),
            capture_output=True,
            text=True,
            check=False,
        )
        if res.returncode == 0:
            return
    shutil.move(str(src), str(dst))


def delete_file(repo_root: Path, src: Path, use_git: bool) -> None:
    rel_src = src.relative_to(repo_root)
    if use_git and is_git_tracked(repo_root, rel_src):
        res = subprocess.run(
            ["git", "rm", "-f", str(rel_src)],
            cwd=str(repo_root),
            capture_output=True,
            text=True,
            check=False,
        )
        if res.returncode == 0:
            return
    src.unlink(missing_ok=True)


def collect_manifest_hints(manifest: dict) -> dict:
    """Map loose filenames referenced in manifest.json to their target subfolder."""
    hints = {}

    def add_val(val, folder):
        if isinstance(val, str):
            val = val.strip()
            if val and "/" not in val:
                hints[val] = folder
        elif isinstance(val, list):
            for item in val:
                add_val(item, folder)
        elif isinstance(val, dict):
            for v in val.values():
                add_val(v, folder)

    add_val(manifest.get("ui", {}), "ui")
    add_val(manifest.get("districts", {}), "ui")
    add_val(manifest.get("hubs", {}), "hubs")
    add_val(manifest.get("enemies", {}), "enemies/logos")
    add_val(manifest.get("portraits", {}), "enemies/portraits")
    add_val(manifest.get("actions", {}), "vfx")
    return hints


def collect_roster_portraits(roster_path: Path) -> set:
    if not roster_path.exists():
        return set()
    text = roster_path.read_text(encoding="utf-8", errors="replace")
    found = set()
    for m in re.finditer(r'portraitAsset\s*:\s*"([^"]+)"', text):
        val = m.group(1).strip()
        if "/" not in val:
            found.add(val)
    return found


def classify_asset(filename: str, manifest_hints: dict, roster_portraits: set) -> str:
    """Return target subfolder under assets/ for a loose root asset file."""
    low = filename.lower()

    # 1. Exact manifest / roster matches first
    if filename in manifest_hints:
        return manifest_hints[filename]
    if filename in roster_portraits:
        return "enemies/portraits"

    # If it's a .txt paired with a known .html, match the .html's folder
    if low.endswith(".txt"):
        html_pair = filename[:-4] + ".html"
        if html_pair in manifest_hints:
            return manifest_hints[html_pair]

    # 2. Icons (.png / .ico)
    if low.endswith((".png", ".ico", ".svg", ".webp")):
        return "icons"

    # 3. UI headers, district logos, V avatar
    if (
        "top_header_logo" in low
        or low.startswith(("ncs_cocogoose", "choose_ur_path", "victory", "defeat", "watson_", "japantown_", "v_avatar"))
    ):
        return "ui"

    # 4. Hubs (80x14 headers + 80x22 hub scenes)
    if (
        "hub_location_art" in low
        or low.startswith(("vicktor_", "victor_", "misty_", "v_apt_", "v_apart_", "pasted_image_hub"))
    ):
        return "hubs"

    # 5. VFX / Action overlays
    if low.startswith(("bullet_", "blood_", "impact_", "shock_", "explode_", "comic_", "action_", "slash_", "spark_")):
        return "vfx"

    # 6. Enemy portraits (named bosses/elites, unit portraits, turrets)
    portrait_markers = (
        "_portrait_",
        "_unit_",
        "_guard_",
        "_enforcer_",
        "_goon_",
        "security_turret",
        "royce_",
        "jotaro_",
        "hiroto_",
        "keisuke_",
        "dum_dum_",
        "hans_otto_",
        "othmar_brasi_",
        "brandon_frost_",
        "peter_upmann_",
        "cyber_butcher_",
        "arasaka_heavy_mech",
    )
    if any(k in low for k in portrait_markers):
        return "enemies/portraits"

    # 7. Enemy faction logos
    logo_markers = (
        "arasaka_",
        "maelstrom_",
        "militech",
        "scav_",
        "tyger_claws",
        "thumbnails_",
        "t2_001_mb_jacket_",
    )
    if any(low.startswith(k) for k in logo_markers):
        return "enemies/logos"

    # 8. Pending item icons if any exist loosely
    if "_icon_22x16" in low:
        return "items"

    # Fallback: leave unclassified files in ui/misc rather than losing them
    return "ui"


def rewrite_manifest_obj(obj, moved_map: dict):
    """Recursively rewrite loose asset filenames in manifest.json using moved_map."""
    if isinstance(obj, str):
        return moved_map.get(obj, obj)
    if isinstance(obj, list):
        return [rewrite_manifest_obj(x, moved_map) for x in obj]
    if isinstance(obj, dict):
        return {k: rewrite_manifest_obj(v, moved_map) for k, v in obj.items()}
    return obj


def update_enemies_roster(roster_path: Path, moved_map: dict, apply: bool) -> int:
    if not roster_path.exists():
        return 0
    text = roster_path.read_text(encoding="utf-8")
    count = 0

    def repl(m):
        nonlocal count
        prefix, val, suffix = m.group(1), m.group(2), m.group(3)
        if val in moved_map:
            count += 1
            return f"{prefix}{moved_map[val]}{suffix}"
        return m.group(0)

    new_text = re.sub(r'(portraitAsset\s*:\s*")([^"]+)(")', repl, text)
    if apply and count > 0:
        roster_path.write_text(new_text, encoding="utf-8", newline="\n")
    return count


def update_html_icon_refs(html_path: Path, moved_map: dict, apply: bool) -> int:
    if not html_path.exists():
        return 0
    text = html_path.read_text(encoding="utf-8")
    count = 0

    def repl(m):
        nonlocal count
        prefix = m.group(1)  # e.g. href=" or href="../
        raw_name = m.group(2)  # filename right after assets/
        suffix = m.group(3)  # closing quote
        decoded = unquote(raw_name)
        if decoded in moved_map:
            new_rel = moved_map[decoded]
            # Preserve URL encoding (%20) if the original used it
            if "%20" in raw_name:
                parts = new_rel.split("/")
                encoded = "/".join(quote(p) for p in parts)
            else:
                encoded = new_rel
            count += 1
            return f"{prefix}{encoded}{suffix}"
        return m.group(0)

    new_text = re.sub(r'((?:href|src)=["\'](?:\.\./|\./)?assets/)([^/"\']+)(["\'])', repl, text)
    if apply and count > 0:
        html_path.write_text(new_text, encoding="utf-8", newline="\n")
    return count


def verify_references(repo_root: Path, manifest: dict, roster_path: Path) -> list:
    """Verify every referenced asset in manifest.json and enemies_roster.js exists on disk."""
    assets_dir = repo_root / "assets"
    missing = []

    def check_val(val, label):
        if isinstance(val, str):
            v = val.strip()
            if not v or v.endswith("/"):
                return
            if not (assets_dir / v).exists():
                missing.append(f"{label}: assets/{v}")
        elif isinstance(val, list):
            for x in val:
                check_val(x, label)
        elif isinstance(val, dict):
            for k, v in val.items():
                check_val(v, f"{label}.{k}")

    for section in ("ui", "districts", "hubs", "enemies", "portraits", "actions"):
        if section in manifest:
            check_val(manifest[section], f"manifest.{section}")

    if roster_path.exists():
        text = roster_path.read_text(encoding="utf-8", errors="replace")
        for m in re.finditer(r'portraitAsset\s*:\s*"([^"]+)"', text):
            val = m.group(1).strip()
            if not (assets_dir / val).exists():
                missing.append(f"enemies_roster.js: assets/{val}")

    return missing


def main():
    parser = argparse.ArgumentParser(description="Reorganize Night City Slay assets/ folder cleanly.")
    parser.add_argument("--apply", action="store_true", help="Execute file moves and rewrite references (default is dry-run).")
    parser.add_argument("--delete-txt", action="store_true", help="Delete legacy assets/*.txt files instead of archiving to _archive/legacy_txt/.")
    parser.add_argument("--keep-txt", action="store_true", help="Move legacy assets/*.txt files into the new subfolders alongside .html files.")
    parser.add_argument("--root", default=".", help="Path to night-city-slay repository root (default: current directory).")
    args = parser.parse_args()

    repo_root = Path(args.root).resolve()
    assets_dir = repo_root / "assets"
    manifest_path = repo_root / "data" / "manifest.json"
    roster_path = repo_root / "data" / "enemies_roster.js"
    html_files = [
        repo_root / "index.html",
        repo_root / "studio" / "index.html",
        repo_root / "audio-studio" / "index.html",
    ]

    if not assets_dir.is_dir():
        print(f"ERROR: assets/ directory not found at {assets_dir}")
        print("Run this script from the root of your night-city-slay repository.")
        sys.exit(1)

    manifest = {}
    if manifest_path.exists():
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    else:
        print(f"WARNING: {manifest_path} not found; falling back to filename-based classification only.")

    manifest_hints = collect_manifest_hints(manifest)
    roster_portraits = collect_roster_portraits(roster_path)
    use_git = is_git_repo(repo_root)

    loose_files = sorted(
        p for p in assets_dir.iterdir()
        if p.is_file() and p.name not in ROOT_KEEP_FILES
    )

    if not loose_files:
        print("assets/ root is already clean — no loose files to move.")
        sys.exit(0)

    move_plan = []      # (src_path, dst_path, new_rel_under_assets)
    txt_plan = []       # (src_path, action_desc, dst_path_or_None)
    moved_map = {}      # old_filename -> new_rel_under_assets

    for src in loose_files:
        if src.suffix.lower() == ".txt" and not args.keep_txt:
            if args.delete_txt:
                txt_plan.append((src, "DELETE", None))
            else:
                dst = repo_root / "_archive" / "legacy_txt" / src.name
                txt_plan.append((src, "ARCHIVE", dst))
            continue

        folder = classify_asset(src.name, manifest_hints, roster_portraits)
        dst = assets_dir / folder / src.name
        new_rel = f"{folder}/{src.name}"
        move_plan.append((src, dst, new_rel))
        moved_map[src.name] = new_rel

    # Summary by destination folder
    by_folder = {}
    for _, _, new_rel in move_plan:
        folder = new_rel.rsplit("/", 1)[0]
        by_folder[folder] = by_folder.get(folder, 0) + 1

    mode_str = "APPLYING CHANGES" if args.apply else "DRY-RUN PREVIEW (pass --apply to execute)"
    print(f"=== Night City Slay Asset Reorganizer [{mode_str}] ===")
    print(f"Repo root : {repo_root}")
    print(f"Git repo  : {'Yes (will use git mv)' if use_git else 'No (will use shutil.move)'}")
    print(f"Loose files found in assets/: {len(loose_files)}")
    print("\nPlanned subfolder moves:")
    for folder in sorted(by_folder):
        print(f"  assets/{folder}/  <- {by_folder[folder]} file(s)")
    if txt_plan:
        action = "DELETE" if args.delete_txt else "ARCHIVE -> _archive/legacy_txt/"
        print(f"  Legacy .txt files : {len(txt_plan)} file(s) ({action})")

    if not args.apply:
        print("\nSample moves (first 15):")
        for src, _, new_rel in move_plan[:15]:
            print(f"  assets/{src.name}  ->  assets/{new_rel}")
        if len(move_plan) > 15:
            print(f"  ... and {len(move_plan) - 15} more")

    # Apply file moves
    if args.apply:
        for src, dst, _ in move_plan:
            move_file(repo_root, src, dst, use_git)
        for src, action, dst in txt_plan:
            if action == "DELETE":
                delete_file(repo_root, src, use_git)
            elif dst is not None:
                move_file(repo_root, src, dst, use_git)

    # Update references
    new_manifest = rewrite_manifest_obj(manifest, moved_map) if manifest else {}
    manifest_changed = (new_manifest != manifest)
    if args.apply and manifest_path.exists() and manifest_changed:
        manifest_path.write_text(json.dumps(new_manifest, indent=2) + "\n", encoding="utf-8", newline="\n")

    roster_updates = update_enemies_roster(roster_path, moved_map, args.apply)
    html_updates = {}
    for hf in html_files:
        cnt = update_html_icon_refs(hf, moved_map, args.apply)
        if cnt > 0:
            html_updates[str(hf.relative_to(repo_root))] = cnt

    print("\nReference updates:")
    print(f"  data/manifest.json      : {'UPDATED' if manifest_changed else 'no changes needed'}")
    print(f"  data/enemies_roster.js  : {roster_updates} portraitAsset path(s)")
    if html_updates:
        for hrel, cnt in html_updates.items():
            print(f"  {hrel:23s} : {cnt} icon path(s)")
    else:
        print("  HTML icon refs          : 0 changes needed")

    if args.apply:
        missing = verify_references(repo_root, new_manifest, roster_path)
        if missing:
            print(f"\nWARNING — {len(missing)} referenced asset(s) not found on disk:")
            for m in missing[:20]:
                print(f"  [MISSING] {m}")
        else:
            print("\nVERIFIED: 0 missing asset references in manifest.json and enemies_roster.js!")
        print("\nNext steps:")
        print("  git status")
        print('  git commit -am "Reorganize assets/ into semantic subfolders"')
        print("  git push")
    else:
        print("\nDry run complete. Run with --apply to execute these changes.")


if __name__ == "__main__":
    main()
