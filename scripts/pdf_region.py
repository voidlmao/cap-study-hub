"""Capture a reviewed figure or extract a numbered answer column from a local PDF."""
import argparse
import json
from pathlib import Path
import re

import pypdfium2 as pdfium
from extract_exam import SITE, digest


def answer_rows(layer, numbers, answers):
    """Match each answer to the printed number on the same horizontal baseline."""
    lines = {}
    for i in range(layer.count_chars()):
        char = layer.get_text_range(i, 1)
        if not re.fullmatch("[0-9A-D]", char):
            continue
        x1,y1,x2,y2 = layer.get_charbox(i)
        x, y = (x1+x2)/2, (y1+y2)/2
        for role, box, pattern in (("number",numbers,"[0-9]"),("answer",answers,"[A-D]")):
            if box[0] <= x <= box[2] and box[1] <= y <= box[3] and re.fullmatch(pattern,char):
                baseline = next((line for line in lines if abs(y-line) < 3), y)
                lines.setdefault(baseline, {"number":[], "answer":[]})[role].append((x,char))
    output = {}
    for fields in lines.values():
        n, a = ("".join(c for _,c in sorted(fields[k])) for k in ("number","answer"))
        if not re.fullmatch("[1-9][0-9]*",n) or not re.fullmatch("[A-D]",a) or n in output:
            raise ValueError("Ambiguous or missing answer row. Adjust the selection or transcribe manually.")
        output[n] = a
    if not output:
        raise ValueError("No numbered answers in selection.")
    return dict(sorted(output.items(), key=lambda p:int(p[0])))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pdf",type=Path)
    parser.add_argument("page",type=int,help="One-based PDF page")
    parser.add_argument("out",type=Path,help="New file in private staging")
    parser.add_argument("--box",nargs=4,type=float,required=True,metavar=("LEFT","BOTTOM","RIGHT","TOP"))
    parser.add_argument("--numbers",nargs=4,type=float,help="Number column rectangle to pair with answer --box")
    args = parser.parse_args()
    if args.out.resolve().is_relative_to(SITE) or args.out.exists():
        parser.error("Choose a new file in private staging.")
    with pdfium.PdfDocument(args.pdf) as d:
        if not 1 <= args.page <= len(d):
            parser.error("Page outside document")
        page = d[args.page-1]
        w,h = page.get_size()
        for l,b,r,t in (args.box, *([args.numbers] if args.numbers else [])):
            if not (0 <= l < r <= w and 0 <= b < t <= h):
                parser.error("Rectangle outside page. Units are PDF points, origin bottom left.")
        if args.numbers:
            numbers = answer_rows(page.get_textpage(),args.numbers,args.box)
            with args.out.open("x") as target:
                json.dump({"sha256":digest(args.pdf),"page":args.page,"numbers":numbers},target,indent=2)
        else:
            l,b,r,t = args.box
            with args.out.open("xb") as target:
                page.render(scale=2,crop=(l,b,w-r,h-t)).to_pil().save(target,format="PNG")


if __name__ == "__main__":
    main()
