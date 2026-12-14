# Fate/Duel

A 1v1 servant battler. Each turn both Masters secretly pick an action:

- **Buster Attack**, **Arts Attack** or **Quick Attack**. Buster beats Quick, Quick beats Arts, Arts beats Buster.
  - Buster win: 1.2× ATK, banks 10% crit chance. Arts win: 1× ATK, +20% NP. Quick win: 0.9× ATK, +10% NP, banks 25% crit chance.
  - Buster vs Buster is a clash (each side takes half the other's ATK, and it counts as a hit). Other matching pairs cancel out.
- **Special**: each servant's own move, typed Buster/Arts/Quick, beats a basic attack of its type, costs Mana and has its own effect.
- **Noble Phantasm**: at 100% NP. It always hits, unless the other Master uses a Command Seal.
- **Command Seal** (3 per Master): replaces the servant's action; Invincible for the turn. The only way to stop a Noble Phantasm. No NP may ignore Invincibility.

Crit chance banks from every source until a crit lands, then resets to 0. A crit is 1.5× (Oblivion Correction: 1.75×). NPs never crit.
NP gauge: Arts and Quick wins, plus 5% per hit taken. Mana: max from the FGO Mana rank (E 2, D 3, C 4, B 5, A 6, EX 8), filled each servant's own way, but not on a turn their Special is used (unless the Special itself gives Mana back).
Each servant has a passive that boosts their favored card, and their FGO class passives (see `CP` in `src/kits.js`).
Win screen: **BATTLE FINISH**. A double KO is a Draw.

Modes: Play vs CPU (adaptive strength, kept in the browser), rooms of up to 7 (duels with spectators), and the Holy Grail War (seven Masters, one per class, vs CPUs or in a room).

## Run it

```bash
npm install
npm start           # http://localhost:3000
npm test            # engine games for every servant + a duel and a war over sockets (needs socket.io-client)
npm run sim -- 20   # CPU vs CPU, every pairing, prints win rates (add a CSV path to save them)
```

## Layout

| Path | What it is |
| --- | --- |
| `src/kits.js` | Every kit: stats (from FGO HP/ATK), Mana rank, passive, Mana gain, Special, Noble Phantasm, class passives |
| `src/engine.js` | Rules and turn resolution (`RULES` holds the global numbers) |
| `src/ai.js` | CPU: one-turn lookahead solved as a zero-sum game, blended with random play by strength |
| `src/view.js` | What each player may see, action buttons, turn reveal |
| `src/grailwar.js` | Holy Grail War: class draft, pairings, team HP |
| `src/studio.js` | Portrait Studio storage (`STUDIO_KEY` to save; `DATABASE_URL` to keep framing across redeploys) |
| `server.js` | Express + Socket.IO: CPU games, rooms, spectators, rematches, Holy Grail Wars |
| `data/art.json` | Art file and size per servant |
| `public/art/` | Servant art |
| `public/icons/` | Card, status and UI icons (see `public/icons.js` for the file names) |

Pages: `/` game, `/dex` Spirit Origin List (FGO ID order), `/studio` Portrait Studio.
The old v1 game (AP and three skills per servant) is in the git history.
