"""Regenerate the released graph using a trusted local ledger checkout.

Without a checkout, only refill the missing descriptions in the current file.
"""
import argparse
import json
from pathlib import Path
import subprocess
import sys

root = Path(__file__).resolve().parents[1] / "v4/public"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("ledger", type=Path, nargs="?")
args = parser.parse_args()
dest = root / "learning/data/record.public.json"
if args.ledger:
    payload = subprocess.check_output(
        [sys.executable, "scripts/record.py", "export", "--portfolio", str(root)],
        cwd=args.ledger.resolve(),
    )
else:
    payload = dest.read_bytes()
data = json.loads(payload)
if data.get("scope") != "public" or data.get("version") != 1:
    raise ValueError("Expected released Concept Space data")
# The ledger's own summary wins. The site's descriptions fill in where it has none.
descriptions = json.loads((root.parent / "content/concept-descriptions.json").read_text("utf-8"))
if args.ledger:
    own = {key for key, concept in data["concepts"].items() if concept.get("summary")}
    for key in sorted(own & descriptions.keys()):
        print("Now described by the ledger, drop from concept-descriptions.json:", key)
for key, concept in data["concepts"].items():
    if key in descriptions and (not args.ledger or not concept.get("summary")):
        concept["summary"] = descriptions[key]
# One plain sentence for each idea whose description is technical. It opens the idea's card.
plain = json.loads((root.parent / "content/concept-plain.json").read_text("utf-8"))
for key, concept in data["concepts"].items():
    if key in plain:
        concept["plain"] = plain[key]
for key in sorted((descriptions.keys() | plain.keys()) - data["concepts"].keys()):
    print("No such concept:", key)
for key, concept in data["concepts"].items():
    if not concept.get("summary"):
        print("No description:", key)
payload = (json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n").encode()
dest.with_suffix(".tmp").write_bytes(payload)
dest.with_suffix(".tmp").replace(dest)
subprocess.run(["node", str(root.parents[1] / "scripts/arrange-record.mjs")], check=True)
print(len(data["concepts"]), "concepts,", len(data["links"]), "links,", len(data["entries"]), "entries")
