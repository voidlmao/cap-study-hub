"""Build a static CAP catalog from a directory of reviewed exam packages."""
import argparse
from collections import Counter
import fcntl
import hashlib
import io
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import unicodedata
from urllib.parse import urlsplit

SITE = Path(__file__).resolve().parents[1]
SUBJECTS = {"國文":"chinese", "英文":"english", "數學":"math", "自然":"nature", "社會":"society"}
EXAMS = {"official", "school", "midterm", "final", "mock", "practice"}
GENERATED = re.compile(r"(?:index|items)-[a-f0-9]{64}\.json|asset-[a-f0-9]{64}\.png|paper-[a-f0-9]{64}\.pdf")
SHARD_SIZE = 64


def require(test, message):
    if not test:
        raise ValueError(message)


def encoded(value):
    return (json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n").encode()


def sha(data):
    return hashlib.sha256(data).hexdigest()


def normalized(value):
    return " ".join(unicodedata.normalize("NFKC", value).split())


def text(value):
    require(isinstance(value, str) and value.strip(), "Expected nonempty text")
    return value.strip()


def integer(value, low=1, high=10000):
    require(type(value) is int and low <= value <= high, f"Expected integer {low}..{high}")
    return value


def digest(value):
    require(isinstance(value, str) and re.fullmatch("[a-f0-9]{64}", value), "Invalid SHA-256")
    return value


def link(value):
    value = text(value)
    if re.fullmatch(r"papers/[a-z0-9-]+\.pdf", value):
        return value
    url = urlsplit(value)
    require(url.scheme == "https" and url.hostname and not url.username and not url.password
            and not any(ch.isspace() or ch == "\\" for ch in value), "Expected public HTTPS URL or existing papers/ PDF")
    return value


def public_pdf(value, paper_hash):
    value = link(value)
    if value.startswith("papers/"):
        require(sha((SITE / value).read_bytes()) == paper_hash, "Linked local paper hash mismatch")
    return value


def beneath(folder, value):
    path = (folder / text(value)).resolve()
    require(path.is_relative_to(folder.resolve()) and path.is_file(), "Missing package file or path outside package")
    return path


def asset_file(folder, asset, blobs):
    from PIL import Image, ImageOps
    raw = beneath(folder, asset["file"]).read_bytes()
    require(sha(raw) == digest(asset["sha256"]), "Asset checksum mismatch")
    with Image.open(io.BytesIO(raw)) as im:
        require(im.format in {"PNG","JPEG","WEBP"} and im.width*im.height <= 20_000_000, "Unsupported raster asset")
        clean = ImageOps.exif_transpose(im).convert("RGBA")
        clean.info.clear()
        output = io.BytesIO()
        clean.save(output, format="PNG")
    data = output.getvalue()
    name = f"asset-{sha(data)}.png"
    blobs[name] = data
    return {"file":name, "alt":text(asset["alt"])}


def fingerprint(prompt, choices, passage="", asset_ids=()):
    return sha(encoded([normalized(prompt), [normalized(v) for v in choices], normalized(passage), list(asset_ids)]))


def legacy_keys():
    output = subprocess.check_output(["node", str(SITE / "scripts/legacy-inventory.cjs")])
    keys = {}
    for row in json.loads(output):
        if row.get("subject") and row.get("number"):
            keys[("cap", str(row["year"]), row["subject"], row["number"])] = row["answer"]
        if row.get("digest"):
            keys[(row["digest"], row["number"])] = row["answer"]
        if row.get("plain"):
            keys[("text", fingerprint(row["prompt"], row["choices"]))] = row["answer"]
    return keys


def metadata(p):
    info = {"subject":p["subject"], "examType":p["examType"], "title":text(p["title"])}
    require(info["subject"] in SUBJECTS and info["examType"] in EXAMS, "Unknown subject or exam type")
    for k, limits in {"year":(1,3000), "grade":(7,9), "semester":(1,2), "volume":(1,6)}.items():
        if k in p:
            info[k] = integer(p[k], *limits)
    for k in ("school","chapter","topic"):
        if k in p:
            info[k] = text(p[k])
    return info


def compile_package(path, private, seen, blobs, counts):
    p = json.loads(path.read_text())
    slug = text(p["id"])
    require(re.fullmatch("[a-z0-9]+(?:-[a-z0-9]+)*", slug) and len(slug) <= 100, "Invalid paper ID")
    rights = p["rights"]
    require(rights in {"reference","licensed","private"}, "Unknown rights status")
    require(private or rights != "private", "Private paper cannot enter a public catalog")
    text(p["rightsEvidence"])
    paper_hash, answer_hash = digest(p["paperSha256"]), digest(p["answerSha256"])
    require(p["answerKey"]["sha256"] == answer_hash, "Answer key belongs to a different file")
    page_count = integer(p["paperPages"])
    letters = p["answerKey"]["numbers"]
    common = metadata(p)
    for key in ("source","answerSource"):
        if key in p:
            common[key] = link(p[key])
    if private and "paperFile" in p:
        data = beneath(path.parent, p["paperFile"]).read_bytes()
        require(sha(data) == paper_hash and data.startswith(b"%PDF-"), "Wrong local paper")
        name = f"paper-{paper_hash}.pdf"
        blobs[name] = data
        pdf = "catalog/" + name
    else:
        pdf = public_pdf(p["pdf"], paper_hash)
    if not private:
        require("source" in common and "answerSource" in common, "Missing public attribution")
    practice_pages = p.get("practicePages")
    if practice_pages is not None:
        require(isinstance(practice_pages, list) and practice_pages, "Missing learner-safe PDF pages")
        require([integer(i, 1, page_count) for i in practice_pages] == sorted(set(practice_pages)), "Invalid practice page order")
        require(p["answerKey"].get("page") not in practice_pages, "Answer key present in practice pages")
        common["localPaper"] = {"sha256": paper_hash, "pages": practice_pages}
    rows, numbers = [], set()
    for q in p["questions"]:
        n = integer(q["number"])
        require(n not in numbers, f"Repeated question number {n}")
        numbers.add(n)
        if q["review"] == "pending":
            counts["pending"] += 1
            continue
        require(q["review"] == "verified", f"Unknown review for #{n}")
        page = integer(q["page"], 1, page_count)
        require(practice_pages is None or page in practice_pages, "Question outside practice pages")
        letter = letters.get(str(n))
        require(isinstance(letter,str) and re.fullmatch("[A-D]",letter), f"Missing single-answer key for #{n}")
        require(q["checkedAnswer"] == letter, f"Reviewed answer disagrees with sheet at #{n}")
        answer = "ABCD".index(letter)
        row = {**common, "id":f"import:{slug}:{n}", "number":n, "pdf":pdf.split("#")[0]+f"#page={page}",
               "verification":"verified", "title":f"{common['title']}・第 {n} 題"}
        for k in ("chapter","topic"):
            if k in q:
                row[k] = text(q[k])
        if "volume" in q:
            row["volume"] = integer(q["volume"],1,6)
        new_assets = {}
        item = {"id":row["id"], "answer":answer}
        keys = [(paper_hash,n)]
        if p.get("capSession") == "regular":
            require(common["examType"] == "official" and "year" in common, "Invalid CAP identity")
            keys.append(("cap",str(common["year"]),SUBJECTS[common["subject"]],n))
        if rights == "reference":
            require(not any(k in q for k in ("prompt","passage","choices","assets","explanation")), "Reference packages contain locators only")
            item.update(prompt=f"請開啟下方原始題本，閱讀第 {n} 題後選答。", choices=list("ABCD"), originalOptions=True)
            preview = f"原始題本 PDF 第 {page} 頁"
        else:
            choices = q["choices"]
            require(isinstance(choices,list) and 2 <= len(choices) <= 4, f"Invalid choices at #{n}")
            choices = [text(v) for v in choices]
            require(answer < len(choices), f"Answer outside choices at #{n}")
            assets = [asset_file(path.parent, a, new_assets) for a in q.get("assets", [])]
            item.update(prompt=text(q["prompt"]), choices=choices, assets=assets)
            for k in ("passage","explanation"):
                if k in q:
                    item[k] = text(q[k])
            if "group" in q:
                group = p["groups"][q["group"]]
                require("passage" not in item, "Duplicate passage definitions")
                item["passage"] = text(group["passage"])
                item["assets"] = [asset_file(path.parent, a, new_assets) for a in group.get("assets", [])] + assets
            keys.append(("text",fingerprint(item["prompt"], choices, item.get("passage",""), [a["file"] for a in item["assets"]])))
            preview = item["prompt"][:100]
        existing = [seen[k] for k in keys if k in seen]
        require(all(v == answer for v in existing), f"Conflicting duplicate at {slug} #{n}")
        for k in keys:
            seen[k] = answer
        if existing:
            counts["duplicates"] += 1
            continue
        blobs.update(new_assets)
        row.update(preview=preview, search=[row["topic"]] if row.get("topic") else [])
        rows.append((row,item))
    return slug, sorted(rows,key=lambda pair:pair[0]["number"])


def store_json(blobs, prefix, value):
    data = encoded(value)
    path = f"{prefix}-{sha(data)}.json"
    blobs[path] = data
    return path


def build(inputs, private=False):
    blobs, indexes, counts, slugs = {}, [], Counter(), set()
    seen = legacy_keys()
    files = sorted(inputs.glob("*.exam.json"))
    require(files, "No *.exam.json packages found")
    for path in files:
        try:
            slug, rows = compile_package(path, private, seen, blobs, counts)
            require(slug not in slugs, "Paper IDs must be unique")
            slugs.add(slug)
        except (KeyError, IndexError, TypeError, ValueError, OSError) as exc:
            raise ValueError(f"{path.name}: {exc}") from exc
        metadata_rows = []
        for start in range(0, len(rows), SHARD_SIZE):
            chunk = rows[start:start+SHARD_SIZE]
            shard = store_json(blobs, "items", [item for _,item in chunk])
            metadata_rows.extend(dict(row, shard=shard) for row,_ in chunk)
        if metadata_rows:
            indexes.append(store_json(blobs, "index", metadata_rows))
        counts["imported"] += len(rows)
    blobs["manifest.json"] = encoded({"version":1,"count":counts["imported"],"indexes":indexes})
    return blobs, counts


def install(blobs, out):
    out.mkdir(parents=True, exist_ok=True)
    fd = os.open(out, os.O_RDONLY)
    try:
        fcntl.flock(fd, fcntl.LOCK_EX)
        for path in out.iterdir():
            if re.fullmatch(r"\.cap-[a-zA-Z0-9_]+\.part", path.name) and path.is_file() and not path.is_symlink():
                path.unlink()
                continue
            require(path.is_file() and not path.is_symlink() and (path.name == "manifest.json" or GENERATED.fullmatch(path.name)), "Output must be a dedicated catalog directory")
        changed = 0
        # Publish immutable objects before the manifest; a failed write leaves the previous manifest readable.
        for name, data in blobs.items():
            path = out / name
            if path.exists() and path.read_bytes() == data:
                continue
            with tempfile.NamedTemporaryFile(dir=out, prefix=".cap-", suffix=".part", delete=False) as temp:
                try:
                    temp.write(data)
                    temp.flush()
                    os.chmod(temp.name,0o644)
                    os.replace(temp.name,path)
                finally:
                    Path(temp.name).unlink(missing_ok=True)
            changed += 1
        for path in out.iterdir():
            if path.name not in blobs:
                path.unlink()
        return changed
    finally:
        os.close(fd)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("packages",type=Path)
    cli.add_argument("out",type=Path)
    cli.add_argument("--private",action="store_true",help="Build a local-only catalog outside the checkout")
    args = cli.parse_args()
    if args.private and args.out.resolve().is_relative_to(SITE):
        cli.error("Private output must be outside the checkout.")
    try:
        blobs, counts = build(args.packages, args.private)
        changed = install(blobs, args.out)
    except (ValueError,OSError,subprocess.CalledProcessError) as exc:
        cli.exit(1, f"Import stopped: {exc}\n")
    print(json.dumps({**counts, "filesWritten":changed}))


if __name__ == "__main__":
    main()
