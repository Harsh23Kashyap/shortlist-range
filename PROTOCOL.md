# Shortlist Range — prospective concentration-sensitivity study

## Question and scope

The paper finds a strong deterministic ranking plug-in on its fitted retail instances. Its theoretical guarantee covers deterministic mediation, not arbitrary PL randomness. Our new question is whether an assortment selected with an explicit range of ranking concentrations is more robust on other, predeclared concentrations while the ordering itself never changes.

This is a finite authored model stress test using the paper's PL shortlist and customer MNL equations. No author code/data artifact was located in the bounded source review. No empirical paper estimates, real shopping-agent outputs, customer behavior, dollar revenue gains, full paper benchmark reproduction or new general approximation theorem will be claimed.

## Inputs fixed before outcomes

32 independent authored markets from Python random.Random(90500), seven products, two equally weighted customer segments. Each market's product revenues are independently drawn from {5,10,20,40,80}; segment-specific customer MNL weights from {1/8,1/4,1/2,1,2,4}; ranking scores are two independent permutations of integers0..6. Exact inputs in cohort.json. Outside-option customer weight is1. Machine-facing budget B=5; shortlist K in {1,2,3}. All120catalogs of size0..5 are enumerated, same candidate family for all methods.

AI weights are w_it(alpha)=2**(alpha*score_it/2). Positive concentration alpha preserves both segment rankings. Customer weights/revenues remain fixed across alpha. The selection grid is {.5,1,2}. Held-out evaluation grid {.25,.75,1.5,3} is disjoint, fixed before scoring and never used to choose a catalog. These grid points are authored assumptions, not a fitted uncertainty interval or real observed distribution shift.

## Methods and strong controls

1. Deterministic plug-in: exact optimal catalog under each segment's descending score ordering.
2. Nominal PL: exact optimal catalog under alpha=1.
3. Mean selection-grid PL: exact optimal mean revenue over the three selection concentrations.
4. Candidate range policy: minimize maximum relative regret over the three selection concentrations, where each selection concentration's oracle is exact enumeration over the same120catalogs.
5. All-display control: optimize direct customer MNL subject to size<=K; its revenue is independent of ranking concentration.
6. Direct-MNL: exact optimum ignoring shortlist mediation, subject to B.
7. Evaluation oracle: separately optimal for each evaluation concentration, labelled nondeployable reference only.

All choices made solely on selection inputs. Enumerate catalogs in cardinality then lexicographic order; retain first when objective differences<=1e-12. Save all raw catalog revenues at all seven concentrations, deterministic/direct revenues and every policy selection. Candidate's selection-grid worst-regret advantage is guaranteed by its optimization objective within numerical tolerance and is not independent evidence of improvement. Primary is held-out, not that guaranteed training advantage.

## Endpoint, uncertainty and acceptance

Per market and K, compute each policy's maximum relative regret over the four held-out concentrations, against the per-concentration oracle. Per market, average those three K endpoints. Primary is mean paired reduction in worst regret, candidate versus nominal PL; positive means candidate improves. Strong comparison candidate versus mean-grid PL is co-reported. Show deterministic and all-display outcomes, wins/losses/ties and all market outcomes, even if negative. Bootstrap32whole markets with replacement2000times seed90501 for paired95%percentile intervals. These intervals describe authored market sampling only, not real customers. No post-outcome cohort/parameter/grid tuning.

Native computation uses subset-state PL probability recursion then MNL shortlist revenue. Independent checker explicitly enumerates ordered PL prefixes, recomputes every saved catalog revenue and optimal objective, checks probability mass, confirms all-display invariance and scores all policies independently. Separate rational Fraction known-answer cases check the model arithmetic, including uniform and concentrated integer-weight cases. Reject nonfinite results, probability-mass mismatch, missing cases or checker mismatch; retain failures, withhold primary, no silent exclusion.

A fresh complete execution reruns every catalog computation and policy choice using frozen inputs and code. All scientific JSON outputs must match byte for byte; wall time is logged separately. No inferenceAPI, model queries or human participant studies. Native full study outcomes remain unread until collection is terminal.

## Application

Build a catalog review workbench: switch a saved market, see catalog versus segment shortlist exposure, change concentration across the saved grid, compare source-bound expected revenue/regret, inspect weak cases, annotate and export a decision receipt. A small exact authored-input calculator may be added with explicit bounds and labels, but must not be mistaken for natural-data validation. Research claim first, short opening, details disclosed on demand; keyboard/reduced-motion and source/uncertainty retained.
