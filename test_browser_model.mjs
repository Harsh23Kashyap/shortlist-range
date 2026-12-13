import fs from 'node:fs';
import assert from 'node:assert/strict';
import {evaluate} from './website/domain.mjs';
const cohort=JSON.parse(fs.readFileSync('cohort.json','utf8'));
let count=0,maxError=0;
for(const market of cohort.markets) {
  const raw=JSON.parse(fs.readFileSync('results/first/'+market.id+'.json','utf8'));
  for(const row of raw.configurations) for(let a=0;a<7;a++) for(let i=0;i<120;i++) {
    const result=evaluate(market,raw.catalogs[i],row.K,row.alphas[a]);
    const error=Math.abs(result.revenue-row.catalog_revenues[a][i]);
    assert(error<1e-10);
    maxError=Math.max(error,maxError);
    for(const segment of result.exposure) {
      assert(segment.every(p=>p>=-1e-12&&p<=1+1e-12));
      assert(Math.abs(segment.reduce((x,y)=>x+y,0)-Math.min(row.K,raw.catalogs[i].length))<1e-11);
    }
    count++;
  }
}
for(const offered of [[0,0],[-1],[7],[0,1,2,3,4,5]])assert.throws(()=>evaluate(cohort.markets[0],offered,2,1));
console.log(JSON.stringify({checked_catalog_values:count,max_absolute_error:maxError,exposure_mass_and_domain_checks:true}));
