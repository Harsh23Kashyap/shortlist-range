import itertools
import math


def catalogs(n, budget):
    return [tuple(s) for size in range(budget+1) for s in itertools.combinations(range(n), size)]


def customer_revenue(market, segment, shown):
    v = market['customer_weights'][segment]
    return math.fsum(market['revenues'][i]*v[i] for i in shown)/(1+math.fsum(v[i] for i in shown))


def shortlist_distribution(offered, weights, capacity):
    if len(offered) <= capacity:
        return {tuple(offered): 1.0}
    state = {(): 1.0}
    for _ in range(capacity):
        updated = {}
        for prefix, probability in state.items():
            remaining = [i for i in offered if i not in prefix]
            total = math.fsum(weights[i] for i in remaining)
            for i in remaining:
                shown = tuple(sorted((*prefix, i)))
                updated[shown] = updated.get(shown, 0.0)+probability*weights[i]/total
        state = updated
    assert abs(math.fsum(state.values())-1) < 1e-11
    return state


def pl_revenue(market, offered, capacity, alpha):
    parts = []
    for segment, arrival in enumerate(market['segment_weights']):
        weights = [2**(alpha*score/2) for score in market['ranking_scores'][segment]]
        distribution = shortlist_distribution(offered, weights, capacity)
        parts.append(arrival*math.fsum(probability*customer_revenue(market,segment,shown) for shown,probability in distribution.items()))
    return math.fsum(parts)


def deterministic_revenue(market, offered, capacity):
    return math.fsum(arrival*customer_revenue(market,t,sorted(offered,key=lambda i:(-market['ranking_scores'][t][i],i))[:capacity]) for t,arrival in enumerate(market['segment_weights']))


def direct_revenue(market, offered):
    return math.fsum(arrival*customer_revenue(market,t,offered) for t,arrival in enumerate(market['segment_weights']))


def choose(values, allowed=None):
    allowed = range(len(values)) if allowed is None else allowed
    best = None
    for i in allowed:
        if best is None or values[i] > values[best]+1e-12:
            best = i
    return best
