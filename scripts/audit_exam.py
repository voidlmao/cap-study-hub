"""Check source hashes, question page locations and a numbered PDF answer column."""
import argparse
import json
from pathlib import Path
import re

import pypdfium2 as pdfium
from extract_exam import digest
from pdf_region import answer_rows


def audit(package, paper, answer):
    p = json.loads(package.read_text())
    if digest(paper) != p["paperSha256"] or digest(answer) != p["answerSha256"]:
        raise ValueError("Original PDF checksum mismatch")
    with pdfium.PdfDocument(answer) as document:
        page = document[p["answerKey"]["page"]-1]
        cols = p["keyColumns"]
        keys = answer_rows(page.get_textpage(), cols["numbers"], cols["answers"])
    if keys != p["answerKey"]["numbers"]:
        raise ValueError("Printed answer column and reviewed key differ")
    checked = 0
    with pdfium.PdfDocument(paper) as document:
        if len(document) != p["paperPages"]:
            raise ValueError("Paper length differs from review")
        for q in p["questions"]:
            if q["review"] != "verified":
                continue
            n = str(q["number"])
            page = document[q["page"]-1]
            text = page.get_textpage().get_text_bounded().replace("\r\n","\n")
            if not re.search(r"(?m)^\s*(?:\(\s*\)\s*)?"+n+r"\s*[.．、](?!\d)",text):
                raise ValueError(f"Question #{n} missing on indicated page; manual review required")
            if keys.get(n) != q["checkedAnswer"]:
                raise ValueError(f"Question #{n} answer differs")
            checked += 1
            page.close()
    return checked


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    for name in ("package","paper","answer"):
        cli.add_argument(name,type=Path)
    args = cli.parse_args()
    print(f"{audit(args.package,args.paper,args.answer)} question locations and answers verified")
