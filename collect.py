import hashlib
import json
import math
import sys
import time
from pathlib import Path

from model import catalogs, choose, deterministic_revenue, direct_revenue, pl_revenue

ROOT = Path(__file__).resolve().parent


def main():
    out = ROOT/'results'/sys.argv[1]
    out.mkdir(parents=True, exist_ok=False)
    for name,digest in json.loads((ROOT/'FREEZE.json').read_text()).items():
        assert hashlib.sha256((ROOT/name).read_bytes()).hexdigest()==digest,name
    cohort = json.loads((ROOT/'cohort.json').read_text())
    options = catalogs(cohort['n'],cohort['B'])
    alphas = cohort['selection_alpha']+cohort['evaluation_alpha']
    started = time.monotonic()
    for market in cohort['markets']:
        rows = []
        for capacity in cohort['K']:
            values = [[pl_revenue(market,s,capacity,alpha) for s in options] for alpha in alphas]
            assert all(math.isfinite(v) and v>=0 for row in values for v in row)
            deterministic = [deterministic_revenue(market,s,capacity) for s in options]
            direct = [direct_revenue(market,s) for s in options]
            oracle = [max(row) for row in values]
            worst = [max(1-values[a][i]/oracle[a] for a in range(3)) for i in range(len(options))]
            mean = [math.fsum(values[a][i] for a in range(3))/3 for i in range(len(options))]
            policies = {'deterministic':choose(deterministic),'nominal':choose(values[1]),'mean_grid':choose(mean),'range':choose([-v for v in worst]),'all_display':choose(direct,[i for i,s in enumerate(options) if len(s)<=capacity]),'direct':choose(direct)}
            rows.append({'K':capacity,'alphas':alphas,'catalog_revenues':values,'deterministic':deterministic,'direct':direct,'oracle':oracle,'policies':policies})
        (out/(market['id']+'.json')).write_text(json.dumps({'market':market['id'],'catalogs':options,'configurations':rows},separators=(',',':'))+'\n')
        print(market['id'],'saved',flush=True)
    (out/'COMPLETE.json').write_text(json.dumps({'markets':32,'configurations':96,'concentration_catalog_values':32*3*7*len(options),'catalogs_per_configuration':len(options),'protocol_files_verified':True},indent=2)+'\n')
    print('elapsed_seconds',time.monotonic()-started,flush=True)


if __name__=='__main__':
    main()
