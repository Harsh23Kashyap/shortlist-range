import hashlib
import itertools
import json
import math
import random
import sys
from fractions import Fraction
from pathlib import Path

ROOT=Path(__file__).resolve().parent
METHODS=['deterministic','nominal','mean_grid','range','all_display','direct']


def ordered_revenue(market, offered, capacity, alpha):
    total=[]
    for t,arrival in enumerate(market['segment_weights']):
        w=[2**(alpha*s/2) for s in market['ranking_scores'][t]]
        v=market['customer_weights'][t]
        pieces=[]
        mass=[]
        for prefix in itertools.permutations(offered,min(capacity,len(offered))):
            probability=1.0
            remaining=set(offered)
            for i in prefix:
                probability*=w[i]/math.fsum(w[j] for j in sorted(remaining))
                remaining.remove(i)
            reward=math.fsum(market['revenues'][i]*v[i] for i in prefix)/(1+math.fsum(v[i] for i in prefix))
            pieces.append(probability*reward)
            mass.append(probability)
        assert abs(math.fsum(mass)-1)<1e-11
        total.append(arrival*math.fsum(pieces))
    return math.fsum(total)


def rational_fixtures():
    from model import pl_revenue
    market={'revenues':[5,10,20,40],'customer_weights':[[.125,.5,1,2],[4,2,.25,1]],'ranking_scores':[[0,1,2,3],[3,2,0,1]],'segment_weights':[.5,.5]}
    checks=0
    for size in range(5):
        for offered in itertools.combinations(range(4),size):
            for k in [1,2,3]:
                for alpha in [0,2,4]:
                    exact=Fraction(0)
                    for t in range(2):
                        w=[Fraction(2**(alpha*s//2)) for s in market['ranking_scores'][t]]
                        v=[Fraction(x) for x in market['customer_weights'][t]]
                        for prefix in itertools.permutations(offered,min(k,len(offered))):
                            prob=Fraction(1);remaining=set(offered)
                            for i in prefix:prob*=w[i]/sum(w[j] for j in remaining);remaining.remove(i)
                            value=sum(Fraction(market['revenues'][i])*v[i] for i in prefix)/(1+sum(v[i] for i in prefix))
                            exact+=prob*value/2
                    assert abs(pl_revenue(market,offered,k,alpha)-float(exact))<1e-11
                    checks+=1
    return checks


def main():
    out=ROOT/'results'/sys.argv[1]
    for name,digest in json.loads((ROOT/'FREEZE.json').read_text()).items():assert hashlib.sha256((ROOT/name).read_bytes()).hexdigest()==digest,name
    cohort=json.loads((ROOT/'cohort.json').read_text())
    assert json.loads((out/'COMPLETE.json').read_text())['concentration_catalog_values']==80640
    fixtures=rational_fixtures()
    all_rows=[];market_scores=[];count=0;max_error=0
    for market in cohort['markets']:
        saved=json.loads((out/(market['id']+'.json')).read_text())
        assert [r['K'] for r in saved['configurations']]==cohort['K']
        options=[list(s) for size in range(6) for s in itertools.combinations(range(7),size)]
        assert saved['catalogs']==options
        scores={method:[] for method in METHODS}
        for config in saved['configurations']:
            k=config['K'];assert k in cohort['K']
            assert config['alphas']==cohort['selection_alpha']+cohort['evaluation_alpha']
            assert len(config['catalog_revenues'])==7 and all(len(row)==120 for row in config['catalog_revenues'])
            assert set(config['policies'])==set(METHODS)
            independent=[]
            for alpha,raw in zip(config['alphas'],config['catalog_revenues']):
                values=[ordered_revenue(market,s,k,alpha) for s in options]
                for expected,actual in zip(values,raw):
                    err=abs(expected-actual);max_error=max(max_error,err);assert err<1e-10;count+=1
                independent.append(values)
            oracle=[max(row) for row in independent]
            assert all(abs(a-b)<1e-10 for a,b in zip(oracle,config['oracle']))
            direct=[];det=[]
            for offered in options:
                d=0;f=0
                for t in range(2):
                    v=market['customer_weights'][t];r=market['revenues']
                    d+=.5*math.fsum(r[i]*v[i] for i in offered)/(1+math.fsum(v[i] for i in offered))
                    ranking=sorted(range(7),key=lambda i:-market['ranking_scores'][t][i])
                    shown=[i for i in ranking if i in offered][:k]
                    f+=.5*math.fsum(r[i]*v[i] for i in shown)/(1+math.fsum(v[i] for i in shown))
                direct.append(d);det.append(f)
            assert all(abs(a-b)<1e-10 for a,b in zip(direct,config['direct']))
            assert all(abs(a-b)<1e-10 for a,b in zip(det,config['deterministic']))
            objectives={'deterministic':det,'direct':direct,'nominal':independent[1],'mean_grid':[math.fsum(row[i] for row in independent[:3])/3 for i in range(120)],'range':[-max(1-independent[a][i]/oracle[a] for a in range(3)) for i in range(120)]}
            objectives['all_display']=[direct[i] if len(s)<=k else -1 for i,s in enumerate(options)]
            evaluation={}
            for method,index in config['policies'].items():
                assert method in METHODS and 0<=index<120
                assert max(objectives[method])-objectives[method][index]<1e-10
                regrets=[1-independent[a][index]/oracle[a] for a in range(3,7)]
                assert all(-1e-10<=x<=1+1e-10 for x in regrets)
                evaluation[method]={'catalog':options[index],'revenues':[independent[a][index] for a in range(3,7)],'regrets':regrets,'worst_regret':max(regrets)}
                scores[method].append(max(regrets))
            safe=config['policies']['all_display'];assert len(options[safe])<=k
            assert max(row[safe] for row in independent)-min(row[safe] for row in independent)<1e-10
            all_rows.append({'market':market['id'],'K':k,'evaluation':evaluation})
        market_scores.append({method:math.fsum(values)/3 for method,values in scores.items()})
        print(market['id'],'independently checked',flush=True)
    rng=random.Random(90501)
    contrasts={name:[m[name]-m['range'] for m in market_scores] for name in ['nominal','mean_grid','deterministic','all_display','direct']}
    bootstrap={name:[] for name in contrasts}
    for _ in range(2000):
        indices=[rng.randrange(32) for _ in range(32)]
        for name,values in contrasts.items():bootstrap[name].append(math.fsum(values[i] for i in indices)/32)
    def quantile(values,p):
        s=sorted(values);position=(len(s)-1)*p;lo=int(position);return s[lo]+(s[min(lo+1,len(s)-1)]-s[lo])*(position-lo)
    summary={'complete':True,'independent_catalog_values':count,'max_absolute_revenue_difference':max_error,'rational_known_answer_checks':fixtures,'market_count':32,'configuration_count':96,'primary_comparator':'nominal','mean_worst_regret':{method:math.fsum(m[method] for m in market_scores)/32 for method in METHODS},'paired_reductions':{name:{'mean':math.fsum(values)/32,'bootstrap_95':[quantile(bootstrap[name],.025),quantile(bootstrap[name],.975)],'market_wins':sum(v>1e-10 for v in values),'market_losses':sum(v< -1e-10 for v in values),'market_ties':sum(abs(v)<=1e-10 for v in values)} for name,values in contrasts.items()},'limits':'Authored finite markets; fixed grids and one ranking-score family, no real customers or assistant ranking queries; intervals cover authored market resampling only. Training-grid optimality is an objective guarantee, not an empirical improvement.'}
    (out/'CHECKED.json').write_text(json.dumps(summary,indent=2)+'\n')
    (out/'evaluation.json').write_text(json.dumps(all_rows,separators=(',',':'))+'\n')
    print(json.dumps(summary,indent=2))


if __name__=='__main__':main()
