import json, sys, re
sys.path.insert(0, 'tools/v3')
import render as R
K = json.load(open(sys.argv[1]))
MAN = json.load(open(sys.argv[2])) if len(sys.argv) > 2 else {}
PRETTY = [('(while buffNegativeEffect)', 'for debuffs'), ('(while buffMentalEffect)', 'for mental debuffs'),
          ('vs Negative', 'vs debuffs'), ('vs Mental', 'vs mental debuffs'), ('vs DecreaseDamage', 'vs damage-down'),
          ('vs buffNegativeEffect', 'vs debuffs'), ('vs cardArts', 'vs Arts'), ('vs cardBuster', 'vs Buster'),
          ('Apply Trait [Dragon]', 'Dragon'), ('vs buffCurse', 'vs Cursed'), ('vs buffImmobilize', 'vs immobilized (Stun/Petrify/Bind)'), ('vs wildbeast', 'vs Wild Beast'), ('vs dragon', 'vs Dragon'), ('vs roman', 'vs Roman'), ('vs weakToEnumaElish', 'vs Servants (every opponent)'), ('vs buffPoison', 'vs Poisoned'), ('**', '')]
def p(s):
    for a, b in PRETTY: s = s.replace(a, b)
    return s
rows = []
for k in K:
    m = MAN.get(str(k['no']), {})
    sk = [m.get(f's{i+1}') or f"{s['name']} (CD {s['cd']}): " + p(R.effects(s['effects'], k)) for i, s in enumerate(k['skills'])]
    while len(sk) < 3: sk.append('')
    npd = m.get('np') or f"{k['np']['name']} [{ {'B':'Buster','A':'Arts','Q':'Quick'}.get(k['np']['card'],k['np']['card']) }]: " + p(R.effects(k['np']['effects'], k, np=True))
    cp = ' / '.join(f"{c['name']}: " + p(R.effects(c['effects'], k)) for c in k['cp'])
    bond = m.get('bond') or f"{k['bond']['name']}: " + p(R.effects(k['bond']['effects'], k))
    notes = m.get('notes', '')
    rows.append([k['no'], k['name'], k['cls'], k['hp'], k['atk'], cp, *sk, npd, bond, notes, None])
json.dump(rows, open('/tmp/w/rows.json', 'w'))
for r in rows: print(r[0], r[1], '|', r[9][:90])
