export function shortlist(market, offered, capacity, alpha, segment) {
  const weights=market.ranking_scores[segment].map(score=>2**(alpha*score/2));
  let states=new Map([['',{shown:[],probability:1}]]);
  for(let depth=0;depth<Math.min(capacity,offered.length);depth++) {
    const next=new Map();
    for(const {shown,probability} of states.values()) {
      const remaining=offered.filter(i=>!shown.includes(i));
      const total=remaining.reduce((sum,i)=>sum+weights[i],0);
      for(const i of remaining) {
        const set=[...shown,i].sort((a,b)=>a-b),key=set.join(',');
        const previous=next.get(key)?.probability??0;
        next.set(key,{shown:set,probability:previous+probability*weights[i]/total});
      }
    }
    states=next;
  }
  return [...states.values()];
}

export function evaluate(market, offered, capacity, alpha) {
  if(!Number.isFinite(alpha)||alpha<0||!Number.isInteger(capacity)||capacity<1||capacity>3||offered.length>5||new Set(offered).size!==offered.length||offered.some(i=>!Number.isInteger(i)||i<0||i>=7))throw Error('Unsupported catalog or concentration');
  let revenue=0;
  const exposure=[];
  for(let t=0;t<2;t++) {
    const probabilities=Array(7).fill(0);
    for(const {shown,probability} of shortlist(market,offered,capacity,alpha,t)) {
      const v=market.customer_weights[t];
      const denominator=1+shown.reduce((sum,i)=>sum+v[i],0);
      const reward=shown.reduce((sum,i)=>sum+market.revenues[i]*v[i],0)/denominator;
      revenue+=market.segment_weights[t]*probability*reward;
      shown.forEach(i=>probabilities[i]+=probability);
    }
    exposure.push(probabilities);
  }
  return {revenue,exposure};
}
