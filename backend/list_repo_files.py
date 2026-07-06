#!/usr/bin/env python3
"""
list_repo_files.py — enumerate ingestible documents in a repo.

Walks a folder recursively and returns every ingestible document
(.pdf .docx .txt .md) as a list of dicts. Used by the backend's Local-mode
discovery: the file list is handed to Llama, which picks the relevant ones.
This module does NOT read file contents.

Importable:  from list_repo_files import list_files
CLI:         python list_repo_files.py /path/to/repo [--pretty]
"""

import os
import sys
import json

# Only these extensions are returned (matches what the app can ingest).
INGESTIBLE_EXTS = {".pdf", ".docx", ".txt", ".md"}

# Folders skipped entirely while walking (noise / not user docs).
SKIP_DIRS = {".git", "node_modules", "__pycache__", ".venv", "venv",
             ".idea", ".vscode", "dist", "build", ".next"}


def list_files(repo_path):
    """Return a sorted list of ingestible-doc dicts under repo_path.

    Raises FileNotFoundError / NotADirectoryError on a bad path.
    """
    root = os.path.abspath(os.path.expanduser(repo_path))
    if not os.path.exists(root):
        raise FileNotFoundError("path does not exist: " + root)
    if not os.path.isdir(root):
        raise NotADirectoryError("path is not a folder: " + root)

    out = []
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames
                       if d not in SKIP_DIRS and not d.startswith(".")]
        for fn in filenames:
            if fn.startswith("."):
                continue
            ext = os.path.splitext(fn)[1].lower()
            if ext not in INGESTIBLE_EXTS:
                continue
            abs_path = os.path.join(dirpath, fn)
            try:
                size_kb = round(os.path.getsize(abs_path) / 1024)
            except OSError:
                size_kb = None
            out.append({
                "name": fn,
                "path": os.path.relpath(abs_path, root),
                "abs_path": abs_path,
                "ext": ext.lstrip("."),
                "size_kb": size_kb,
            })

    out.sort(key=lambda r: r["path"].lower())
    return out


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if a != "--pretty"]
    pretty = "--pretty" in sys.argv[1:]
    path = args[0] if args else "."
    try:
        files = list_files(path)
    except Exception as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)
    print(json.dumps(files, indent=2 if pretty else None))
