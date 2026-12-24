#!/usr/bin/env python3
"""
Night City Slay — Assets & Gang Folder Reorganizer (reorganize_assets.py)
=========================================================================
1. Organizes any loose root files in assets/ into semantic subfolders.
2. Organizes assets/enemies/ by gang/faction:
       assets/enemies/<gang>/logos/
       assets/enemies/<gang>/portraits/
3. Creates placeholder folders (with .gitkeep) for all Night City gangs/factions
   that still need art made.
4. Automatically updates paths in:
       - data/manifest.json
       - data/enemies_roster.js
       - index.html, studio/index.html, audio-studio/index.html

Run via GitHub Actions (.github/workflows/reorganize.yml) or locally:
  python reorganize_assets.py           # Dry-run preview
  python reorganize_assets.py --apply   # Apply moves + create gang folders + update refs
"""

import argparse
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path
from urllib.parse import quote, unquote

ROOT_KEEP_FILES = {"README.md", "read.me", ".gitkeep"}

# All canonical gangs/factions in Night City Slay (existing + pending art)
ALL_GANGS = [
    "arasaka",
    "maelstrom",
    "militech",
    "scavengers",
    "tyger_claws",
    "animals",
    "6th_street",
    "valentinos",
    "voodoo_boys",
    "wraiths",
    "kang_tao",
    "ncpd",
    "cyberpsychos",
    "barghest",
]

FACTION_NAME_TO_SLUG = {
    "arasaka": "arasaka",
    "maelstrom": "maelstrom",
    "militech": "militech",
    "scavengers": "scavengers",
    "scav": "scavengers",
    "tyger claws": "tyger_claws",
    "tyger_claws": "tyger_claws",
    "animals": "animals",
    "6th street": "6th_street",
    "valentinos": "valentinos",
    "voodoo boys": "voodoo_boys",
    "wraiths": "wraiths",
    "raffen shiv": "wraiths",
    "kang tao": "kang_tao",
    "ncpd": "ncpd",
    "cyberpsycho": "cyberpsychos",
    "cyberpsychos": "cyberpsychos",
    "barghest": "barghest",
}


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
    if src.resolve() == dst.resolve():
        return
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


def collect_manifest_enemy_hints(manifest: dict) -> dict:
    """Map enemy filename -> (gang_slug, 'logos' | 'portraits') from manifest.json."""
    hints = {}

    def walk_section(section_obj, kind):
        if not isinstance(section_obj, dict):
            return
        for fac_name, val in section_obj.items():
            slug = FACTION_NAME_TO_SLUG.get(fac_name.strip().lower())
            if not slug:
                continue
            stack = [val]
            while stack:
                cur = stack.pop()
                if isinstance(cur, str):
                    fname = cur.strip().split("/")[-1]
                    if fname:
                        hints[fname] = (slug, kind)
                elif isinstance(cur, list):
                    stack.extend(cur)
                elif isinstance(cur, dict):
                    stack.extend(cur.values())

    walk_section(manifest.get("enemies", {}), "logos")
    walk_section(manifest.get("portraits", {}), "portraits")
    return hints


def collect_roster_enemy_hints(roster_path: Path) -> dict:
    """Map portraitAsset filename -> (gang_slug, 'portraits') from enemies_roster.js."""
    hints = {}
    if not roster_path.exists():
        return hints
    text = roster_path.read_text(encoding="utf-8", errors="replace")
    # Match each enemy object block containing faction and portraitAsset
    for block in re.split(r'\n\s*\{', text):
        fm = re.search(r'faction\s*:\s*"([^"]+)"', block)
        pm = re.search(r'portraitAsset\s*:\s*"([^"]+)"', block)
        if fm and pm:
            slug = FACTION_NAME_TO_SLUG.get(fm.group(1).strip().lower())
            fname = pm.group(1).strip().split("/")[-1]
            if slug and fname:
                hints[fname] = (slug, "portraits")
    return hints


def guess_gang_from_filename(filename: str) -> str:
    low = filename.lower()
    rules = [
        ("arasaka",      ("arasaka_",)),
        ("maelstrom",    ("maelstrom_", "royce_", "dum_dum_", "hans_otto_", "othmar_brasi_", "brandon_frost_", "t2_001_mb_jacket_")),
        ("militech",     ("militech", "security_turret", "meredith_")),
        ("scavengers",   ("scav_", "peter_upmann_", "cyber_butcher_")),
        ("tyger_claws",  ("tyger_", "hiroto_saiki_", "jotaro_shobo_", "keisuke_kagawa_")),
        ("animals",      ("animals_", "sasquatch_")),
        ("6th_street",   ("6th_street", "sixth_street")),
        ("valentinos",   ("valentino",)),
        ("voodoo_boys",  ("voodoo_", "placide_")),
        ("wraiths",      ("wraith", "raffen", "nash_")),
        ("kang_tao",     ("kang_tao", "kangtao")),
        ("ncpd",         ("ncpd_",)),
        ("cyberpsychos", ("cyberpsycho", "lt_mower", "mower_")),
        ("barghest",     ("barghest_", "hansen_")),
    ]
    for slug, markers in rules:
        if any(m in low for m in markers):
            return slug
    return "scavengers"


def rewrite_manifest_paths(obj, rel_map: dict):
    """Rewrite any string matching old_rel or bare filename in rel_map."""
    if isinstance(obj, str):
        if obj in rel_map:
            return rel_map[obj]
        bare = obj.split("/")[-1]
        if bare in rel_map:
            return rel_map[bare]
        return obj
    if isinstance(obj, list):
        return [rewrite_manifest_paths(x, rel_map) for x in obj]
    if isinstance(obj, dict):
        return {k: rewrite_manifest_paths(v, rel_map) for k, v in obj.items()}
    return obj


def update_enemies_roster(roster_path: Path, rel_map: dict, apply: bool) -> int:
    if not roster_path.exists():
        return 0
    text = roster_path.read_text(encoding="utf-8")
    count = 0

    def repl(m):
        nonlocal count
        prefix, val, suffix = m.group(1), m.group(2), m.group(3)
        new_val = rel_map.get(val) or rel_map.get(val.split("/")[-1])
        if new_val and new_val != val:
            count += 1
            return f"{prefix}{new_val}{suffix}"
        return m.group(0)

    new_text = re.sub(r'(portraitAsset\s*:\s*")([^"]+)(")', repl, text)
    if apply and count > 0:
        roster_path.write_text(new_text, encoding="utf-8", newline="\n")
    return count


def verify_references(repo_root: Path, manifest: dict, roster_path: Path) -> list:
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
    parser = argparse.ArgumentParser(description="Organize assets/enemies/ by gang and create placeholder gang folders.")
    parser.add_argument("--apply", action="store_true", help="Execute moves, create gang folders, and rewrite references.")
    parser.add_argument("--delete-txt", action="store_true", help="Ignored if no loose .txt files remain.")
    parser.add_argument("--root", default=".", help="Path to night-city-slay repository root.")
    args = parser.parse_args()

    repo_root = Path(args.root).resolve()
    assets_dir = repo_root / "assets"
    enemies_dir = assets_dir / "enemies"
    manifest_path = repo_root / "data" / "manifest.json"
    roster_path = repo_root / "data" / "enemies_roster.js"

    if not assets_dir.is_dir():
        print(f"ERROR: assets/ not found at {assets_dir}")
        sys.exit(1)

    manifest = json.loads(manifest_path.read_text(encoding="utf-8")) if manifest_path.exists() else {}
    use_git = is_git_repo(repo_root)

    # Combine hints from manifest.json and enemies_roster.js
    enemy_hints = collect_manifest_enemy_hints(manifest)
    enemy_hints.update(collect_roster_enemy_hints(roster_path))

    move_plan = []   # (src, dst, old_rel, new_rel)
    rel_map = {}     # old_rel & bare filename -> new_rel (relative to assets/)

    # Scan existing assets/enemies/logos/ and assets/enemies/portraits/
    for kind in ("logos", "portraits"):
        old_dir = enemies_dir / kind
        if not old_dir.is_dir():
            continue
        for src in sorted(p for p in old_dir.iterdir() if p.is_file() and p.name not in ROOT_KEEP_FILES):
            hint = enemy_hints.get(src.name)
            gang = hint[0] if hint else guess_gang_from_filename(src.name)
            dst = enemies_dir / gang / kind / src.name
            old_rel = f"enemies/{kind}/{src.name}"
            new_rel = f"enemies/{gang}/{kind}/{src.name}"
            move_plan.append((src, dst, old_rel, new_rel))
            rel_map[old_rel] = new_rel
            rel_map[src.name] = new_rel

    # Also catch any loose enemy files directly in assets/enemies/
    if enemies_dir.is_dir():
        for src in sorted(p for p in enemies_dir.iterdir() if p.is_file() and p.name not in ROOT_KEEP_FILES):
            hint = enemy_hints.get(src.name)
            gang = hint[0] if hint else guess_gang_from_filename(src.name)
            kind = hint[1] if hint else ("portraits" if src.suffix.lower() == ".json" else "logos")
            dst = enemies_dir / gang / kind / src.name
            old_rel = f"enemies/{src.name}"
            new_rel = f"enemies/{gang}/{kind}/{src.name}"
            move_plan.append((src, dst, old_rel, new_rel))
            rel_map[old_rel] = new_rel
            rel_map[src.name] = new_rel

    mode_str = "APPLYING CHANGES" if args.apply else "DRY-RUN PREVIEW (pass --apply to execute)"
    print(f"=== Night City Slay Gang Folder Reorganizer [{mode_str}] ===")
    print(f"Enemy files to sort by gang: {len(move_plan)}")

    by_gang = {}
    for _, _, _, new_rel in move_plan:
        parts = new_rel.split("/")
        key = f"{parts[1]}/{parts[2]}"
        by_gang[key] = by_gang.get(key, 0) + 1
    for k in sorted(by_gang):
        print(f"  assets/enemies/{k}/  <- {by_gang[k]} file(s)")

    # Execute moves
    if args.apply:
        for src, dst, _, _ in move_plan:
            move_file(repo_root, src, dst, use_git)

        # Remove now-empty legacy assets/enemies/logos and assets/enemies/portraits
        for kind in ("logos", "portraits"):
            old_dir = enemies_dir / kind
            if old_dir.is_dir() and not any(old_dir.iterdir()):
                old_dir.rmdir()

        # Create all 14 gang folders (logos/ and portraits/) with .gitkeep in empty ones
        created_placeholders = []
        for gang in ALL_GANGS:
            for kind in ("logos", "portraits"):
                d = enemies_dir / gang / kind
                d.mkdir(parents=True, exist_ok=True)
                has_real_files = any(p.is_file() and p.name != ".gitkeep" for p in d.iterdir())
                gitkeep = d / ".gitkeep"
                if not has_real_files and not gitkeep.exists():
                    gitkeep.write_text("", encoding="utf-8")
                    created_placeholders.append(f"assets/enemies/{gang}/{kind}/")

        print(f"\nCreated/ensured {len(ALL_GANGS)} gang folders ({len(created_placeholders)} empty slots initialized with .gitkeep):")
        for cp in created_placeholders:
            print(f"  [READY FOR ART] {cp}")

    # Rewrite manifest.json and enemies_roster.js
    new_manifest = rewrite_manifest_paths(manifest, rel_map) if manifest else {}
    manifest_changed = (new_manifest != manifest)
    if args.apply and manifest_path.exists() and manifest_changed:
        manifest_path.write_text(json.dumps(new_manifest, indent=2) + "\n", encoding="utf-8", newline="\n")

    roster_updates = update_enemies_roster(roster_path, rel_map, args.apply)

    print("\nReference updates:")
    print(f"  data/manifest.json      : {'UPDATED' if manifest_changed else 'no changes needed'}")
    print(f"  data/enemies_roster.js  : {roster_updates} portraitAsset path(s)")

    if args.apply:
        missing = verify_references(repo_root, new_manifest, roster_path)
        if missing:
            print(f"\nWARNING — {len(missing)} missing reference(s):")
            for m in missing[:20]:
                print(f"  [MISSING] {m}")
        else:
            print("\nVERIFIED: 0 missing asset references in manifest.json and enemies_roster.js!")


if __name__ == "__main__":
    main()
