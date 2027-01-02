# Tarnfield Workbench

[Open the submission inbox](https://tarnfield-workbench.kulraj-1343.chatgpt.site/) · [Inspect a conflicting amount](https://kulraj69.github.io/tarnfield-workbench/#evidence/TC-1055) · [Explore the evaluation](https://kulraj69.github.io/tarnfield-workbench/reliability.html)

Use Ctrl or Command + K to jump to a file or workspace. Filter the inbox, star files, or switch between list and grid. The check button counts only visible submissions still in intake. Use **New submission → Use sample packet** to try an editable example. Evidence Studio brings flagged references to the top. Browser Back restores the previous view. Edits, stars and ledger entries stay in this browser on this origin. Use synthetic data only.

## 1,000 cases · incomplete live evaluation

[Public comparison](https://kulraj69.github.io/tarnfield-workbench/thousand.html) · [Live run](https://github.com/Kulraj69/tarnfield-workbench/actions/runs/53205103104) · [Recorded responses and errors](dist/thousand-result.json) · [400 new PDFs, east](dist/east.zip) · [west](dist/west.zip)

**723 valid pairs. 277 unavailable after Studio HTTP 402.** All five jobs failed the completeness check. The table excludes missing answers, including mandatory holds that would otherwise get credit by default. The missing rows cluster late in the batches, so results may be biased. The two agents received structured assistance under the same conditions described below, with revised specialist wording. Reviewer and final outcome counts coincided.

| Completed subset | Exact | Extra hold | Missed hold | Too low | Too high |
|---|---:|---:|---:|---:|---:|
| Previous, matching 428 | 413 | 13 | 0 | 0 | 2 |
| Revised 428 | 408 | 17 | 0 | 0 | 3 |
| New 295 | 254 | 40 | 0 | 0 | 1 |
| Combined 723 | 662 | 57 | 0 | 0 | 4 |

Eight previous excess holds were corrected, five remained, three were unavailable and twelve new ones appeared. All six previous OCR-related excess holds cleared. The overall regression argues against replacing the existing routing prompt on this evidence.

### OCR evidence and scope

- Margin stamp removal, numeric zero and punctuation handling fixed the 15 old page errors. All 200 familiar pages matched the 11 normalized fields including intentional blanks.
- Six simulated layouts include ledger spreads, binder copies, endorsements, email printouts, carbon copies and renewal cards. They share a controlled schema and scenario families. They are newly seeded synthetic instances, not real broker records or wholly unseen layout families. [Preflight](preflight.json) identified a heading misread across an earlier diagnostic set. Its generator and seeds are archived. Only fresh instances went to Studio.
- The first extraction matched all fields on 297/400 pages. Four pages with differences escaped parser flags. An offline cleanup of heading variants, punctuation and numeric spacing reached 386/400. It still missed 14 fields. No cleanup routes are claimed. Tesseract ran locally and the live workflow verified frozen hashes. Reference labels are joined after OCR for scoring.
- Inspect [first extraction](scripts/ocr_v2.py), [cleanup](scripts/ocr_v3.py), [generator](scripts/layouts.py) and [agent inputs](scripts/thousand.mjs). Example offline reproduction from the repository root is `python scripts/ocr_v3.py dist/east.zip east-key.json /tmp/east-clean.json`. Use Pillow, PyMuPDF and Tesseract English. OCR text in the demo includes normalization.
- Run `node scripts/report1000.mjs`, `node --test tests/*.mjs` and `node scripts/resume.mjs` offline. Once credits are available, the last command with `--live` and LYZR_API_KEY only retries missing pairs against original inputs. It emits separate records and stops at HTTP 402. Preserve the original capture for audit. The full workflow spends credits on all cases.

## OCR challenge · 600 cases

[Explore each route](https://kulraj69.github.io/tarnfield-workbench/ocr.html) · [Download the 200 scans](dist/scans.zip) · [Raw OCR and normalized fields](dist/scans.json) · [First live run](https://github.com/Kulraj69/tarnfield-workbench/actions/runs/53176166751) · [Retest](https://github.com/Kulraj69/tarnfield-workbench/actions/runs/53176473643)

Each set contains equal numbers of mandatory holds and complete submissions. **Reviewer** means the first valid Studio reviewer answer before the final gate. It already has considerable assistance from structured checks. **Final** retains evidence validation, reader vetoes and minimum authority. Compare like sets. Only the first 200 scan results were unseen.

| Set | Decision | Exact | Extra holds | Missed holds | Too low | Too high |
|---|---|---:|---:|---:|---:|---:|
| Prior 400 | Reviewer | 347 | 21 | 19 | 10 | 3 |
| Prior 400 | Final | 376 | 21 | 0 | 0 | 3 |
| First 400 | Reviewer | 382 | 13 | 0 | 5 | 0 |
| First 400 | Final | 377 | 23 | 0 | 0 | 0 |
| Unseen scans | Reviewer | 175 | 11 | 0 | 13 | 1 |
| Unseen scans | Final | 187 | 12 | 0 | 0 | 1 |
| Revised 400 | Reviewer | 390 | 8 | 0 | 0 | 2 |
| Revised 400 | Final | 390 | 8 | 0 | 0 | 2 |
| Scan retest | Reviewer | 192 | 8 | 0 | 0 | 0 |
| Scan retest | Final | 192 | 8 | 0 | 0 | 0 |

All 29 previous missed holds and under-referrals reached the exact route on retest. No new errors of either kind appeared on the familiar set. The 13 under-referrals on the first unseen scans are a reason to retain final safeguards and human sign-off. Retest performance is descriptive on known files, with multiple simultaneous changes and one measured run per version.

**Recovery record.** The second 600-case workflow failed its completeness check. D141–D145 returned invalid reader output after three tries. A [batch retry](https://github.com/Kulraj69/tarnfield-workbench/actions/runs/53176791377) also failed. [Individual calls](https://github.com/Kulraj69/tarnfield-workbench/actions/runs/53176892073) with the same prompts supplied the five missing pairs. Before recovery 395 familiar pairs returned, with 385 exact reviewer routes. The retest JSON preserves both failed attempts and the recovery run ID. No valid answer was replaced.

### What changed

The previous reviewer sometimes ignored a non-clear flag when a dollar value was available. The first revision withholds valuation on defective files and separates evidence defects from referral reasons. The retest adds explicit comparisons above $10M and $50M and an exception indicator. The reader gets a proposed fragment and checklist. The reviewer gets the reader flag and computed checks. Neither agent receives the reference route or OCR difference labels. No model weights were trained. The live requests use repository prompts with the existing two Studio agents. The demo is a replay.

### Where OCR failed

The [initial parser and prompts](https://github.com/Kulraj69/tarnfield-workbench/tree/eb3251d7fd8616d963971e13e8a08e8f18bc592f) were committed before drawing the seed. 200 synthetic, single-page, image-only PDFs vary 20 case families and five layouts on a fixed form. They simulate scans with stamps, skew, fax noise, shuffled lines and indentation. No real client files, handwriting or general layout recognition were tested.

Tesseract 5.5.0 read rendered page images locally. The workflow verified the archive and frozen OCR hashes before Studio calls. Reference values were joined after parsing. Normalized values matched on 185/200 pages and 2,185/2,200 fields. Of 15 affected pages, 12 were stamped, two shuffled and one faxed. All 15 triggered the parser's uncertainty check. Including intentional blanks, 52 pages triggered it. Six complete submissions were consequently blocked. Uncertain input clears the loss-detail field to force a stop, so consult the OCR flags for the actual cause. Other template constants come from the known form. Recheck against the PDF before using any decision.

### Reproduce

Run `node --test tests/*.mjs` and `sha256sum -c scans.sha256`. For independent extraction in a scratch checkout, copy dist/scans.zip to scans.zip and run `python scripts/read_scans.py` with Tesseract English, PyMuPDF and Pillow installed. The parser writes dist/scans.json. OCR versions can change the result. [Generation script](scripts/create_scans.py) uses scan-seed.txt as its numeric argument and DejaVu Sans. The repository owner can dispatch Tarnfield OCR 600 for new Studio calls against frozen inputs. Responses can vary and consume credits.

[First responses](dist/ocr-first.json) · [Retest responses](dist/ocr-result.json) · [Current request builder](scripts/triage.mjs) · [Reference values](scan-key.json)


## Document benchmark · 400 synthetic submissions

[Compare decisions and download individual files](https://kulraj69.github.io/tarnfield-workbench/paired.html) · [Source archive](packets.zip) · [Extracted fields](dist/fresh.json) · [First run](https://github.com/Kulraj69/tarnfield-workbench/actions/runs/53143454108) · [Retest](https://github.com/Kulraj69/tarnfield-workbench/actions/runs/53143824089) · [Five-case recovery](https://github.com/Kulraj69/tarnfield-workbench/actions/runs/53175348862)

Each set has 100 mandatory holds and 100 submissions ready for a human signer. These are final decisions after safeguards.

| Cohort | Valid pairs | Exact / 200 | Extra holds | Missed holds | Too low | Too high |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Original baseline | 200 | 178 | 21 | 0 | 0 | 1 |
| Original first attempt | 190 | 160 | 39 | 0 | 0 | 1 |
| Original retest with recovery | 200 | 196 | 3 | 0 | 0 | 1 |
| New documents, first unseen pass | 200 | 168 | 31 | 0 | 0 | 1 |
| Same documents after changes | 200 | 180 | 18 | 0 | 0 | 2 |

All 21 baseline extra holds reached the correct signer on retest. X192, X193 and X194 became new extra holds. X157 went too high. The original reviewer alone missed 16 mandatory holds and under-referred once on retest. On the document retest it missed three holds and under-referred nine times. The unchanged final checks caught all 29 errors. Keep the review gate and human sign-off.

### Run integrity

Both full workflows reported failures. On the [first pass](dist/paired-trial.json), X061–X070 failed reader validation and defaulted to a hold, which can match a required hold. On [retest](dist/paired-result.json), the reviewer returned HTTP 502 for X131–X135. Before recovery the original set had 195 pairs, 192 exact and seven extra holds. Only that failed batch was rerun through both agents with unchanged logic. The retest JSON keeps the original five records under `failedBatch` and the retry ID under `recoveryRun`. The browser replays saved responses.

### Method and limits

- [Initial prompts, tests and extractor](https://github.com/Kulraj69/tarnfield-workbench/tree/773f0b3814f302190258684b48aaf2aaf3218938) were committed before generation. Only the first document pass was unseen. A random seed generated five variants in each of 40 scenario families. Labels come from planted conditions and stay out of agent inputs.
- Each packet includes a submission PDF, a history PDF, an Excel workbook and an account reference. Fields, page breaks, obsolete tabs, site order, currencies, dates and broker instructions vary. These are generated text documents on known layouts. No OCR or production claims.
- Python reads the files. Archive and extraction hashes matched across local and GitHub runs. All 200 parsed. Matching hashes establish reproducibility only.
- First pass used source text and computed checks in batches of ten. On retest, code determines completeness before Studio. The reader sees selected source fields and a site reconciliation summary on complete cases. The reviewer gets facts, referral indicators and the reader flag. Batch size fell to five. Preprocessing and safeguards share structured logic. Verbatim evidence alone cannot validate the reasoning.

Run `node --test tests/*.mjs` for offline checks. To repeat extraction, install `pypdf==6.2.0 openpyxl==3.1.5` and run `python scripts/extract.py` from the repository root. Use the frozen archive for exact replay. The [generator](scripts/make_packets.py) uses reportlab and openpyxl and overwrites packets.zip, with timestamps that change archive bytes. Run it in a separate directory. The owner can dispatch Tarnfield paired 400 on main for a fresh paid-credit Studio evaluation.

## Paired rerun · 200 fixed synthetic submissions

[Compare both decisions on every file](https://kulraj69.github.io/tarnfield-workbench/normalized.html) · [Studio run](https://github.com/Kulraj69/tarnfield-workbench/actions/runs/53142533777) · [Responses](dist/normalized-result.json) · [Runner](scripts/normalized.mjs)

| Outcome | Original final | New assisted reviewer | New final |
| --- | ---: | ---: | ---: |
| Exact route | 117 | 194 | 178 |
| Extra hold | 70 | 4 | 21 |
| Missed hold | 0 | 0 | 0 |
| Under-referral | 0 | 0 | 0 |
| Over-referral | 13 | 2 | 1 |

200 valid response pairs after retries on batches starting X041 and X061. Reader flags matched 162/200 and quotes matched 186/200. Of 70 previous extra holds, 51 now reach the correct signer and 19 remain. Two additional files were held (X018 and X075). Of the 21 extra holds, four came directly from reviewer holds, 15 more had non-clear reader flags and the last two failed quote checks. X077 still gets chief instead of senior at exactly $50M. X078 now correctly gets chief above $50M. These results support human review only.

The reader gets only original text with the baseline prompt. Code reconciles site values and computes threshold comparisons before the reviewer sees the compact facts and reader flag. The same final gate checks source quotations, required evidence and minimum authority. These checks share source logic with preprocessing. No expected labels are passed to Studio. The workflow uses 20 batches of ten, retries malformed outputs at most twice and fails on incomplete coverage.

Two interim results remain available. [Computed notes sent to both agents](dist/summary-trial.json) produced only 30 verbatim quotes and 86 extra holds. [A shorter reader instruction](dist/first-attempt.json) returned only 150 valid pairs. No responses from those trials were spliced into the final run.

Run `node --test tests/*.mjs` to check the saved comparison offline. The owner can launch **Tarnfield normalized 200** with the existing Studio secret. The browser replays saved data. This is one rerun on known templates used during development. It cannot establish performance on unseen broker documents, and matching a route does not establish that the rationale was correct.

## Original 200-case experiment

[Interactive report](https://kulraj69.github.io/tarnfield-workbench/benchmark200.html) · [Actual live workflow](https://github.com/Kulraj69/tarnfield-workbench/actions/runs/53141122848) · [Method and limitations](BENCH200.md)

All 200 synthetic cases returned valid output from both Studio agents. Raw routing matched 116/200 (58%); protected routing matched 117/200 (58.5%). Raw responses produced one under-referral and zero missed mandatory holds; the independent structured-document guard caught the under-referral, leaving zero of those errors on these specific fixtures. The protected system still made 70 extra holds and 13 over-referrals. This is insufficient for autonomous routing. Case X078 wrongly recommended senior instead of chief for $50,299,998. Case X001 used a wrong TIV in its rationale despite a correct route. The independent guard is evaluated on trusted structured synthetic sources, and arbitrary document extraction is outside this study. All 33 offline software tests passed. Earlier 35-case results are preserved separately.

A broker submits two documents that agree on $9.41M. Two locations disagree by $550,000 apiece. The first screen asks the assistant to resolve the discrepancy while both documents and the broker thread are in front of them.

This is a synthetic, single-browser product prototype for commercial property and general liability (GL) intake. No real submissions, credentials, third-party agent endpoints or outbound messages are needed.

[Open the public demo](https://kulraj69.github.io/tarnfield-workbench/) · [Compare Studio runs](https://kulraj69.github.io/tarnfield-workbench//#studio) · [Prompts and replication](STUDIO.md)

## What failed in Studio

Two Lyzr Studio agents processed 26 synthetic threads and nine packet summaries. The original reviewer matched 25 of 35 expected routes. A second pass matched 27 but increased under-referrals from one to two. M12 missed a territory exception both times. In TC-1072 the original agent recommended a hold while its reason argued for referral. Open Northwind Foods to inspect that disagreement and exercise the extra human check.

The public desk reads documents locally and displays recorded Studio outputs only for unchanged originals. Corrections invalidate the attachment. A disagreement prompts the person preparing the file to explain it, and the policy check runs independently. The public app cannot spend credits or send inputs to a model. A server-side API runner for new calls is included. [Read the results and limitations](STUDIO.md).

## Try it

Use a current Chromium browser with local storage enabled. Run from the project root with Python 3.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:8080. Select **Check 9 files** in a fresh workspace. The initial nine submissions should produce four complete files and five requests for evidence. A source hold indicates a read error or different extracted content. If an attachment cannot be parsed, inspect it manually and supply a verified revision. Use synthetic files only.

1. Open TC-1048. Inspect the two lines and source documents. Review the request and record it in the simulated outbox.
2. Choose Add broker reply, load a sample correction, inspect the edit and save a new revision. This button simulates a broker confirming the application amounts. A real assistant must obtain evidence first.
3. Verify and prepare the file. Give a reason, check the attestation and hand it to an underwriter. Record a reasoned human decision. Export the history in Audit.
4. Open TC-1055. The two amounts would route to different people. TC-1072 exercises a referral below $10M. TC-1068 requires the chief.
5. In Pilot planner compare the two validators against 11 authored examples. Change adoption and minutes to see capacity estimates. The lab is independent of inbox edits.

## Assumptions and boundaries

| Area | Scenario information | Prototype choice |
| --- | --- | --- |
| Process | Shared inbox, assistants, human underwriters, existing policy system | Local file queue, editable broker draft, separate named role simulations, one policy snapshot on handoff per revision |
| Service | Three working days on average, same-day ambition on complete files | Count a human outcome or meaningful next step communicated to a broker. Track time to decision separately. Never count automatic receipts. |
| Claims | Five years issued within 90 days | At least five declared years, inclusive calendar days as of Jan 1 2027, named insured match and no future issue dates. No independent check for gaps between claims periods. |
| Values | Conflicting building values go to broker | Exact whole USD per site and field, matching site IDs, building plus contents plus business interruption. Missing and zero differ. No currency conversion or blanket limits. |
| Authority | Up to $10M underwriter, up to $50M senior, then chief. Every exception needs referral. | An exception needs at least a senior. Require the same authority to decline as to quote. GL alone starts with an underwriter. No exceptions can be waived by an assistant. |
| Appetite | Actual guide unavailable | Sample v1 accepts OH, OR, WA and masonry, steel or concrete. Specialty, uncertain operations, three or more claims and GL limits over $2M trigger referral. Sample rules require client validation. |
| Checklist | Building details and claims are common gaps | Added insured, state, effective date, construction, year, sprinklers, sales and GL limit by coverage. Building attributes are file-wide in this template. |
| Revisions | Creation and reading supported. Updates unknown. | A revision reopens intake and invalidates the earlier authorization. Prior snapshots stay in local history. No real policy-system writes. |
| Queue | Oldest first today | Show source holds, then complete submissions, then follow-ups by age in the inbox run. Pilot with maximum follow-up wait times to prevent starvation. |

## What executes

- dist/agents.mjs implements bounded read-only tool selection. It inspects intake evidence, requests a schedule when relevant, compares extracted text with the stored packet, invokes the checks and orders the resulting work. It has no write tool. The UI rechecks sources before recording a request, handoff or underwriting action.
- dist/files.mjs reads text, simple CSV, text PDFs via the bundled PDF.js worker (see vendor license) and one plain, five-column XLSX sheet. Use the sample files in dist/packets. No OCR, arbitrary document understanding, formula execution or active mailbox integration. The opening view uses extracted fixtures. Revisions use the current extracted text.
- dist/model.mjs fits a local TF-IDF nearest-centroid classifier to 15 synthetic descriptions in five categories. Similarity is not a probability. Low similarity or margin, hazard keywords and unsupported operations warrant review. Negations can be over-flagged and unfamiliar hazards may be missed. This local classifier runs independently of the two hosted Studio agents.
- dist/core.mjs controls evidence checks, deterministic authority and permitted transitions. A matching operation replay is idempotent. Role, owner and revision mismatches block actions. dist/app.mjs implements the desk, browser storage and history export. No shared authentication, trusted clock, secure authorization, durable audit ledger or real underwriting action exists here.
- dist/evaluation.mjs compares a totals-only baseline against the site check on the same Westbay application. Four of nine seeded faults versus nine of nine, with both clean controls accepted. This targeted regression is not an estimate of field performance.

## Reproduce

Use Node 22 or newer. No npm installation required. The test suite runs offline.

```sh
node --test tests/*.mjs
```

Optional synthetic regeneration requires Python with reportlab and openpyxl. Run `python3 scripts/fixtures.py`. Commit all related fixtures together. Browser verification is separate from the Node checks.

## Before any pilot

Agree the guide, referral policy and late-arrival cutoff with underwriting. Validate extraction on unseen layouts with independently adjudicated labels. Use authenticated server roles and versioned source storage with access logging, retention and review. Integrate a read-only mailbox and shadow client adapter first. Halt on any falsely verified insured value, skipped mandatory referral, unauthorized action or missing evidence record. Assess total work across assistants and underwriters as well as response time.


## Evidence Studio and outcome ledger — 2 Jan 2027

The workbench now opens on a filterable submission inbox, citation-first Evidence Studio, original PDF preview with exact text highlight (where available), spreadsheet preview, a local decision/outcome ledger, and a reliability lab. Evidence revisions never silently overwrite prior decision snapshots. Outcomes are manual observations after a human quote/decline. The browser creates a SHA-256 chained export; this is not a trusted server ledger, real client data, a policy system, or tamper-proof persistence.

**Recorded live Lyzr run unchanged:** 723 of 1,000 cases completed both agents; 277 hit HTTP 402. Original capture remains in `dist/thousand-result.json`. 662 exact final routes, 57 extra holds, zero missed holds/under-referrals, and four over-referrals among valid pairs. The public workbench does not make live calls.

**Retrospective offline candidate:** multi-view OCR with deskewing, different scales/segmentation and targeted word-coordinate crop rereads. A strict consensus is required; disagreements stay blank and held. In the two frozen newer scan cohorts, exact matching of all 11 printed fields improved from 297/400 initially, to 386/400 after earlier cleanup, to 400/400 after consensus, with zero remaining flagged or silent discrepancies. The first 200 older scan cases had already reached 200/200. Across all 1,000 existing synthetic cases the independent offline route matched the evaluation key on all 1,000; zero extra holds, missed holds, under-referrals or over-referrals. This is a retrospective engineering result on known synthetic layouts, not an independent generalization study or a new Lyzr score. A separate non-binding rule identifies 18 contradictory reviewer holds suitable for human adjudication, all 18 local handoff suggestions agree with the frozen labels. Their historical routes and hold gate are not overridden.

Reproduce:

```sh
# Python 3 + PyMuPDF, Pillow, numpy and Tesseract (eng).
python scripts/ocr_v4.py east west
node scripts/upgrade-report.mjs
node --test tests/*.mjs
```

Inspect `dist/reliability.html`, `dist/upgrade-result.json`, `dist/{east,west}-consensus.json` and `tests/upgrade.test.mjs`. The extraction code has no access to the printed reference values until after reading; the inputs and layouts were previously observed during development. Fresh holdout documents and refreshed Lyzr credit are needed for a prospective end-to-end trial. Human sign-off is required regardless of model confidence.
