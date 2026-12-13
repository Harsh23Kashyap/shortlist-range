# Full paper reading

AI-Mediation in Retail Markets: Revenue Effects and Assortment Optimization, Omar El Housni and Marouane Ibn Brahim, arXiv2610.12917v1,43pages. All2239physicalLF lines read through EOF in ranges1–360,361–740,741–1110,1111–1490,1491–1880,1881–2239. Mainsections1–6, allreferences, prompt/requestsettingsAppendixA, additionalfiguresB, completecomplexity/threshold/knapsackproofsC. Extractedfigurecaptions/axesread; renderedfigures/mathinspectionpending. PDFextractionfontmismatchwarningretained; sourcehashinSOURCE_ACQUISITION.json.

## Known contributions, not our discoveries

AI exposes a topKshortlist from retailercatalog, separate AI PLweights and customerMNLweights. Authors fit27modelsfrom32400queries including5400heldout; customerpreferences are synthetic. Exhaustiveexactassortments optimize PL/direct/deterministic policies; deterministicplug-in loss atmost.53%configurationmean, maximum9.02% in paper. Theoretical FPTAS covers deterministicmediationonly, not PLgroundtruth. Single-segment optimum can fit<=K; multi-segment mixedpreferences make problemhard. Revenue/visibility not equivalent to humanwelfare. User-sidepreferences not measured from sales.

## Unselected extension ideas

Finite, prospectively authored robustnessstudy could test whether fixed-ranking catalog choices retain their value when PLutilityconcentration changes while their ordering staysfixed. Temperature/scale changes preserve ranking yet affect stochasticshortlistprobabilities; evaluate catalogdecisionregret and an uncertainty-aware decision against simpleall-display/no-filter controls. This is modelassumptionstress testing, not naturalshoppingbehavior or paperrefutation; paperalreadyreports nonzero tails. Need locate releasedartifact and strongcontrols before freeze. No results or protocol chosen yet.

Rendered primaryPDFpage13 visually inspected: unordered shortlist probability equals sum of orderedPLprefixes; exact suffix-remaining denominator and distinction AIw versus customerv confirmed. Other renderedfiguresnotclaimed.

Count correction: Python splitlines also counts43page-formfeed separators, producing2282logical lines; wc -l reports2239physicalLF lines. The displayed final reading range1881–2300 reachedEOF. Coverage is unchanged; exactphysicalcountcorrectedbeforepublication.
