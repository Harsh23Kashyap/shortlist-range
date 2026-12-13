import hashlib
import json
import math
from pathlib import Path

from check_results import ordered_revenue, rational_fixtures
from project_website import build

ROOT=Path(__file__).resolve().parent


def main():
    for manifest in ['FREEZE.json','SCIENCE_SEAL.json','WEBSITE_RELEASE.json']:
        path=ROOT/manifest
        if not path.exists():
            assert manifest!='FREEZE.json'
            continue
        for name,digest in json.loads(path.read_text()).items():
            assert hashlib.sha256((ROOT/name).read_bytes()).hexdigest()==digest,name
    assert json.loads((ROOT/'website/study.json').read_text())==build()
    first=ROOT/'results/first';fresh=ROOT/'results/fresh'
    names=sorted(f.name for f in first.iterdir() if f.is_file())
    assert len(names)==35 and names==sorted(f.name for f in fresh.iterdir() if f.is_file())
    for name in names:assert (first/name).read_bytes()==(fresh/name).read_bytes(),name
    cohort=json.loads((ROOT/'cohort.json').read_text());count=0;max_error=0
    for market in cohort['markets']:
        saved=json.loads((first/(market['id']+'.json')).read_text())
        for row in saved['configurations']:
            for a,alpha in enumerate(row['alphas']):
                for i,offered in enumerate(saved['catalogs']):
                    expected=ordered_revenue(market,offered,row['K'],alpha)
                    error=abs(expected-row['catalog_revenues'][a][i])
                    assert error<1e-10
                    max_error=max(max_error,error);count+=1
    assert count==80640
    fixtures=rational_fixtures();assert fixtures==144
    print(json.dumps({'independently_recomputed_catalog_values':count,'max_absolute_error':max_error,'rational_fixtures':fixtures,'first_fresh_scientific_files_equal':35,'browser_projection_exact':True}))


if __name__=='__main__':main()
