#!/usr/bin/env python3
"""Compile and validate AdityaOS's static design-crew animation plan.

This is a build-time tool only. It starts no web server and adds no backend.
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "tools" / "crew-plan.json"
OUTPUT = ROOT / "assets" / "crew-plan.json"
DIST = ROOT / "dist"
REQUIRED_PAGES = ["compare/index.html", "download/index.html", "security/index.html", "roadmap/index.html", "about/index.html"]
ALLOWED_KEYS = {"selector", "name", "typeSelector"}
VALID_TYPE_SELECTORS = {":self", "h1", "h2", "h3", ".eyebrow"}


def compile_plan() -> dict:
    raw = json.loads(SOURCE.read_text(encoding="utf-8"))
    if raw.get("version") != 1 or not isinstance(raw.get("steps"), list):
        raise ValueError("crew plan must use version 1 and contain a steps array")

    html = (ROOT / "index.html").read_text(encoding="utf-8")
    classes = set()
    for group in re.findall("class=['\"]([^'\"]+)['\"]", html):
        classes.update(group.split())

    steps = []
    seen = set()
    for number, item in enumerate(raw["steps"], start=1):
        if not isinstance(item, dict) or set(item) - ALLOWED_KEYS:
            raise ValueError(f"step {number}: unexpected fields")
        selector = item.get("selector")
        name = item.get("name")
        if not isinstance(selector, str) or not selector.startswith("."):
            raise ValueError(f"step {number}: selector must target a page class")
        if selector in seen:
            raise ValueError(f"step {number}: duplicate selector {selector}")
        seen.add(selector)
        if not isinstance(name, str) or not name.strip():
            raise ValueError(f"step {number}: name is required")

        for class_name in re.findall(r"\.([a-zA-Z_][\w-]*)", selector):
            if class_name not in classes:
                raise ValueError(f"step {number}: .{class_name} is missing from index.html")

        type_selector = item.get("typeSelector")
        if type_selector is not None:
            if type_selector not in VALID_TYPE_SELECTORS:
                raise ValueError(f"step {number}: unsupported typeSelector {type_selector}")
            if type_selector not in {":self", ".eyebrow"} and not re.search(
                rf"<{re.escape(type_selector)}(?:\s|>)", html
            ):
                raise ValueError(f"step {number}: {type_selector} is missing from index.html")

        step = {"selector": selector, "name": name.strip()}
        if type_selector is not None:
            step["typeSelector"] = type_selector
        steps.append(step)

    if not steps:
        raise ValueError("crew plan must contain at least one step")
    return {"version": 1, "steps": steps}


def validate_pages() -> None:
    for relative in REQUIRED_PAGES:
        page = ROOT / relative
        if not page.is_file():
            raise ValueError(f"required page is missing: {relative}")
        html = page.read_text(encoding="utf-8")
        if 'href="/styles.css"' not in html or 'src="/script.js"' not in html:
            raise ValueError(f"{relative} must load the shared stylesheet and script")
    for asset in ("assets/favicon.svg", "assets/adityaos-mark.svg"):
        if not (ROOT / asset).is_file():
            raise ValueError(f"required brand asset is missing: {asset}")


def render(plan: dict) -> str:
    return json.dumps(plan, ensure_ascii=False, indent=2) + "\n"


def build_dist(compiled: str) -> None:
    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir()
    excluded = {".git", ".github", "tools", "dist", "__pycache__"}
    for child in ROOT.iterdir():
        if child.name in excluded:
            continue
        destination = DIST / child.name
        if child.is_dir():
            shutil.copytree(child, destination)
        elif child.name != "build.log":
            shutil.copy2(child, destination)
    (DIST / "assets").mkdir(exist_ok=True)
    (DIST / "assets" / "crew-plan.json").write_text(compiled, encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true", help="verify the committed generated plan")
    parser.add_argument("--build", action="store_true", help="compile the plan and create dist/")
    args = parser.parse_args()
    if not args.check and not args.build:
        parser.error("choose --check and/or --build")

    try:
        validate_pages()
        compiled = render(compile_plan())
        if args.check:
            if not OUTPUT.exists() or OUTPUT.read_text(encoding="utf-8") != compiled:
                raise ValueError("assets/crew-plan.json is stale; regenerate it with --build")
            print("Design crew plan: generated asset is up to date.")
        if args.build:
            OUTPUT.parent.mkdir(parents=True, exist_ok=True)
            OUTPUT.write_text(compiled, encoding="utf-8")
            build_dist(compiled)
            print(f"Static site compiled to {DIST.relative_to(ROOT)}/")
    except (OSError, json.JSONDecodeError, ValueError) as error:
        print(f"Build failed: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
