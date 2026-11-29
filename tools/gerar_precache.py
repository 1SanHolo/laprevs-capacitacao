#!/usr/bin/env python3
"""Gera o arquivo precache.json na raiz com a lista de arquivos e versao SHA-1."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
INCLUDE_ROOT_FILES = ("index.html", "manifest.webmanifest")
INCLUDE_DIRS = ("assets", "js", "content", "consulta", "casos")
EXCLUDED_DIRS = {".git", "tools", "__pycache__"}
EXCLUDED_FILES = {".gitattributes", "service-worker.js", "precache.json", ".DS_Store", "Thumbs.db"}


def should_include(path: Path, rel_posix: str) -> bool:
    if path.name in EXCLUDED_FILES or path.suffix.lower() == ".md":
        return False
    parts = set(path.relative_to(ROOT_DIR).parts)
    if parts & EXCLUDED_DIRS:
        return False
    if rel_posix.startswith("/"):
        return False
    return True


def collect_files() -> list[str]:
    collected: list[str] = []

    for filename in INCLUDE_ROOT_FILES:
        file_path = ROOT_DIR / filename
        if file_path.is_file() and should_include(file_path, filename):
            collected.append(filename)

    for dirname in INCLUDE_DIRS:
        dir_path = ROOT_DIR / dirname
        if not dir_path.is_dir():
            continue
        for file_path in dir_path.rglob("*"):
            if not file_path.is_file():
                continue
            rel_posix = file_path.relative_to(ROOT_DIR).as_posix()
            if should_include(file_path, rel_posix):
                collected.append(rel_posix)

    return sorted(set(collected))


def compute_version(files: list[str]) -> str:
    digest = hashlib.sha1()
    for rel_posix in files:
        file_path = ROOT_DIR / rel_posix
        digest.update(rel_posix.encode("utf-8"))
        digest.update(b"\0")
        digest.update(file_path.read_bytes())
        digest.update(b"\0")
    return digest.hexdigest()[:10]


def main() -> int:
    arquivos = collect_files()
    versao = compute_version(arquivos)
    payload = {
        "versao": versao,
        "arquivos": arquivos,
    }
    output_path = ROOT_DIR / "precache.json"
    output_path.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"precache.json gerado com sucesso (versao: {versao}, arquivos: {len(arquivos)}).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
