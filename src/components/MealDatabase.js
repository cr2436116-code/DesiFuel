import React, { useMemo, useState } from 'react';
import ifctLite from '../data/ifct-lite.json';

const IFCT_FOODS = ifctLite.foods || [];

export const IFCT_POPULAR_CODES = [
  // Pulses / staples
  'B001', // Bengal gram, dal
  'B010', // Green gram, dal
  'B013', // Lentil dal
  'B021', // Red gram, dal
  'A015', // Rice, raw, milled
  'A019', // Wheat flour, atta

  // Dairy / fats
  'L002', // Milk, whole, Cow
  'L003', // Paneer
  'T013', // Ghee

  // Fruits
  'E001', // Apple, big
  'E009', // Banana, ripe, montham
  'E049', // Papaya, ripe
  'E012', // Banana, ripe, robusta (common)

  // Vegetables
  'D075', // Tomato, ripe, hybrid
  'F006', // Potato, brown skin, big
  'D059', // Papaya, raw (often eaten as veg / salad)

  // Nuts
  'H001', // Almond
];

export function kjToKcal(kj) {
  if (!Number.isFinite(kj) || kj <= 0) return null;
  return kj / 4.184;
}

export function foodKcalPer100g(food) {
  const kcal = kjToKcal(food?.energyKjPer100g);
  if (kcal != null) return kcal;
  const p = food?.proteinGPer100g ?? 0;
  const c = food?.carbsGPer100g ?? 0;
  const f = food?.fatGPer100g ?? 0;
  const macroKcal = p * 4 + c * 4 + f * 9;
  return macroKcal > 0 ? macroKcal : 0;
}

export function getFoodByCode(code) {
  return IFCT_FOODS.find(f => f.code === code) || null;
}

function normalize(txt) {
  return String(txt || '').trim().toLowerCase();
}

export default function MealDatabase({ selectedCode, onSelectFood }) {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('All');

  const groups = useMemo(() => {
    const set = new Set();
    for (const f of IFCT_FOODS) if (f.group) set.add(f.group);
    return ['All', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, []);

  const popular = useMemo(
    () => IFCT_POPULAR_CODES.map(getFoodByCode).filter(Boolean),
    []
  );

  const results = useMemo(() => {
    const q = normalize(query);
    const g = group;

    let list = IFCT_FOODS;
    if (g !== 'All') list = list.filter(f => f.group === g);

    if (!q) return list.slice(0, 30);

    const out = [];
    for (const f of list) {
      const hay = `${f.name} ${f.group || ''} ${f.tags || ''}`.toLowerCase();
      if (hay.includes(q)) out.push(f);
      if (out.length >= 50) break;
    }
    return out;
  }, [query, group]);

  return (
    <div className="card">
      <div className="cardHeader">
        <div>
          <div className="cardTitle">IFCT 2017 food database</div>
          <div className="muted">
            Official nutrient composition values from IFCT 2017 (ICMR-NIN). Energy is converted from
            kJ → kcal.
          </div>
        </div>
      </div>

      <div className="row2">
        <label className="field">
          <span className="label">Search</span>
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Try: lentil dal, rice, paneer, milk..."
          />
        </label>
        <label className="field">
          <span className="label">Food group</span>
          <select value={group} onChange={e => setGroup(e.target.value)}>
            {groups.map(g => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </label>
      </div>

      {!normalize(query) ? (
        <div className="stack" style={{ marginTop: 10 }}>
          <div className="mutedSmall">Popular picks</div>
          <div className="mealGrid">
            {popular.map(food => {
              const kcal100 = Math.round(foodKcalPer100g(food));
              return (
                <button
                  key={food.code}
                  type="button"
                  className="mealChip"
                  onClick={() => onSelectFood?.(food)}
                  title="Use this food"
                  style={
                    selectedCode === food.code
                      ? { borderColor: 'rgba(255, 176, 46, 0.35)', background: 'rgba(255, 176, 46, 0.10)' }
                      : undefined
                  }
                >
                  <div className="mealChipTop">
                    <span className="mealChipName">{food.name}</span>
                    <span className="pill">{kcal100} kcal / 100g</span>
                  </div>
                  <div className="mealChipBottom">
                    <span className="muted">{food.group}</span>
                    <span className="muted">
                      P {food.proteinGPer100g ?? 0}g • C {food.carbsGPer100g ?? 0}g • F{' '}
                      {food.fatGPer100g ?? 0}g
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className="stack" style={{ marginTop: 12 }}>
        <div className="mutedSmall">{normalize(query) ? `Results (${results.length})` : 'Browse (first 30)'}</div>
        <div className="mealGrid">
          {results.map(food => {
            const kcal100 = Math.round(foodKcalPer100g(food));
            return (
              <button
                key={food.code}
                type="button"
                className="mealChip"
                onClick={() => onSelectFood?.(food)}
                title="Use this food"
                style={
                  selectedCode === food.code
                    ? { borderColor: 'rgba(255, 176, 46, 0.35)', background: 'rgba(255, 176, 46, 0.10)' }
                    : undefined
                }
              >
                <div className="mealChipTop">
                  <span className="mealChipName">
                    {food.name} <span className="mutedSmall">({food.code})</span>
                  </span>
                  <span className="pill">{kcal100} kcal / 100g</span>
                </div>
                <div className="mealChipBottom">
                  <span className="muted">{food.group}</span>
                  <span className="muted">
                    P {food.proteinGPer100g ?? 0}g • C {food.carbsGPer100g ?? 0}g • F{' '}
                    {food.fatGPer100g ?? 0}g
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

