import argparse
import json
from pathlib import Path

parser = argparse.ArgumentParser(description="Import confidence-filtered local OCR for scan editions")
parser.add_argument("--content", required=True, type=Path)
parser.add_argument("--cache", required=True, type=Path)
parser.add_argument("--slug", action="append", required=True)
parser.add_argument("--min-confidence", type=float, default=75)
parser.add_argument("--write", action="store_true")
args = parser.parse_args()
manifest = args.content / "books.json"
books = json.loads(manifest.read_text(encoding="utf8"))
updates = []
for slug in args.slug:
    book = next(b for b in books if b["slug"] == slug)
    if book["format"] != "facsimile" or book["language"] != "en" or book.get("ocrFile"):
        raise ValueError("Ineligible edition: " + slug)
    if not book["sourceUrl"].startswith("https://archive.org/details/"):
        raise ValueError("Unsupported source: " + slug)
    pages = sorted(int(p.stem) for p in (args.content / "scans" / slug).glob("*.webp"))
    accepted = {}
    for n in pages:
        file = args.cache / slug / f"{n}.json"
        if not file.exists():
            raise ValueError("Incomplete OCR: " + str(file))
        item = json.loads(file.read_text(encoding="utf8"))
        text = item["text"].strip()
        if item["confidence"] >= args.min_confidence and sum(c.isalpha() for c in text) >= 100:
            if len(text) > 20000:
                raise ValueError("Oversized OCR page")
            accepted[str(n)] = text
    print(slug, len(accepted), "/", len(pages))
    if not accepted:
        continue
    updates.append((book, accepted))
if args.write:
    (args.content / "ocr").mkdir(exist_ok=True)
    for book, accepted in updates:
        rel = "ocr/" + book["slug"] + ".json"
        (args.content / rel).write_text(json.dumps(accepted, ensure_ascii=False) + "\n", encoding="utf8")
        book.update(ocrFile=rel, ocrSourceUrl=book["sourceUrl"], ocrMethod="local-tesseract")
    manifest.write_text(json.dumps(books, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
