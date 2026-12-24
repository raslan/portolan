"""Which area doc covers a file, for any harness. Run directly to check for dead paths."""

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
AREAS = "docs/areas"
MARKER = "Read before touching:"


def covered_paths(doc: Path) -> list[str]:
    for line in doc.read_text().splitlines():
        if line.startswith(MARKER):
            return re.findall(r"`([^`]+)`", line)
    return []


def docs_for(root: Path, relative: str) -> list[Path]:
    return [
        doc
        for doc in sorted((root / AREAS).glob("*.md"))
        if any(
            relative.startswith(path) if path.endswith("/") else relative == path
            for path in covered_paths(doc)
        )
    ]


def problems(root: Path) -> list[str]:
    found = []
    for doc in sorted((root / AREAS).glob("*.md")):
        paths = covered_paths(doc)
        if not paths:
            found.append(f"{AREAS}/{doc.name}: no `{MARKER}` line naming files")
        found += [
            f"{AREAS}/{doc.name}: {path} does not exist"
            for path in paths
            if not (root / path).exists()
        ]
    return found


if __name__ == "__main__":
    result = problems(ROOT)
    print("\n".join(result))
    sys.exit(1 if result else 0)
