#!/usr/bin/env python3
"""Build compact Career Path datasets (data/career/{mlb,nfl,nba}.json) from the Dugout player data.
Each file: {t: team names, n: all player names, a: debut years, b: last years, pool: [{i, f, s}]}
where pool is the set of famous, multi-team players that can be a daily answer and s is their career as stints
[teamIdx, firstYear, lastYear] in order. Usage: build_career.py [repo_root]"""
import json, re, sys, os
root = sys.argv[1] if len(sys.argv) > 1 else '.'

def load_mlb():
    s = open(os.path.join(root, 'index.html'), encoding='utf-8').read()
    i = re.search(r'const D\s*=\s*', s).end()
    return json.JSONDecoder().raw_decode(s[i:])[0]

SPORTS = {
    'mlb': dict(load=load_mlb, pool=800, min_teams=2, min_seasons=4),
    'nfl': dict(load=lambda: json.load(open(os.path.join(root, 'data/sports/nfl.json'), encoding='utf-8')), pool=600, min_teams=2, min_seasons=4),
    'nba': dict(load=lambda: json.load(open(os.path.join(root, 'data/sports/nba.json'), encoding='utf-8')), pool=450, min_teams=2, min_seasons=4),
}

def stints(p, TS):
    by = {}
    for t in p['t'] + p['x']:
        y, team = TS[t]
        by.setdefault(y, [])
        if team not in by[y]: by[y].append(team)
    years = sorted(by)
    seq = []
    for k, y in enumerate(years):
        teams = by[y]
        if len(teams) > 1:
            prev = set(by.get(y - 1, [])); nxt = set(by.get(y + 1, []))
            teams = sorted(teams, key=lambda tm: (0 if tm in prev else 2 if tm in nxt else 1))
        for tm in teams: seq.append((y, tm))
    out = []
    for y, tm in seq:
        if out and out[-1][0] == tm and y - out[-1][2] <= 1: out[-1][2] = y
        else: out.append([tm, y, y])
    return out

for key, cfg in SPORTS.items():
    d = cfg['load'](); P = d['p']; TS = d['ts']
    cand = []
    for k, p in enumerate(P):
        st = stints(p, TS)
        if len({s[0] for s in st}) < cfg['min_teams']: continue
        if len(set(p['t'] + p['x'])) < cfg['min_seasons']: continue
        if len(st) < 3 or len(st) > 12: continue
        cand.append((p['f'], k, st))
    cand.sort(key=lambda c: (-c[0], c[1]))
    pool = [dict(i=k, f=round(f, 1), s=st) for f, k, st in cand[:cfg['pool']]]
    out = dict(t=d['tn'], n=[p['n'] for p in P], a=[p['a'] for p in P], b=[p['b'] for p in P], pool=pool)
    path = os.path.join(root, 'data/career/%s.json' % key)
    json.dump(out, open(path, 'w', encoding='utf-8'), separators=(',', ':'), ensure_ascii=False)
    print(key, len(P), 'players,', len(pool), 'in pool, min fame', pool[-1]['f'], os.path.getsize(path) // 1024, 'KB')
