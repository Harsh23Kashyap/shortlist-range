import hashlib
import json
from pathlib import Path

ROOT=Path(__file__).resolve().parent


def build():
    cohort=json.loads((ROOT/'cohort.json').read_text())
    cases=[]
    for market in cohort['markets']:
        raw=json.loads((ROOT/'results/first'/(market['id']+'.json')).read_text())
        for row in raw['configurations']:
            cases.append({'market':market['id'],'K':row['K'],'alphas':row['alphas'],'oracle':row['oracle'],'policies':{name:raw['catalogs'][index] for name,index in row['policies'].items()},'saved_revenues':{name:[a[index] for a in row['catalog_revenues']] for name,index in row['policies'].items()}})
    return {'cohort':cohort,'cases':cases,'summary':json.loads((ROOT/'results/first/CHECKED.json').read_text()),'reproduction':json.loads((ROOT/'REPRODUCTION.json').read_text()),'cohort_sha256':hashlib.sha256((ROOT/'cohort.json').read_bytes()).hexdigest(),'protocol_commit':'79d27cb','paper':'https://arxiv.org/abs/2610.12917v1'}


if __name__=='__main__':
    (ROOT/'website/study.json').write_text(json.dumps(build(),separators=(',',':'))+'\n')
