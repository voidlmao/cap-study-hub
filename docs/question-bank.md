# Question bank architecture and import guide

The Pages application is static HTML, CSS and classic JavaScript. Study progress belongs to the browser. The original 660 records use their existing IDs. The extension adds 59 scored references, bringing the integrated bank to 719. The 24 new math references are from the 111 regular CAP paper and have no established volume. The 35 new English references cover Book 4, from the 112 school-year second-semester third assessment at Kaohsiung Municipal Minzu Junior High School. The original IDs and progress keys are preserved.

## Page loading and identity

1. Loading `dataset-loader.js` registers `CAPDataset.rows()` without a network request. The existing bank still initializes its legacy scripts.
2. Opening the bank requests `catalog/manifest.json` and its search indexes. Each index contains metadata and a preview of up to 100 prompt characters or a PDF page locator. Search covers these fields. Long passages, assets, options and answer keys live in the detail files.
3. Calling a row's asynchronous `getQuestion()` fetches one shard of at most 64 items. Each contains a zero-based answer, choices and prompt. Licensed or private text entries can also supply a passage, explanation and images with alternative text. The frontend renders math and posts feedback after submission. A static client can inspect downloaded answer data.
4. Parallel callers share an in-flight request. The manifest and index metadata are cached for the page lifetime, and the loader retains up to eight detail shards. A failed request can be retried. File names include a content hash. Reload a tab if its older release has been retired.
5. Every imported ID has the form `import:<paper-id>:<original-number>`. Keep the paper ID stable across corrections. Use a distinct paper ID for a supplementary session, language section or independently numbered paper.

The public catalog can be reproduced entirely from `catalog-sources` and the trusted legacy data scripts. Node reads the legacy data to resolve original CAP year, subject and item number, school paper checksums and simple text duplicates. The compiler also compares paper checksum and number across imported packages. For text entries it compares Unicode-normalized prompts, ordered options, passages and image hashes. Exact matches reuse the first entry in filename order. Different scoring keys for the same identity stop the build. Reordered options, paraphrases, separately encoded figures and questions split across different sources still require review.

## Local prerequisites

Use Python 3.11 or newer and Node.js 18 or newer on macOS or Linux. The public reference build uses the Python standard library and Node. PDF review needs pypdfium2. Figure processing needs Pillow. A local virtual environment outside the checkout keeps those dependencies out of the release.

```sh
python3 -m venv ../cap-import-env
. ../cap-import-env/bin/activate
python -m pip install pypdfium2 Pillow
```

## Prepare and review a paper

Work in a private directory outside the checkout. Record the issuer, source page, exact paper and answer versions, session, numbering scheme, and the basis for the intended use. Check both PDFs, including corrections. A source URL, a file in Drive, public visibility or inclusion in the old website does not establish redistribution permission. Keep private documents, extraction packets and source-specific permission records outside the public repository.

```sh
python scripts/extract_exam.py ../private/paper.pdf ../private/key.pdf ../private/review.json
```

The extractor reads embedded text and marks pages without text for OCR. With local Tesseract and the requested language packs installed, `--ocr chi_tra+eng` runs OCR only on empty pages. Text-bearing pages with corrupted math, handwritten marks, columns or a scrambled text layer require visual review. The packet contains page text, both PDF checksums, candidate numbers, prompts, choices and group ranges. Candidate recognition can pick up cover instructions or formulas. The same inputs and settings reuse the saved review packet.

Compare the numbered candidates against the rendered paper, including every choice, minus sign, exponent, figure label, shared passage and page continuation. Use LaTeX for reviewed mathematical expressions. To capture a figure, table, map or meaningful layout, specify its rectangle in PDF points, measured from the lower left. These commands illustrate the audited paper and its private answer sheet.

```sh
python scripts/pdf_region.py papers/111-math.pdf 2 ../private/figure-1.png --box 310 645 536 696
python scripts/pdf_region.py ../private/111P_Answer.pdf 1 ../private/math-key.json --numbers 80 175 112 675 --box 345 175 380 675
```

The second command joins the printed question numbers and answer letters by position. This matters for multi-subject sheets where a column ends earlier than its neighbor. Ambiguous rows need manual transcription. For layouts without numbered columns, transcribe the item-to-letter map from the answer sheet and independently compare it to the rendered original. Multi-select, compensated items, listening/audio and constructed responses have no automatic scoring support in this importer.

## Author a reviewed package

Use the checked-in `catalog-sources/111-math.exam.json` as a complete example. A source directory holds one or more `*.exam.json` packages. Keep the full set of packages that should appear in the target catalog. Omitting a previously included package withdraws its entries on rebuild.

| Field | Meaning |
|---|---|
| id, title, subject, examType | Stable paper ID, learner-facing title, one of 國文／英文／數學／自然／社會, and official / school / midterm / final / mock / practice |
| year, grade, semester, volume, school, chapter, topic | Optional source-supported values. Grade 7–9, semester 1–2, volume 1–6. Per-question topic, chapter and volume can override paper metadata. |
| source, pdf, answerSource | Public source page, paper PDF and answer page/file. HTTPS links or existing repository PDFs under papers/. A private build may use a local paperFile relative to the package. |
| paperSha256, answerSha256, paperPages | Lowercase SHA-256 digests of the exact two original files and the physical paper page count |
| answerKey | Object with the answer PDF sha256 and numbers mapping original numbers to A–D. The optional page and keyColumns fields support repeatable positional audit. |
| rights, rightsEvidence | reference for scoring facts and locators, licensed for approved text and assets, private for local study. Record the actual grant and its scope for licensed packages. |
| capSession | Set regular only for a regular official CAP sitting. The compiler uses this value to identify copies already present in the legacy bank. |
| questions | Each item has number, physical page (cover is 1), review and checkedAnswer. Use pending until the page, options, assets and key have been checked. |
| prompt, choices, passage, explanation | Content fields for licensed/private questions. Supply 2–4 options and a checked answer that matches the independent answerKey entry. |
| assets | Each image has a package-relative file, sha256 and meaningful alt text. Review its permission as part of the package grant. The compiler verifies the checksum and strips image metadata before storing one PNG per pixel encoding. |
| groups | Optional map keyed by group ID. Each entry supplies passage and optional assets. A question's group refers to it. |

A reference package rejects copied question text, options, passages, explanations and assets. Its question is generated from the original number, and the student reads the source PDF. Rights declarations and review flags are editorial decisions. The compiler enforces the chosen output mode and checks consistency. It cannot authenticate a permission grant or decide if a transcription is correct.

## Build, test and preview

```sh
python scripts/import_bank.py catalog-sources catalog
python -B -m unittest discover -s tests -v
node --test tests/test-loader.cjs
python scripts/preview_catalog.py catalog
```

Open the printed loopback URL. The compiler validates the full intended inventory before installing it. It writes changed content-addressed shards, assets and indexes, switches the manifest last, and retires obsolete generated files. Repeating an unchanged import writes zero files. A lock serializes concurrent installs into the same dedicated catalog directory. This approach revalidates metadata on each run and avoids re-extracting unchanged PDFs.

For personal study, keep both reviewed packages and their compiled catalog outside the checkout. The preview server serves only the checkout and the selected catalog, bound to loopback. A private package's optional paperFile must match paperSha256. Only private builds copy a local source PDF. The private catalog replaces the public extension in this preview. Include the desired reference packages in the private build if they belong in that preview and do not duplicate a paper ID.

```sh
python scripts/import_bank.py ../private/packages ../private/preview/catalog --private
python scripts/preview_catalog.py ../private/preview/catalog
```

## Verified batch and remaining coverage

| Source | Examined | New public entries | Other outcome |
|---|---:|---:|---|
| 111 regular CAP, mathematics, multiple choice | 25 | 24 PDF references | Q13 matched existing cap111-math13 including its answer |
| 115 regular CAP, math multiple choice | 25 | 0 | All already in the bank. Positional checking resolved Q25 as D. |
| Minzu school English, Book 4, reading Q16–50 | 35 | 35 PDF references | All page locators and letters checked against the school paper. Listening Q1–15 excluded. |
| Chinese, science, social studies | 0 in this import | 0 | No newly verified paper in this batch |
| 111 math constructed response | 2 on original paper | 0 | Requires manual scoring |

All 25 page locations matched printed question numbers on physical pages 2–10. All 25 independently transcribed answers matched the math column in the rendered answer sheet and its positional extraction. This is a location and answer audit. Full-text extraction was checked privately for four of those same questions, including the two diagrams on physical page 2 and the mathematical expressions omitted or flattened by the text layer. Those four are a subset of the public references. No original exam text, images or PDF were added to the public catalog. Volume is unknown for all 24 new references.

The 13-page paper yielded 37 raw question-number candidates. All 25 target numbers occurred once on the nine multiple-choice pages. The remaining 12 candidates are outside that page range. The group detector found the 24–25 passage. The native text layer loses visual details such as absolute-value bars and superscripts. Review the original PDF when scoring or transcribing.

With the private answer sheet in place, QA can independently repeat the source check.

```sh
python scripts/audit_exam.py catalog-sources/111-math.exam.json papers/111-math.pdf ../private/111P_Answer.pdf
```

The pre-update inventory contained 432 CAP records, 80 school-exam records and 148 other existing records. It included 37 question crops, 130 exam-page images, nine school-exam files, 11 PDFs and ten chunks for four additional assembled PDFs. Some legacy code contains personal library URLs. This catalog links the official issuer, its publicly linked answer sheet and the existing local math PDF. The pre-existing files did not provide a blanket redistribution grant.

The GitHub Pages build reconstructs the four split legacy papers with checksum checks, compiles the catalog in a temporary directory, compares it with the release and tests the loader. The deployable artifact contains the static app, catalog and learner assets. Import sources, tests and private staging are excluded from the Pages artifact.

The school PDF prints the key on page 1. For a package with a mixed question/answer PDF, set `practicePages` to the ordered, individually checked physical pages suitable for learners (3–8 for Minzu). The app lets the learner select the original school PDF, checks its SHA-256 in the browser, and creates a temporary PDF containing only the permitted practice pages. The browser loads the bundled MIT-licensed pdf-lib 1.17.1 only after the student selects the matching file. The source portal remains available for attribution. The file and generated PDF stay on the learner’s device and expire when the tab closes. No new source PDFs, passages or figures are in the repository.

Seven importer tests and two loader tests passed. The scale fixture compiled 3,000 synthetic records into 47 detail shards, and a single question edit preserved 46 shard files.

The evaluated paper checksum is `573b6a5b3a7b2564fcb32dd61cfc990ef302080ffcb601e3579a7bd88f365cf6`. The answer sheet checksum is `37cc7270caaa0173522933c36217a24ed59cc389563d7f27bd360dbad0b62bee`. The answer sheet came from a CRC-checked nested ZIP member in private study materials. This check covered that member. For other papers, resolve original PDF and answer links through the source inventory and use the publisher's access conditions.
