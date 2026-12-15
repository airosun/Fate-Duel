// FGO flavor pass: per-servant passives, unique traits and Special/NP touches drawn from each servant's FGO kit.
// Each file in src/flavor/ maps servant id -> { passive, trait, special, np, mana } (see flavored() in kits.js).
'use strict';
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, 'flavor');
module.exports = Object.assign({}, ...fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort().map(f => require(path.join(dir, f))));
