#!/usr/bin/env python3
"""Fate/Duel v3: translate a servant's FGO kit (Atlas Academy "nice" data) into game effects.

Usage: convert.py <atlas servant dir> <bond CE dir> <out.json> [FGO numbers...]

Scaling (the game's HP is FGO HP / ~90, ATK is FGO ATK / ~800):
  * percentages stay percentages (ATK Up 20% -> +20% damage, NP Gauge +30% -> +30%)
  * HP amounts (heals, Guts, max HP, damage over time) keep their share of the servant's max HP
  * flat damage (Damage Plus / Damage Cut) is FGO value / FLAT
  * stars become banked crit chance: gain stars 2%/star, stars per turn 1%/star,
    star drop rate X% -> +X/4% banked per win, star gather X% -> crit gains x(1+X/1000)
  * enemy charge (NP bars) is 20% NP per bar
  * skills at level 10 with their level-10 cooldowns; NP level 1 for 4-5 star servants, NP5 for 1-3 star,
    Overcharge 100% (Overcharge-up buffs move it up)
"""
import json, sys, glob, os

FLAT = 270            # FGO flat damage per game damage point
STAR_GAIN = 2         # banked crit % per star gained
STAR_TURN = 1         # banked crit % per star per turn
BAR = 20              # NP % per enemy charge bar
CARD = {'1': 'A', '2': 'B', '3': 'Q'}
CARDNAME = {'A': 'Arts', 'B': 'Buster', 'Q': 'Quick'}

SELF_T = {'self', 'ptOne', 'ptAll', 'ptFull', 'ptselectOneSub', 'ptOneOther', 'ptSelfAnotherFirst', 'ptOneHpLowestValue',
          'ptOneHpLowestRate', 'ptSelfBefore', 'ptSelfAfter', 'ptRandom', 'ptAnother', 'commandTypeSelfTreasureDevice'}
OPP_T = {'enemy', 'enemyAll', 'enemyOneNoTargetNoAction', 'enemyRandom', 'enemyOneAnotherRandom', 'enemyFull', 'enemyAnother', 'enemyOneNoTarget'}
DROP_T = {'ptOther', 'ptOtherFull', 'ptSelfAnotherRandom', 'ptAnother'}

def latest(skills):
    by = {}
    for s in skills:
        if s['num'] not in by or s.get('priority', 0) >= by[s['num']].get('priority', 0): by[s['num']] = s
    return [by[k] for k in sorted(by)]

def traits_of(lst): return [t['name'] for t in lst or []]

class Ctx:
    def __init__(s, d, our):
        s.d = d; s.our = our
        s.hpr = our['hp'] / d['hpMax']          # FGO HP -> game HP
        s.notes = []

def hp_amt(c, v): return max(1, round(v * c.hpr))

TRIGGER = {'attackAfterFunction': 'onAttack', 'attackAfterFunctionMainOnly': 'onAttack', 'commandattackAfterFunction': 'onAttack',
           'commandattackAfterFunctionMainOnly': 'onAttack', 'attackBeforeFunction': 'beforeAttack', 'commandattackBeforeFunction': 'beforeAttack',
           'damageFunction': 'onHit', 'gutsFunction': 'onGuts', 'selfturnendFunction': 'turnEnd', 'entryFunction': 'start', 'deadFunction': 'onDeath',
           'delayFunction': 'delayed', 'functionedFunction': 'onBuffed', 'treasureDevicePostAfterFunction': 'afterNp', 'continueFunction': 'onDeath',
           'reflectionFunction': 'reflect'}

def triggered(c, sid, lvl, src, depth=0):
    p = f'/tmp/trig/{sid}.json'
    if not os.path.exists(p) or '"functions"' not in open(p).read():
        import subprocess
        for reg in ['NA', 'JP']:
            subprocess.run(['curl', '-s', '-o', p, f"https://api.atlasacademy.io/nice/{reg}/skill/{sid}" + ('?lang=en' if reg == 'JP' else '')])
            if '"functions"' in open(p).read(): break
    if depth > 2 or not os.path.exists(p) or '"functions"' not in open(p).read(): c.notes.append(f"{src}: missing triggered skill {sid}"); return []
    t = json.load(open(p)); out = []
    for f in t['functions']:
        sv = f['svals'][max(0, min(lvl, len(f['svals'])) - 1)]
        out += func_effects(c, f, sv, src, depth + 1)
    return out

def buff_effect(c, b, sv, tgt, src, depth=0):
    """One FGO buff -> one game effect dict (or None + a note)."""
    t = b['type']; v = sv.get('Value', 0); turns = sv.get('Turn', -1); times = sv.get('Count', -1)
    e = {'who': tgt, 'turns': turns, 'times': times}
    if sv.get('Rate', 1000) < 1000 and sv.get('Rate', 1000) > 0: e['chance'] = sv['Rate'] / 10
    cond = traits_of(b.get('ckOpIndv')); scond = traits_of(b.get('ckSelfIndv'))
    if cond: e['vsTrait'] = cond
    if scond: e['ifSelf'] = scond
    pct = v / 10
    M = {
        'upAtk': ('atk', pct), 'downAtk': ('atk', -pct), 'upDefence': ('def', pct), 'downDefence': ('def', -pct),
        'upNpdamage': ('npDmg', pct), 'downNpdamage': ('npDmg', -pct), 'upDamage': ('power', pct), 'upDamageIndividuality': ('power', pct),
        'upDamageIndividualityActiveonly': ('power', pct), 'upCriticaldamage': ('critDmg', pct), 'downCriticaldamage': ('critDmg', -pct),
        'upDropnp': ('npGain', pct), 'downDropnp': ('npGain', -pct), 'upDamagedropnp': ('npGainHit', pct),
        'upTolerance': ('resist', pct), 'downTolerance': ('resist', -pct), 'upGrantstate': ('success', pct), 'downGrantstate': ('success', -pct),
        'upToleranceSubstate': ('keepBuffs', pct), 'upResistInstantdeath': ('deathResist', pct), 'upGrantInstantdeath': ('deathSuccess', pct),
        'upGainHp': ('healRecv', pct), 'downGainHp': ('healRecv', -pct), 'upGivegainHp': ('healGive', pct),
        'downCriticalrate': ('critChance', -pct), 'upCriticalrate': ('critChance', pct),
        'upCriticalpoint': ('critGain', round(pct / 8, 1)), 'downCriticalpoint': ('critGain', -round(pct / 8, 1)),
        'upStarweight': ('critMult', round(pct / 1000, 2)), 'downStarweight': ('critMult', -round(pct / 1000, 2)),
        'upChagetd': ('overcharge', round(v / 100) if v >= 100 else v), 'downDefencecommandall': ('cardDef', -pct), 'upDefencecommandall': ('cardDef', pct),
        'downCommandall': ('card', -pct),
        'downCriticalRateDamageTaken': ('critTakenChance', -pct), 'upCriticalRateDamageTaken': ('critTakenChance', pct),
        'downCriticalStarDamageTaken': (None, 0), 'upCriticalStarDamageTaken': (None, 0), 'downDefenceCriticaldamage': ('critTakenDmg', pct),
    }
    if t in TRIGGER:
        cards = {'cardArts': 'A', 'cardBuster': 'B', 'cardQuick': 'Q'}
        cs = [cards[x] for x in traits_of(b.get('ckSelfIndv')) if x in cards]
        e.pop('ifSelf', None)
        e.update(kind='trigger', on=TRIGGER[t], effects=triggered(c, v, sv.get('Value2', 1), src, depth))
        if cs: e['card'] = cs[0]
        if t.startswith('command'): e['basicOnly'] = True
        if t == 'attackBeforeFunction' or t.endswith('MainOnly'): pass
        return e
    if t == 'upGrantstate' and 'buffPositiveEffect' in scond: e.pop('ifSelf', None); e.update(kind='buffChance', value=pct); return e
    if t == 'upTolerance' and cond in (['buffNegativeEffect'], []): e.pop('vsTrait', None)
    if t == 'upTolerance' and cond: e['vsTrait'] = [x.replace('buff', '').replace('Effect', '') for x in cond]
    if t in M:
        k, val = M[t]
        if k is None: return None
        e.update(kind=k, value=val); return e
    if t == 'upCommandall':
        ck = traits_of(b.get('ckSelfIndv'))
        if 'cardExtra' in ck: c.notes.append(f"{src}: Extra Attack buff dropped (no Extra Attack)"); return None
        card = {'cardArts': 'A', 'cardBuster': 'B', 'cardQuick': 'Q'}
        cs = [card[x] for x in ck if x in card]
        e.pop('ifSelf', None); e.update(kind='card', card=cs[0] if len(cs) == 1 else cs, value=pct); return e
    if t == 'addDamage': e.update(kind='flatDmg', value=round(v / FLAT, 2)); return e
    if t == 'subSelfdamage': e.update(kind='flatCut', value=round(v / FLAT, 2)); return e
    if t == 'avoidance': e.update(kind='evade'); return e
    if t == 'invincible': e.update(kind='invincible'); return e
    if t == 'specialInvincible': e.update(kind='invincible', special=True); return e
    if t in ('pierceInvincible', 'pierceSpecialInvincible'): e.update(kind='pierceInvincible'); return e
    if t == 'breakAvoidance': e.update(kind='sureHit'); return e
    if t == 'pierceDefence': e.update(kind='ignoreDef'); return e
    if t == 'guts': e.update(kind='guts', hp=hp_amt(c, v)); return e
    if t == 'gutsRatio': e.update(kind='guts', hp=max(1, round(c.our['hp'] * v / 1000))); return e
    if t == 'regainNp': e.update(kind='npTurn', value=v / 100); return e
    if t == 'regainStar': e.update(kind='critTurn', value=v * STAR_TURN); return e
    if t == 'regainHp': e.update(kind='healTurn', value=hp_amt(c, v)); return e
    if t == 'reduceHp':
        nm = b['name'].lower(); kind = 'burn' if 'burn' in nm else 'poison' if 'poison' in nm else 'curse' if 'curse' in nm else 'dot'
        # damage over time keeps its share of the TARGET's max HP; use an average servant (12,000 FGO HP = ~130 game HP)
        e.update(kind='dot', dot=kind, value=max(1, round(v * 130 / 12000))); return e
    if t == 'addMaxhp': e.update(kind='maxHp', value=hp_amt(c, v)); return e
    if t == 'subMaxhp': e.update(kind='maxHp', value=-hp_amt(c, v)); return e
    if t == 'avoidState': e.update(kind='debuffImmune'); return e
    if t == 'donotAct':
        nm = b['name']; k = 'charm' if 'Charm' in nm else 'sleep' if 'Sleep' in nm else 'petrify' if 'Petrif' in nm else 'bind' if 'Bound' in nm or 'Bind' in nm else 'stun'
        e.update(kind='status', status=k); return e
    if t == 'donotActCommandtype': e.update(kind='status', status='petrify'); return e
    if t == 'donotSkill': e.update(kind='skillSeal'); return e
    if t == 'donotNoble': e.update(kind='npSeal'); return e
    if t == 'donotRecovery': e.update(kind='healBlock'); return e
    if t == 'upHate': return None                         # Target Focus: nothing to draw in a duel
    if t == 'addIndividuality': e.update(kind='mark', trait=b.get('name')); return e
    if t in ('fieldIndividuality', 'subFieldIndividuality', 'subIndividuality'): e.update(kind='field', name=b.get('name')); return e
    e.update(kind='raw', buff=t, name=b['name'], value=v); c.notes.append(f"{src}: {b['name']} ({t})")
    return e

def func_effects(c, f, sv, src, depth=0):
    """One FGO function -> game effects."""
    ft = f['funcType']; tt = f.get('funcTargetType') or 'self'
    if f.get('funcTargetTeam') == 'enemy': return []          # the copy used when an enemy casts it
    if tt in DROP_T: c.notes.append(f"{src}: dropped (targets other allies only)"); return []
    tgt = 'opp' if tt in OPP_T else 'self'
    v = sv.get('Value', 0); out = []
    chance = sv.get('Rate', 1000)
    ch = {'chance': chance / 10} if 0 < chance < 1000 else {}
    ft_traits = traits_of(f.get('functvals'))
    if ft_traits and tgt == 'self':     # 'only for allies with trait X': keep it only if this servant has X
        mine = set(traits_of(c.d.get('traits')))
        if not set(ft_traits) & mine: return []
        ft_traits = []
    if ft in ('addState', 'addStateShort'):
        for b in f['buffs']:
            e = buff_effect(c, b, sv, tgt, src, depth)
            if e:
                if ft_traits: e['ifTarget'] = ft_traits
                if sv.get('RatioHPLow') is not None: e['value'] = sv['RatioHPLow'] / 10; e['lowHp'] = True
                out.append(e)
    elif ft == 'gainNp': out.append({'who': tgt, 'kind': 'np', 'value': v / 100, **ch})
    elif ft == 'lossNp': out.append({'who': tgt, 'kind': 'np', 'value': -v / 100, **ch})
    elif ft == 'gainNpIndividualSum' or ft == 'gainNpBuffIndividualSum' or ft == 'gainNpTargetSum':
        out.append({'who': tgt, 'kind': 'np', 'value': v / 100, 'per': ft, **ch})
    elif ft == 'hastenNpturn': out.append({'who': tgt, 'kind': 'np', 'value': v * BAR, 'bars': v, **ch})
    elif ft == 'delayNpturn': out.append({'who': tgt, 'kind': 'np', 'value': -v * BAR, 'bars': v, **ch})
    elif ft == 'gainStar': out.append({'who': 'self', 'kind': 'crit', 'value': v * STAR_GAIN, **ch})
    elif ft == 'lossStar': out.append({'who': 'opp', 'kind': 'crit', 'value': -v * STAR_GAIN, **ch})
    elif ft == 'gainHp': out.append({'who': tgt, 'kind': 'heal', 'value': hp_amt(c, v), **ch})
    elif ft == 'gainHpFromTargets': out.append({'who': 'self', 'kind': 'drain', 'value': hp_amt(c, v)})
    elif ft in ('lossHp', 'lossHpSafe'): out.append({'who': tgt, 'kind': 'hurt', 'value': hp_amt(c, v), 'safe': ft == 'lossHpSafe'})
    elif ft == 'lossHpPerSafe': out.append({'who': tgt, 'kind': 'hurtPct', 'value': v / 10})
    elif ft == 'subState':
        if tgt == 'self': out.append({'who': 'self', 'kind': 'cleanse', **ch})
        else: out.append({'who': 'opp', 'kind': 'strip', **ch})
    elif ft == 'shortenSkill': out.append({'who': 'self', 'kind': 'cooldown', 'value': -v})
    elif ft == 'extendBuffturn': out.append({'who': tgt, 'kind': 'extend', 'value': v})
    elif ft in ('instantDeath', 'forceInstantDeath'): out.append({'who': 'opp', 'kind': 'death', 'value': chance / 10, 'force': ft == 'forceInstantDeath'})
    elif ft in ('displayBuffstring', 'none'): pass
    elif ft in ('damageNp', 'damageNpPierce', 'damageNpIndividual', 'damageNpIndividualSum', 'damageNpStateIndividualFix'):
        pass  # handled by the NP itself
    else:
        out.append({'who': tgt, 'kind': 'raw', 'func': ft}); c.notes.append(f"{src}: unsupported {ft}")
    return out

def skill_text_sv(f, lvl): return f['svals'][min(lvl, len(f['svals'])) - 1]

def convert(no, our):
    d = json.load(open(f'/tmp/atljp/{no}.json')); c = Ctx(d, our)
    kit = {'no': no, 'name': our['name'], 'id': our['id'], 'hp': our['hp'], 'atk': our['atk'], 'stars': d['rarity'], 'cls': our['cls'],
           'deathRate': d['instantDeathChance'] / 10, 'cards': ''.join(CARD[x] for x in d['cards'])}
    sk = []
    for s in latest(d['skills']):
        eff = []
        for f in s['functions']: eff += func_effects(c, f, skill_text_sv(f, 10), s['name'])
        seen = {}
        for e in eff:
            key = (e['kind'], e.get('who'), json.dumps(e.get('card')), json.dumps(e.get('vsTrait')), e.get('on'))
            if key in seen and e['kind'] not in ('np', 'heal', 'crit'): eff[seen[key]] = None
            seen[key] = eff.index(e)
        eff = [e for e in eff if e]
        sk.append({'name': s['name'], 'cd': s['coolDown'][-1], 'fgo': s.get('detail', ''), 'effects': eff})
    kit['skills'] = sk
    # Noble Phantasm: NP1 for 4-5 stars, NP5 for 1-3 stars; Overcharge 100%
    npl = 1 if d['rarity'] >= 5 else 2 if d['rarity'] == 4 else 5
    n = max(d['noblePhantasms'], key=lambda x: (x['priority'], x['id'])); npf = []
    dmg = None
    for f in n['functions']:
        sv = f['svals'][npl - 1]
        ocs = [f.get(f'svals{k}' if k > 1 else 'svals', [])[npl - 1] for k in range(1, 6) if f.get(f'svals{k}' if k > 1 else 'svals')]
        ft = f['funcType']
        if ft.startswith('damageNp'):
            dmg = {'mult': sv['Value'] / 10, 'aoe': f['funcTargetType'] == 'enemyAll', 'type': ft,
                   'pierceDef': ft == 'damageNpPierce'}
            if 'Correction' in sv: dmg['vsMult'] = sv['Correction'] / 10
            if f.get('functvals') or sv.get('Target'):
                TR = json.load(open(os.path.join(os.path.dirname(__file__), 'traits.json')))
                dmg['vsTrait'] = traits_of(f.get('functvals')) or [TR.get(str(sv.get('Target')), str(sv.get('Target')))]
            oc = [o.get('Correction', o.get('Value')) for o in ocs]
            if ft != 'damageNp' and len(set(map(str, oc))) > 1: dmg['ocVs'] = [x / 10 if x else x for x in oc]
            npf.append({'kind': 'damage', **dmg}); continue
        effs = func_effects(c, f, sv, n['name'])
        if len(ocs) > 1 and len(set(json.dumps(o, sort_keys=True) for o in ocs)) > 1:
            for e in effs: e['oc'] = [o.get('Value', o.get('Rate')) for o in ocs]
        npf += effs
    kit['np'] = {'name': n['name'], 'card': CARD[n['card']], 'fgo': n.get('detail', ''), 'level': npl, 'effects': npf}
    # class passives
    kit['cp'] = []
    for s in d['classPassive']:
        eff = []
        for f in s['functions']: eff += func_effects(c, f, f['svals'][0], s['name'])
        kit['cp'].append({'name': s['name'], 'fgo': s.get('detail', ''), 'effects': eff})
    # Bond CE -> Unique Passive
    e = json.load(open(f"/tmp/bond/{d['bondEquip']}.json"))
    eff = []
    for s in e['skills'][-1:]:
        for f in s['functions']: eff += func_effects(c, f, f['svals'][0], e['name'])
    kit['bond'] = {'name': e['name'], 'fgo': e['skills'][-1].get('detail', '') if e['skills'] else '', 'effects': eff}
    kit['notes'] = c.notes
    return kit

if __name__ == '__main__':
    roster = json.load(open(sys.argv[1]))
    want = set(map(int, sys.argv[3:])) if len(sys.argv) > 3 else None
    out = [convert(r['no'], r) for r in roster if want is None or r['no'] in want]
    json.dump(out, open(sys.argv[2], 'w'), indent=1, ensure_ascii=False)
    print(len(out), 'kits;', sum(len(k['notes']) for k in out), 'notes')
