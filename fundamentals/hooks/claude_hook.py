"""Claude Code PreToolUse adapter: adds an area doc the first time a covered file is touched."""

import hashlib
import json
import sys
import tempfile
from pathlib import Path

from area_docs import ROOT, docs_for


def main() -> None:
    event = json.load(sys.stdin)
    path = (event.get("tool_input") or {}).get("file_path")
    if not path:
        return
    try:
        relative = Path(path).resolve().relative_to(ROOT).as_posix()
    except ValueError:
        return
    chunks = []
    for doc in docs_for(ROOT, relative):
        key = f"{event.get('session_id')}-{event.get('agent_id', 'main')}-{doc}"
        seen = Path(tempfile.gettempdir()) / f"area-doc-{hashlib.sha256(key.encode()).hexdigest()}"
        if seen.exists():
            continue
        seen.touch()
        chunks.append(f"Area doc {doc.relative_to(ROOT)} covers {relative}:\n\n{doc.read_text()}")
    if chunks:
        output = {"hookEventName": "PreToolUse", "additionalContext": "\n\n".join(chunks)}
        print(json.dumps({"hookSpecificOutput": output}))


if __name__ == "__main__":
    main()
