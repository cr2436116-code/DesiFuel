/* eslint-disable no-console */
const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');

function fixedKey(k) {
  const s = String(k || '');
  const idx = s.lastIndexOf(';');
  return idx >= 0 ? s.slice(idx + 1).trim() : s.trim();
}

function toNumber(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function main() {
  const csvPath = path.join(__dirname, '..', 'node_modules', '@ifct2017', 'compositions', 'index.csv');
  const outPath = path.join(__dirname, '..', 'src', 'data', 'ifct-lite.json');

  if (!fs.existsSync(csvPath)) {
    console.error(`IFCT compositions CSV not found at ${csvPath}`);
    process.exit(1);
  }

  const raw = fs.readFileSync(csvPath, 'utf8');
  const records = parse(raw, {
    columns: true,
    skip_empty_lines: true,
    relax_quotes: true,
  });

  const foods = [];

  for (const row of records) {
    const fixed = {};
    for (const k of Object.keys(row)) fixed[fixedKey(k)] = row[k];

    const code = String(fixed.code || '').trim();
    const name = String(fixed.name || '').trim();
    if (!code || !name) continue;

    const energyKj = toNumber(fixed.enerc);
    const protein = toNumber(fixed.protcnt);
    const carbs = toNumber(fixed.choavldf);
    const fat = toNumber(fixed.fatce);

    foods.push({
      code,
      name,
      group: String(fixed.grup || '').trim() || null,
      tags: String(fixed.tags || '').trim() || null,
      // IFCT stores energy as kJ per 100g (see representations corpus).
      energyKjPer100g: energyKj,
      proteinGPer100g: protein,
      carbsGPer100g: carbs,
      fatGPer100g: fat,
    });
  }

  foods.sort((a, b) => a.name.localeCompare(b.name));

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify({ version: 'ifct2017', foods }, null, 2));

  console.log(`Wrote ${foods.length} foods to ${outPath}`);
}

main();

