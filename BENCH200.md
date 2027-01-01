# Expanded synthetic reliability study

[Public results explorer](https://kulraj69.github.io/tarnfield-workbench/benchmark200.html) · [Live GitHub workflow](https://github.com/Kulraj69/tarnfield-workbench/actions/runs/53141122848)

The 200-case suite is distinct from the earlier 35-case experiment. It has 20 authored families with ten variants per family and includes source field differences, missing and stale evidence, duplicate IDs, currency ambiguity, entity discrepancies, territorial and specialty referrals, inclusive signing limits, and GL-only cases. Each gold label is assigned by the scenario family before inference. These are synthetic, structured document extracts and generated broker notes; no actual client files or private information are included.

The same two Lyzr Studio agents receive the source evidence, with stricter per-request instructions in scripts/bench200.mjs. The evidence reader receives ten inputs at a time, and its valid flags are passed to the reviewer along with the source. Expected labels are not sent. This runner attempts up to 40 API calls. A failed batch remains in the denominator and is marked unavailable rather than retried or replaced by saved responses.

The deterministic guard checks the supplied source documents independently of the LLM response. Conflicts and incomplete sources force HOLD. Invalid or non-verbatim evidence, a missing model response, or model abstention also holds. A verified file's reviewer recommendation cannot lower the signing floor established from the structured sources; the recommendation still requires human review. The earlier 35-case replay and the nine interactive files remain available.

The local tests exercise all 200 fixture decisions, including an adversarial simulated CLEAR/UW response on every row. This is a contract test on these designed examples, not a claim of production accuracy. The rules assume trusted, supported source fields; they do not establish extraction quality for arbitrary real documents or guarantee detection of concealed hazards. The existing desk is a synthetic, browser-local simulation; the expanded evaluator is separate and its public page replays the actual captured responses without API credentials.

The workflow is owner-only on main. The public results artifact contains synthetic inputs and captured model outputs (never the key). Report raw model failures, protected errors and extra holds separately. Do not interpret different scores on this dataset as a controlled comparison with the previous 35 scenarios.
