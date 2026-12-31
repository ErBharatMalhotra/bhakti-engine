import csv
import io
import json
import os
import argparse
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

os.environ["OMP_THREAD_LIMIT"] = "1"
parser = argparse.ArgumentParser(description="Generate local English OCR for historical scan editions")
parser.add_argument("--content", required=True, type=Path)
parser.add_argument("--cache", required=True, type=Path)
parser.add_argument("--tesseract", default="tesseract")
parser.add_argument("--workers", type=int, default=6)
parser.add_argument("--slug", action="append", required=True)
args = parser.parse_args()
root = args.content
cache = args.cache
cache.mkdir(parents=True, exist_ok=True)
exe = args.tesseract
books = json.loads((root / "books.json").read_text(encoding="utf8"))
slugs = args.slug

def recognize(job):
    slug, page = job
    dest = cache / slug / f"{page}.json"
    if dest.exists():
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        image = Path(td) / "page.png"
        with Image.open(root / "scans" / slug / f"{page}.webp") as im:
            im.save(image)
        result = subprocess.run([exe, str(image), "stdout", "-l", "eng", "--psm", "3", "tsv"],
                                capture_output=True, encoding="utf8", errors="replace",
                                timeout=90, check=True)
    lines = {}
    confidence = []
    for row in csv.DictReader(io.StringIO(result.stdout), delimiter="\t"):
        word = (row.get("text") or "").strip()
        try:
            conf = float(row["conf"])
        except (ValueError, KeyError):
            continue
        if not word or conf < 0:
            continue
        key = tuple(row.get(k) for k in ("block_num", "par_num", "line_num"))
        lines.setdefault(key, []).append(word)
        confidence.extend([conf] * len(word))
    text = "\n".join(" ".join(words) for words in lines.values())
    score = sum(confidence) / len(confidence) if confidence else 0
    tmp = dest.with_suffix(".tmp")
    tmp.write_text(json.dumps({"text": text, "confidence": score}), encoding="utf8")
    tmp.replace(dest)

for slug in slugs:
    book = next(b for b in books if b["slug"] == slug)
    if book["language"] != "en" or book["format"] != "facsimile":
        raise ValueError(slug)
    pages = sorted(int(p.stem) for p in (root / "scans" / slug).glob("*.webp"))
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        list(pool.map(recognize, ((slug, n) for n in pages)))
    print(slug, len(pages), "complete", flush=True)
