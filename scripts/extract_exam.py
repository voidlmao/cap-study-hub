"""Prepare a private review packet from a paper and its independently supplied key."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

import pypdfium2 as pdfium

SITE = Path(__file__).resolve().parents[1]
NUMBER = re.compile(r"(?m)^\s*(?:\(\s*\)\s*)?([1-9]\d{0,2})[ \t]*[.．、](?!\d)[ \t]*")
OPTION = re.compile(r"[（(]([A-D])[）)]")


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def candidates(text):
    markers = list(NUMBER.finditer(text))
    result = []
    for i, marker in enumerate(markers):
        stop = markers[i + 1].start() if i + 1 < len(markers) else len(text)
        body = text[marker.end():stop]
        pieces = OPTION.split(body)
        choices = [part.strip() for part in pieces[2::2]] if pieces[1::2] == list("ABCD") else []
        result.append({"number":int(marker[1]), "prompt":pieces[0].strip(), "choices":choices,
                       "review":"pending"})
    return result


def group_candidates(pages):
    instruction = re.compile(r"(?m)^[^\n]*(?:回答|作答|閱讀)[^\n]{0,80}?(\d{1,3})\s*[~～至到－–-]\s*(\d{1,3})\s*題[^\n]*")
    groups = []
    for page in pages:
        for match in instruction.finditer(page["text"]):
            first, last = map(int, match.groups())
            if not 1 <= first < last <= first + 30:
                continue
            following = page["text"][match.end():]
            marker = NUMBER.search(following)
            groups.append({"page":page["page"], "first":first, "last":last,
                           "instruction":match[0], "passage":following[:marker.start()] if marker else following,
                           "review":"pending"})
    return groups


def extract(path, ocr):
    pages = []
    with pdfium.PdfDocument(path) as document:
        for index, page in enumerate(document):
            layer = page.get_textpage()
            text = layer.get_text_bounded().replace("\r\n", "\n")
            layer.close()
            method = "text"
            if not text.strip() and ocr:
                if not shutil.which("tesseract"):
                    raise ValueError("Install local Tesseract and the requested languages for --ocr.")
                with tempfile.TemporaryDirectory() as temp:
                    png = Path(temp) / "page.png"
                    page.render(scale=2.5).to_pil().save(png)
                    text = subprocess.check_output(
                        ["tesseract", str(png), "stdout", "-l", ocr], text=True)
                method = "ocr"
            pages.append({"page":index + 1, "method":method if text.strip() else "needs-ocr",
                          "text":text})
            page.close()
    return pages


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("paper", type=Path)
    parser.add_argument("answer", type=Path)
    parser.add_argument("out", type=Path, help="New JSON file outside the site checkout")
    parser.add_argument("--ocr", metavar="LANG", help="Local Tesseract language(s) for empty pages")
    args = parser.parse_args()
    if args.out.resolve().is_relative_to(SITE):
        parser.error("Choose private staging outside the site checkout.")
    settings = {"extractorVersion":2,"ocr":args.ocr,"paperSha256":digest(args.paper),"answerSha256":digest(args.answer)}
    if args.out.exists():
        previous = json.loads(args.out.read_text())
        if all(previous.get(k) == v for k, v in settings.items()):
            print("Inputs unchanged. Reusing existing private review packet.")
            return
        parser.error("The sources or extraction settings changed. Choose a new review file.")
    paper = extract(args.paper, args.ocr)
    packet = {**settings,
              "paperPages":paper, "answerPages":extract(args.answer, args.ocr),
              "groupCandidates":group_candidates(paper),
              "candidates":[dict(row, page=p["page"]) for p in paper for row in candidates(p["text"])]}
    args.out.parent.mkdir(parents=True, exist_ok=True)
    with args.out.open("x", encoding="utf-8") as out:
        json.dump(packet, out, ensure_ascii=False, indent=2)
    print(f"{len(paper)} pages, {len(packet['candidates'])} candidates awaiting review")


if __name__ == "__main__":
    main()
