# Shortlist Range

[Study website](https://harsh23kashyap.github.io/shortlist-range/)

A small catalog decision workbench alongside [AI-Mediation in Retail Markets: Revenue Effects and Assortment Optimization](https://arxiv.org/abs/2610.12917v1), by Omar El Housni and Marouane Ibn Brahim.

## What the study found

The range-based policy and the simpler mean-grid policy select **identical catalogs in all 96 configurations**. Against nominal PL planning, the range policy improves one of 32 authored markets and ties the remaining 31. Its mean paired reduction in held-out worst regret is 0.02051 percentage points, with a bootstrap interval of [0, 0.06154] percentage points. This does not justify promoting the more complicated rule over the mean-grid control.

The deterministic and direct-MNL controls perform worse on this finite cohort, but gains over weaker baselines do not erase the stronger-control tie. The results and all unhelpful cases are retained.

## What was actually run

The complete 43-page paper was read, including its proofs and appendices; the primary PL probability formula was also checked in the rendered PDF. The authors' empirical ranking data and implementation were not located in the bounded source review. This project independently implements the published mathematical model and **does not reproduce the paper's empirical shopping-assistant study**.

The prospective protocol, inputs, model, collector and independent checker were frozen at private protocol commit `79d27cb` before collecting outcomes. The cohort contains 32 authored seven-product markets, two customer segments, three shortlist capacities, three selection concentrations and four disjoint evaluation concentrations. Every one of the 120 feasible catalogs is enumerated at every concentration.

The collector uses subset-state recursion for Plackett–Luce shortlists. An independent checker explicitly enumerates ordered prefixes and reconstructs all **80,640 catalog-revenue values per collection**. Maximum local difference is 1.43 × 10⁻¹⁴. Another **144 rational known-answer cases** check the arithmetic. A full fresh collection reproduces **35 scientific JSON files byte for byte**. The browser model is separately checked against all 80,640 saved values and exposure probability sums.

These are authored mathematical markets, not observed customers or queried assistant rankings. Concentration ranges are assumed, not calibrated uncertainty bounds. Bootstrap intervals resample authored markets only. Training-grid minimax optimality follows from its objective; it is not empirical evidence of improvement. No general approximation theorem, welfare benefit or real revenue gain is claimed.

## The application

Load a saved policy, choose a market and shortlist capacity, and vary ranking concentration while keeping the catalog fixed. You can also toggle up to five products and calculate expected revenue and two-segment exposure locally. A curve shows the fixed catalog across all seven concentrations alongside separate, nondeployable oracle optima. Review notes and exported JSON receipts retain input and protocol identifiers.

The saved study is immutable. Manual catalog edits are browser calculations and do not become new study evidence. No model service is called, and no outreach is sent by this project.

## Run and verify

Python 3.14 and the standard library are sufficient for the study. Node is used for the browser model check.

```bash
python3 verify_release.py
node test_browser_model.mjs
python3 -m http.server 8000 --directory website
```

To collect another execution without overwriting saved evidence:

```bash
python3 collect.py your-new-label
python3 check_results.py your-new-label
```

`FREEZE.json` protects the original protocol and implementation. `SCIENCE_SEAL.json` protects the released results; `WEBSITE_RELEASE.json` binds the site assets. `project_website.py` regenerates the browser projection from saved records. `verify_release.py` independently recomputes the catalog values without rewriting those records.

See `PROTOCOL.md`, `FINDINGS.md`, `PAPER_READ_LEDGER.md` and `ARTIFACT_REVIEW.json` for scope, controls, reading coverage and artifact limitations. The paper PDF, source-page captures, private contact notes and browser QA are excluded from the public snapshot.
