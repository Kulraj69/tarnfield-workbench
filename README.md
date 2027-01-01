# Tarnfield Workbench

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

Open http://127.0.0.1:8080. Select **Check local files**. The initial nine submissions should produce four complete files and five requests for evidence. A source hold indicates a read error or different extracted content. If an attachment cannot be parsed, inspect it manually and supply a verified revision. Use synthetic files only.

1. Open TC-1048. Inspect the two lines and source documents. Review the request and record it in the simulated outbox.
2. Choose Broker reply, load a sample correction, inspect the edit and save a new revision. This button simulates a broker confirming the application amounts. A real assistant must obtain evidence first.
3. Verify and prepare the file. Give a reason, check the attestation and hand it to an underwriter. Record a reasoned human decision. Export the history in Audit.
4. Open TC-1055. The two amounts would route to different people. TC-1072 exercises a referral below $10M. TC-1068 requires the chief.
5. In Pilot lab compare the two validators against 11 authored examples. Change adoption and minutes to see capacity estimates. The lab is independent of inbox edits.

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

