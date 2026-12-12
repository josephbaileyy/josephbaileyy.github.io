"""Regenerate the released graph using a trusted local ledger checkout."""
import argparse
import json
from pathlib import Path
import subprocess
import sys

root = Path(__file__).resolve().parents[1] / "v4/public"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("ledger", type=Path)
args = parser.parse_args()
payload = subprocess.check_output(
    [sys.executable, "scripts/record.py", "export", "--portfolio", str(root)],
    cwd=args.ledger.resolve(),
)
data = json.loads(payload)
if data.get("scope") != "public" or data.get("version") != 1:
    raise ValueError("Expected released Concept Space data")
dest = root / "learning/data/record.public.json"
dest.with_suffix(".tmp").write_bytes(payload)
dest.with_suffix(".tmp").replace(dest)
print(len(data["concepts"]), "concepts,", len(data["links"]), "links,", len(data["entries"]), "entries")
