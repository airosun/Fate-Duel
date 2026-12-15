#!/usr/bin/env python3
"""Fate/Duel v3: readable text for converted kits (tools/v3/convert.py output)."""
import json, sys

CF = {'B': 1.5, 'A': 1.0, 'Q': 0.8}       # FGO card values
NP_K = {'st': 0.20, 'aoe': 0.36}           # FGO NP% -> game NP damage (ATK x card x NP% x K)
CARD = {'A': 'Arts', 'B': 'Buster', 'Q': 'Quick'}

def np_damage(kit, d):
    return round(kit['atk'] * CF[kit['np']['card']] * d['mult'] / 100 * NP_K['aoe' if d['aoe'] else 'st'])

def num(v):
    v = round(v, 2)
    return str(int(v)) if v == int(v) else str(v)

def dur(e):
    t, n = e.get('turns', -1), e.get('times', -1)
    parts = []
    if n and n > 0: parts.append(f"{n} time{'s' if n > 1 else ''}")
    if t and t > 0: parts.append(f"{t} turn{'s' if t > 1 else ''}")
    return f" ({', '.join(parts)})" if parts else ''

def traits(lst): return '/'.join(x.replace('_', ' ') for x in lst)

STAT = {'atk': 'ATK', 'def': 'DEF', 'npDmg': 'NP damage', 'power': 'damage', 'critDmg': 'crit damage', 'npGain': 'NP gain',
        'npGainHit': 'NP gain when hit', 'resist': 'debuff resist', 'success': 'debuff success', 'keepBuffs': 'buff-removal resist',
        'deathResist': 'death resist', 'buffChance': 'chance of chance-based buffs', 'deathSuccess': 'death success', 'healRecv': 'healing received', 'healGive': 'healing given',
        'critChance': 'crit chance', 'cardDef': 'card resist', 'critTakenChance': 'chance to be crit', 'critTakenDmg': 'crit damage taken'}

def one(e, kit):
    k = e['kind']; opp = e.get('who') == 'opp'; who = 'opponent: ' if opp else ''
    pre = f"{num(e['chance'])}% chance: " if e.get('chance') else ''
    cond = ''
    if e.get('vsTrait'): cond += f" vs {traits(e['vsTrait'])}"
    if e.get('ifTarget'): cond += f" (if target is {traits(e['ifTarget'])})"
    if e.get('ifSelf'): cond += f" (while {traits(e['ifSelf'])})"
    d = dur(e); v = e.get('value', 0); sg = '+' if v >= 0 else '−'; av = num(abs(v))
    if k in STAT: s = f"{who}{STAT[k]} {'up to ' if e.get('lowHp') else ''}{sg}{av}%{' (more as HP drops)' if e.get('lowHp') else ''}{cond}{d}"
    elif k == 'card':
        cs = e['card'] if isinstance(e['card'], list) else [e['card']]
        s = f"{who}{'/'.join(CARD[c] for c in cs)} {sg}{av}%{cond}{d}"
    elif k == 'critGain': s = f"{who}{sg}{av}% crit chance banked per win{cond}{d}"
    elif k == 'critMult': s = f"{who}crit chance gains ×{num(1 + v)}{cond}{d}"
    elif k == 'overcharge': s = f"{who}Overcharge +{num(v)}{d}"
    elif k == 'flatDmg': s = f"{who}damage {sg}{av} per hit{cond}{d}"
    elif k == 'flatCut': s = f"{who}takes {av} less per hit{cond}{d}"
    elif k == 'evade': s = f"{who}Evade{d}"
    elif k == 'invincible': s = f"{who}{'Special ' if e.get('special') else ''}Invincible{d}"
    elif k == 'pierceInvincible': s = f"{who}Ignore Invincible{d}"
    elif k == 'sureHit': s = f"{who}Sure Hit{d}"
    elif k == 'ignoreDef': s = f"{who}Ignore DEF{d}"
    elif k == 'guts': s = f"{who}Guts ({e['hp']} HP){d}"
    elif k == 'npTurn': s = f"{who}+{num(v)}% NP each turn{d}"
    elif k == 'critTurn': s = f"{who}+{num(v)}% crit chance each turn{d}"
    elif k == 'healTurn': s = f"{who}heal {num(v)} HP each turn{d}"
    elif k == 'dot': s = f"opponent: {e['dot'].capitalize() if e['dot'] != 'dot' else 'damage'} {num(v)}/turn{d}" if opp else f"self-{e['dot']} {num(v)}/turn{d}"
    elif k == 'maxHp': s = f"{who}max HP {sg}{av}{d}"
    elif k == 'debuffImmune': s = f"{who}Debuff Immune{d}"
    elif k == 'status': s = f"{who}{e['status'].capitalize()}{d}"
    elif k == 'skillSeal': s = f"{who}Skill Seal{d}"
    elif k == 'npSeal': s = f"{who}NP Seal{d}"
    elif k == 'healBlock': s = f"{who}can't heal{d}"
    elif k == 'mark': s = f"{who}gains trait [{e.get('trait')}]{d}"
    elif k == 'field': s = f"field: {e.get('name')}{d}"
    elif k == 'np': s = f"{who}NP {sg}{av}%" + (f" ({e['bars']} bar{'s' if e['bars'] > 1 else ''})" if e.get('bars') else '')
    elif k == 'crit': s = f"{who}{sg}{av}% crit chance banked"
    elif k == 'heal': s = f"{who}heal {av} HP"
    elif k == 'drain': s = f"absorb {av} HP from the opponent"
    elif k == 'hurt': s = f"{who}lose {av} HP"
    elif k == 'hurtPct': s = f"{who}lose {av}% HP"
    elif k == 'cleanse': s = f"remove own debuffs"
    elif k == 'strip': s = f"remove the opponent's buffs"
    elif k == 'cooldown': s = f"skill cooldowns −{num(abs(v))}"
    elif k == 'extend': s = f"{who}buffs extended {num(v)} turn"
    elif k == 'death': s = f"{'guaranteed ' if e.get('force') else ''}Instant Death {num(v)}% (× target's death rate)"
    elif k == 'trigger':
        on = {'onAttack': 'when attacking', 'beforeAttack': 'before attacking', 'onHit': 'when hit', 'onGuts': 'when Guts triggers',
              'turnEnd': 'at the end of each turn', 'start': 'at battle start', 'onDeath': 'when defeated', 'delayed': 'when it expires',
              'onBuffed': 'when buffed', 'afterNp': 'after the NP', 'reflect': 'when hit'}[e['on']]
        card = f" with {CARD[e['card']]}" if e.get('card') else ''
        inner = '; '.join(one(x, kit) for x in e.get('effects', []))
        s = f"{who}{on}{card}{d}: [{inner}]"
    elif k == 'raw': s = f"⚠ {e.get('name') or e.get('func') or e.get('buff')} (needs a manual translation)"
    else: s = f"⚠ {k}"
    return pre + s

def effects(lst, kit, np=False):
    out = []
    for e in lst:
        if e['kind'] == 'damage':
            extra = ''
            if e.get('vsTrait'): extra = f", ×{num(e.get('vsMult', 150) / 100)} vs {traits(e['vsTrait'])}"
            if e.get('ocVs'): extra += ' [overcharge]'
            out.append(f"**{np_damage(kit, e)} damage**{' (ignores DEF)' if e.get('pierceDef') else ''}{extra}")
        else: out.append(one(e, kit) + (' [overcharge]' if e.get('oc') else ''))
    return '; '.join(out) or '(no effect in a duel)'

def render(k):
    return {
        'cp': ' / '.join(f"{c['name']}: {effects(c['effects'], k)}" for c in k['cp']),
        'skills': [f"{s['name']} (CD {s['cd']}): {effects(s['effects'], k)}" for s in k['skills']],
        'np': f"{k['np']['name']} [{CARD[k['np']['card']]}, NP{k['np']['level']}]: {effects(k['np']['effects'], k, True)}",
        'bond': f"{k['bond']['name']}: {effects(k['bond']['effects'], k)}",
    }

if __name__ == '__main__':
    for k in json.load(open(sys.argv[1])):
        r = render(k)
        print(f"\n#{k['no']} {k['name']} ({k['cls']}, HP {k['hp']}, ATK {k['atk']})")
        print(' CP:', r['cp'])
        for s in r['skills']: print(' S:', s)
        print(' NP:', r['np']); print(' BOND:', r['bond'])
        if k['notes']: print(' NOTES:', '; '.join(k['notes']))
