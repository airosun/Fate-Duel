"""Lists every effect/status/trait used by the v3 kits, and the NP damage spread."""
import json, sys, os, statistics, collections
sys.path.insert(0, os.path.dirname(__file__))
import render as R
K = json.load(open(sys.argv[1]))
dm = []
for k in K:
    for e in k['np']['effects']:
        if e['kind'] == 'damage': dm.append((R.np_damage(k, e), k['name'], k['np']['name']))
dm.sort()
v = [d[0] for d in dm]
print('NP damage: min', dm[0], 'median', statistics.median(v), 'max', dm[-1], 'n', len(v))
print('HP median', statistics.median(k['hp'] for k in K))
use = collections.defaultdict(set)
def walk(lst, k, where):
    for e in lst:
        kind = e['kind']
        key = kind
        if kind in ('status',): key = 'status:' + e['status']
        elif kind == 'dot': key = 'dot:' + e['dot']
        elif kind in R.STAT: key = kind + (':down' if (e.get('value') or 0) < 0 else ':up')
        elif kind == 'card': key = 'card:' + (e['card'] if isinstance(e['card'], str) else 'all') + (':down' if (e.get('value') or 0) < 0 else ':up')
        elif kind == 'addTrait': key = 'trait:' + '/'.join(e.get('traits', e.get('trait', ['?'])) if isinstance(e.get('traits', e.get('trait')), list) else [str(e.get('traits', e.get('trait')))])
        if e.get('who') == 'opp': key += ' (on opponent)'
        use[key].add(k['name'])
        for sub in ('effects',):
            if isinstance(e.get(sub), list): walk(e[sub], k, where)
for k in K:
    for s in k['skills']: walk(s['effects'], k, 'skill')
    walk(k['np']['effects'], k, 'np'); walk(k['bond']['effects'], k, 'bond')
    for c in k['cp']: walk(c['effects'], k, 'cp')
json.dump({a: sorted(b) for a, b in use.items()}, open('/tmp/w/catalog.json', 'w'), indent=0)
for a, b in sorted(use.items(), key=lambda x: -len(x[1])): print(len(b), a)
