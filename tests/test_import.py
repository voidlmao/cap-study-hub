"""Regression checks use invented test strings exclusively in temporary directories."""
import hashlib
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
import import_bank as bank
from extract_exam import candidates, group_candidates
from PIL import Image


class ImportTests(unittest.TestCase):
    def setUp(self):
        stage = tempfile.TemporaryDirectory()
        self.addCleanup(stage.cleanup)
        self.folder = Path(stage.name)
        self.out = self.folder / "catalog"
        self.package = {"id":"test-set","examType":"practice","title":"QA 範例","subject":"英文",
                        "year":115,"grade":7,"semester":1,"volume":1,"rights":"licensed",
                        "rightsEvidence":"Invented regression fixture for local tests.",
                        "source":"https://example.org/","pdf":"https://example.org/p.pdf",
                        "answerSource":"https://example.org/k.pdf","paperSha256":"1"*64,
                        "paperPages":2,"answerSha256":"2"*64,"answerKey":{"sha256":"2"*64,"numbers":{"1":"A"}},
                        "questions":[{"number":1,"page":2,"review":"verified","checkedAnswer":"A",
                                      "prompt":"QA sample","choices":["one","two"]}]}

    def build(self):
        (self.folder/"test.exam.json").write_text(json.dumps(self.package))
        # The application reads a fresh inventory for each build.
        with patch.object(bank,"legacy_keys",side_effect=dict):
            return bank.build(self.folder)

    def test_incremental_and_incident_recovery(self):
        blobs,counts = self.build()
        self.assertEqual(counts["imported"],1)
        self.assertEqual(bank.install(blobs,self.out),3)
        times = {p:p.stat().st_mtime_ns for p in self.out.iterdir()}
        self.assertEqual(bank.install(self.build()[0],self.out),0)
        self.assertEqual(times,{p:p.stat().st_mtime_ns for p in self.out.iterdir()})
        self.package["questions"][0]["checkedAnswer"] = "D"
        with self.assertRaisesRegex(ValueError,"disagrees"):
            self.build()
        self.assertEqual(blobs["manifest.json"],(self.out/"manifest.json").read_bytes())
        self.package["questions"][0]["review"] = "pending"
        blobs,counts=self.build()
        self.assertEqual(counts["pending"],1)
        bank.install(blobs,self.out)
        self.assertEqual([p.name for p in self.out.iterdir()],["manifest.json"])

    def test_subject_rights_urls_and_answer_validation(self):
        for key, value in (("subject","未知"),("grade",6),("rights","private"),
                           ("source","file:///tmp/secret"),("answerSha256","0"*64)):
            with self.subTest(key=key),patch.dict(self.package,{key:value}):
                with self.assertRaises(ValueError):
                    self.build()
        with patch.dict(self.package,{"rights":"reference"}),self.assertRaisesRegex(ValueError,"locators only"):
            self.build()
        self.package["questions"][0]["checkedAnswer"]="D"
        self.package["answerKey"]["numbers"]["1"]="D"
        with self.assertRaisesRegex(ValueError,"outside choices"):
            self.build()

    def test_content_duplicates_and_conflicts(self):
        q=self.package["questions"][0]
        self.package["questions"].append(dict(q, number=2,prompt="  ＱＡ sample  "))
        self.package["answerKey"]["numbers"]["2"]="A"
        _, counts = self.build()
        self.assertEqual((counts["imported"],counts["duplicates"]),(1,1))
        self.package["questions"][1]["checkedAnswer"]="B"
        self.package["answerKey"]["numbers"]["2"]="B"
        with self.assertRaisesRegex(ValueError,"Conflicting duplicate"):
            self.build()

    def test_shared_passage_asset_and_private_paths(self):
        path=self.folder/"fig.png"
        Image.new("RGB",(2,2),"black").save(path)
        img={"file":"fig.png","sha256":hashlib.sha256(path.read_bytes()).hexdigest(),"alt":"測試用方格"}
        self.package["groups"]={"g":{"passage":"QA group passage", "assets":[img]}}
        q=self.package["questions"][0]
        q["group"]="g"
        self.package["questions"].append(dict(q,number=2,prompt="second prompt"))
        self.package["answerKey"]["numbers"]["2"]="A"
        blobs,counts=self.build()
        self.assertEqual(counts["imported"],2)
        self.assertEqual(sum(k.startswith("asset-") for k in blobs),1)
        items=json.loads(next(v for k,v in blobs.items() if k.startswith("items-")))
        self.assertEqual(items[0]["passage"],items[1]["passage"])
        self.assertEqual(items[0]["assets"],items[1]["assets"])
        img["file"]="../outside"
        with self.assertRaisesRegex(ValueError,"outside package"):
            self.build()

    def test_scale_and_incremental_isolation(self):
        q=self.package["questions"][0]
        self.package["questions"]=[dict(q,number=i,prompt=f"sample {i}") for i in range(1,3001)]
        self.package["answerKey"]["numbers"]={str(i):"A" for i in range(1,3001)}
        blobs, counts=self.build()
        shards={k for k in blobs if k.startswith("items-")}
        self.assertEqual(counts["imported"],3000)
        self.assertEqual(len(shards),47)
        self.assertLessEqual(max(len(json.loads(blobs[k])) for k in shards),64)
        index=json.loads(next(v for k,v in blobs.items() if k.startswith("index-")))
        self.assertFalse(any("answer" in r or "choices" in r for r in index))
        self.package["questions"][87]["prompt"]="modified sample"
        after,_=self.build()
        self.assertEqual(len(shards.intersection(after)),46)

    def test_shared_text_extraction(self):
        pages=[{"page":2,"text":"請閱讀下文，回答 2 ～ 3 題\n範例題組文字\n2. 題目"}]
        group, = group_candidates(pages)
        self.assertEqual((group["first"],group["last"],group["page"]),(2,3,2))
        self.assertEqual(group["passage"].strip(),"範例題組文字")

    def test_numbered_option_extraction(self):
        parsed=candidates("說明\n1. 題幹\n(A)甲 (B)乙 (C)丙 (D)丁\n2. 第二題\n1.25 公尺")
        self.assertEqual([q["number"] for q in parsed],[1,2])
        self.assertEqual(parsed[0]["choices"],list("甲乙丙丁"))
        self.assertEqual(parsed[1]["choices"],[])
        self.assertTrue(all(q["review"]=="pending" for q in parsed))


if __name__=="__main__":
    unittest.main()
