# Amended

Compares two editions of a payor policy PDF, then re-checks a checklist that was written from the older one.

**Demo:** https://aashwatsingh.github.io/amended/

A payor's policy says what has to be in a prior authorization request. Teams turn those rules into checklists. When the payor publishes a new edition, someone has to work out which checklist items are now wrong. Amended does the first pass and gives a page number in both editions for every answer.

It is plain Python with one dependency (PyMuPDF). There is no language model, so the same two files always give the same answer.

## What it reports

1. **The checklist, checked again.** Each item is *holds*, *moved*, *read again*, *edit* or *no match*.
2. **New duties.** Rules in the newer edition that no checklist item covers.
3. **Billing codes.** Changes to the code table, cell by cell.
4. **Mistakes in the payor's document.** Section numbers that lead nowhere or to the wrong section, and billing codes with two digits swapped.

The demo runs on two real North Carolina Medicaid policies: 8F (ABA therapy, December 2020 to August 2026) and 10A (physical, occupational and speech therapy, January 2020 to October 2026).

## Run it

```bash
pip install -r requirements.txt
python fetch.py
python -m amended data/nc-8f-2020-12-01.pdf data/nc-8f-2026-08-01.pdf \
  --checklist checklists/aba-2020.json --key keys/8f.json
```

`fetch.py` downloads the four PDFs from the state's site and checks each file's SHA-256. The PDFs are not in this repository because they carry an American Medical Association copyright notice for the billing codes. If the state has replaced a file, `fetch.py` says so and saves it under another name.

Add `--full` to print every uncovered rule, or `--json FILE` to save the whole report.

### Your own checklist

A checklist is a JSON file. Each item has a question, a section, and either the sentence it came from or a cell in the code table:

```json
{"id": "A3", "check": "Reauthorization asks for 180 days at most",
 "section": "5.1", "quote": "cover up to 180 calendar days for the reauthorization"}
```

If the quote isn't in the older edition, the item comes back as *not sourced*. Amended doesn't guess.

## How it works

1. `parse.py` reads each PDF into numbered rules, using indents, fonts and list markers. Headers, footers and the change log are left out.
2. `compare.py` pairs old rules with new ones, first by exact words, then by how many uncommon words they share, with a preference for the same section.
3. `facts.py` compares what matters inside each pair: numbers with their units, billing codes, "not", and "must" against "should" or "may". A pair with a difference there is *changed*. Any other difference in wording is *reworded*.
4. `checklist.py` traces each item to its old rule and reports what happened to it.
5. `codes.py` and `selfcheck.py` handle the code table and the payor's own mistakes.

## How often it is right

Each policy ends with the payor's own table of what it changed. Those tables became 128 claims a program can check. They are in `keys/`, with a list of the rows left out and why.

| | 8F, not seen before | 10A, used for tuning |
|---|---|---|
| Changes in the payor's table that Amended found | 66 of 70 | 57 of 58 |
| Old and new rules paired correctly, among pairs marked changed or reworded | 139 of 146 | not hand-checked |

- The matching was tuned on 10A only. The matching code and the 8F answers were committed in `5cf6214`, before the two 8F editions were compared for the first time.
- Before that commit, 8F had only been used to fix bugs in how pages are read.
- After it came the checklist, code table and self-check features, and fixes for three misreadings: "Policy 1-H" was read as the number 1, "§ 90731" was read as a billing code, and "shall" was reported as "must". Every rule pairing and both scores stayed the same.
- Claude Code read and judged all 146 pairs. They have not had a second, independent check.

In the August 2026 edition of 8F it found four mistakes, and each one was checked against the page. For example, page 36 prints code 91754 where 97154 belongs. It found none in the October 2026 edition of 10A.

## Limits

- It reads North Carolina Medicaid's layout, and only these two policies have been tested. Another payor's PDF would need changes to `parse.py`.
- *Reworded* still needs a person. The numbers, codes and words like "must" are the same, but the meaning may not be.
- *No match* means nothing in the newer edition was close enough. The rule may have been rewritten, so the report names the nearest one.
- About one pair in twenty is wrong on 8F, mostly short fragments matched to a longer sentence.
- The two checklists are samples written for the demo. They aren't any company's.

## Tests

```bash
pip install pytest
python -m pytest
python build_site.py --check
```

The tests on the real PDFs are skipped until `fetch.py` has run. `build_site.py` writes the data behind `index.html`, and `--check` fails if it is out of date.

Built by Aashwat Singh with Claude Code. Not affiliated with NC Medicaid or any payor or vendor. Not billing or legal advice. Fonts are Atkinson Hyperlegible Next and Mono, under the SIL Open Font License (`assets/fonts/`).
