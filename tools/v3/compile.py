"""Builds data/kits_v3.json (what the game runs) from the converted drafts, the hand fixes and the skill icon list.
Usage: python3 tools/v3/compile.py tools/v3/drafts/batch1.json tools/v3/drafts/batch1-manual.json
Needs the Atlas servant files in /tmp/atljp (traits, gender)."""
import json, os, sys, copy
sys.path.insert(0, os.path.dirname(__file__))
import render as R

HERE = os.path.dirname(__file__)
ROOT = os.path.join(HERE, '..', '..')
EN = json.load(open(os.path.join(HERE, 'names_en.json')))
ICONS = json.load(open(os.path.join(HERE, 'skill_icons.json')))
PRETTY = [('(while buffNegativeEffect)', 'for debuffs'), ('(while buffMentalEffect)', 'for mental debuffs'),
          ('vs Negative', 'vs debuffs'), ('vs Mental', 'vs mental debuffs'), ('vs DecreaseDamage', 'vs damage-down'),
          ('vs buffNegativeEffect', 'vs debuffs'), ('vs cardArts', 'vs Arts'), ('vs cardBuster', 'vs Buster'),
          ('Apply Trait [Dragon]', 'Dragon'), ('vs buffCurse', 'vs Cursed'), ('vs buffImmobilize', 'vs immobilized (Stun/Petrify/Bind)'),
          ('vs wildbeast', 'vs Wild Beast'), ('vs dragon', 'vs Dragon'), ('vs roman', 'vs Roman'),
          ('vs weakToEnumaElish', 'vs Servants (every opponent)'), ('vs buffPoison', 'vs Poisoned'),
          (' [overcharge]', ''), ('**', '')]
def pretty(s):
    for a, b in PRETTY: s = s.replace(a, b)
    return s

# Hand translations of effects the converter can't express (the "manual" file holds the matching text)
def fix(no, k):
    if no == 2:   # Dragon's Core: every card hits as Buster this turn
        s = k['skills'][1]; s['effects'] = [e for e in s['effects'] if e['kind'] != 'raw'] + [{'who': 'self', 'kind': 'cardAs', 'card': 'B', 'turns': 1, 'times': -1}]
    if no == 11:  # Circuit Connect: NP counts as Arts or Buster this turn
        s = k['skills'][2]; s['effects'] = [e for e in s['effects'] if e['kind'] != 'raw'] + [{'who': 'self', 'kind': 'npChoice', 'cards': ['A', 'B'], 'turns': 1, 'times': -1}]
        # Unlimited Blade Works is Buster; its FGO Arts form (switched by Circuit Connect) has its own, higher Arts multiplier
        arts = next(x for x in json.load(open('/tmp/atljp/11.json'))['noblePhantasms'] if x['id'] == 200197)
        k['np']['alt'] = {'card': 'A', 'mult': next(f for f in arts['functions'] if f['funcType'].startswith('damageNp'))['svals'][1]['Value'] / 10}
    if no == 24:  # What Can Be Left Behind: a one-time last stand
        k['bond']['effects'] = [{'who': 'self', 'kind': 'guts', 'hp': 1, 'times': 1, 'turns': -1, 'last': True,
                                 'then': [{'who': 'self', 'kind': 'invincible', 'times': 1, 'turns': 2}, {'who': 'self', 'kind': 'flatCut', 'value': 10, 'turns': 3, 'times': -1}]}]
    if no == 32:  # Evil Eye of the Abyss: Fear
        s = k['skills'][2]
        s['effects'] = [({'who': 'opp', 'kind': 'fear', 'chance': 50, 'turns': 5, 'times': -1} if e['kind'] == 'trigger' and e.get('on') == 'turnEnd' else e) for e in s['effects']]
    return k

# Heals are scaled to this game's damage pace: a card win deals ~8-10% of HP, far less than an FGO turn does,
# so an FGO-sized heal (20-35% of HP) would undo several turns of play. Heals keep 40% of their HP-scaled size.
HEAL_SCALE = 0.4
def scale_heals(k):
    def walk(lst):
        for e in lst or []:
            if e['kind'] in ('heal', 'healTurn'): e['value'] = max(1, round(e['value'] * HEAL_SCALE))
            walk(e.get('effects')); walk(e.get('then'))
    for s in k['skills']: walk(s['effects'])
    walk(k['np']['effects']); walk(k['bond']['effects'])

# Defensive buffs, tuned so they can't stall a duel: Guts revives with half its HP-scaled amount, and an
# Evade / Invincible that only counts uses ("3 times") also wears off after 3 turns.
GUTS_SCALE = 0.5
def tame_defense(k):
    def walk(lst):
        for e in lst or []:
            if e['kind'] == 'guts' and e.get('hp', 0) > 1: e['hp'] = max(1, round(e['hp'] * GUTS_SCALE))
            if e['kind'] in ('evade', 'invincible') and e.get('turns', -1) == -1 and e.get('times', -1) > 0: e['turns'] = 3
            walk(e.get('effects')); walk(e.get('then'))
    for s in k['skills']: walk(s['effects'])
    walk(k['np']['effects'])

def strip_oc(lst):
    for e in lst:
        e.pop('oc', None); e.pop('ocVs', None)
        if isinstance(e.get('effects'), list): strip_oc(e['effects'])
        if isinstance(e.get('then'), list): strip_oc(e['then'])

def main(src, manual):
    K = json.load(open(src)); MAN = json.load(open(manual))
    out = []
    for k in K:
        no = k['no']; m = MAN.get(str(no), {})
        d = json.load(open(f'/tmp/atljp/{no}.json'))
        k = copy.deepcopy(k); scale_heals(k); tame_defense(k)
        traits = [t['name'] for t in d['traits']]
        text = {'skills': [m.get(f's{i + 1}') or f"{pretty(R.effects(s['effects'], k))}" for i, s in enumerate(k['skills'])],
                'np': pretty(R.effects(k['np']['effects'], k, np=True)), 'bond': m.get('bond') or pretty(R.effects(k['bond']['effects'], k)),
                'cp': [pretty(R.effects(c['effects'], k)) for c in k['cp']]}
        # manual text lines start with "Name (CD n): " — keep only the effect part
        text['skills'] = [t.split('): ', 1)[1] if t.startswith(k['skills'][i]['name']) and '): ' in t else t for i, t in enumerate(text['skills'])]
        if m.get('bond', '').startswith(k['bond']['name']): text['bond'] = m['bond'].split(': ', 1)[1]
        k = fix(no, copy.deepcopy(k))
        if no == 11: text['np'] += ('. Circuit Connect can switch it to its Arts form: the same damage before buffs, using Arts buffs instead of Buster ones,'
                                    ' and it refunds 20% NP instead of banking 10% crit chance')
        for s in k['skills']: strip_oc(s['effects'])
        strip_oc(k['np']['effects'])
        npdmg = next((R.np_damage(k, e) for e in k['np']['effects'] if e['kind'] == 'damage'), 0)
        out.append({
            'id': k['id'], 'no': no, 'name': k['name'], 'cls': k['cls'], 'stars': k['stars'], 'hp': k['hp'], 'atk': k['atk'],
            'gender': {'genderMale': 'Male', 'genderFemale': 'Female'}.get(next((t for t in traits if t.startswith('gender')), ''), 'Unknown'),
            'traits': traits, 'deathRate': k['deathRate'],
            'skills': [{'name': EN.get(s['name'], s['name']), 'cd': s['cd'], 'icon': (ICONS.get(str(no)) or [None] * 3)[i], 'text': text['skills'][i], 'effects': s['effects']}
                       for i, s in enumerate(k['skills'])],
            'np': {'name': k['np']['name'], 'card': k['np']['card'], 'dmg': npdmg, 'text': text['np'], 'effects': k['np']['effects'], **({'alt': k['np']['alt']} if k['np'].get('alt') else {})},
            'bond': {'name': k['bond']['name'], 'text': text['bond'], 'effects': k['bond']['effects']},
            'cp': [{'name': c['name'], 'text': text['cp'][i], 'effects': c['effects']} for i, c in enumerate(k['cp'])],
            'notes': m.get('notes', ''),
        })
    json.dump(out, open(os.path.join(ROOT, 'data', 'kits_v3.json'), 'w'), ensure_ascii=False, indent=1)
    print(len(out), 'kits ->', 'data/kits_v3.json')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
