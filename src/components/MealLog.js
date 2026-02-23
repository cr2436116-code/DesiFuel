import React, { useMemo, useState } from 'react';
import MealDatabase, { foodKcalPer100g, getFoodByCode, IFCT_POPULAR_CODES } from './MealDatabase';

function isoDate(d = new Date()) {
  return d.toISOString().slice(0, 10);
}

function oilExtraFatGrams(oilLevel) {
  return oilLevel === 'Low' ? 0 : oilLevel === 'Medium' ? 5 : oilLevel === 'High' ? 10 : 0;
}

function calcFromMacros({ protein, carbs, fats }) {
  const calories = protein * 4 + carbs * 4 + fats * 9;
  return Math.round(calories);
}

function clampNumber(n, { min = 0, max = 100000 } = {}) {
  const v = Number.isFinite(n) ? n : Number(n);
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function normalizeNumberField(value) {
  const v = String(value ?? '').trim();
  if (!v) return 0;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

export default function MealLog({ mealsToday, onAddMeal, onDeleteMeal }) {
  const [mode, setMode] = useState('quick'); // quick | custom

  const [quickSelectedCode, setQuickSelectedCode] = useState(IFCT_POPULAR_CODES[0] || 'A015');
  const [quickGrams, setQuickGrams] = useState('200');
  const [quickOil, setQuickOil] = useState('Medium');

  const [customName, setCustomName] = useState('');
  const [customPortion, setCustomPortion] = useState('1 serving');
  const [customProtein, setCustomProtein] = useState('');
  const [customCarbs, setCustomCarbs] = useState('');
  const [customFats, setCustomFats] = useState('');
  const [customOil, setCustomOil] = useState('Medium');

  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [photoFileName, setPhotoFileName] = useState('');

  const selectedFood = useMemo(() => getFoodByCode(quickSelectedCode), [quickSelectedCode]);

  const quickPreview = useMemo(() => {
    if (!selectedFood) return null;
    const grams = clampNumber(normalizeNumberField(quickGrams), { min: 0, max: 3000 });
    const extraFat = oilExtraFatGrams(quickOil);

    const scale = grams / 100;
    const protein = Math.round((selectedFood.proteinGPer100g || 0) * scale);
    const carbs = Math.round((selectedFood.carbsGPer100g || 0) * scale);
    const fats = Math.round((selectedFood.fatGPer100g || 0) * scale + extraFat);
    const calories = Math.round(foodKcalPer100g(selectedFood) * scale + extraFat * 9);

    return { protein, carbs, fats, calories, grams, extraFat, scale };
  }, [selectedFood, quickGrams, quickOil]);

  const customPreview = useMemo(() => {
    const protein = clampNumber(normalizeNumberField(customProtein), { min: 0, max: 500 });
    const carbs = clampNumber(normalizeNumberField(customCarbs), { min: 0, max: 500 });
    const fatsBase = clampNumber(normalizeNumberField(customFats), { min: 0, max: 500 });
    const extraFat = oilExtraFatGrams(customOil);
    const fats = fatsBase + extraFat;
    const calories = calcFromMacros({ protein, carbs, fats });

    return { protein, carbs, fats, calories, extraFat };
  }, [customProtein, customCarbs, customFats, customOil]);

  function resetPhoto() {
    setPhotoDataUrl('');
    setPhotoFileName('');
  }

  async function onPhotoChosen(file) {
    if (!file) return;
    setPhotoFileName(file.name);

    const reader = new FileReader();
    reader.onload = () => setPhotoDataUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
  }

  function submitQuick(e) {
    e.preventDefault();
    if (!selectedFood || !quickPreview) return;

    const entry = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      date: isoDate(),
      createdAt: new Date().toISOString(),
      source: 'ifct2017',
      mealName: selectedFood.name,
      portionSize: `${quickPreview.grams} g`,
      foodCode: selectedFood.code,
      oilLevel: quickOil,
      macros: {
        calories: quickPreview.calories,
        protein: quickPreview.protein,
        carbs: quickPreview.carbs,
        fats: quickPreview.fats,
      },
      photo: photoDataUrl ? { dataUrl: photoDataUrl, fileName: photoFileName } : null,
    };

    onAddMeal?.(entry);
    resetPhoto();
    setQuickGrams('200');
  }

  function submitCustom(e) {
    e.preventDefault();

    const name = customName.trim();
    if (!name) return;

    const entry = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      date: isoDate(),
      createdAt: new Date().toISOString(),
      source: 'custom',
      mealName: name,
      portionSize: customPortion.trim() || '1 serving',
      oilLevel: customOil,
      macros: {
        calories: customPreview.calories,
        protein: customPreview.protein,
        carbs: customPreview.carbs,
        fats: customPreview.fats,
      },
      photo: photoDataUrl ? { dataUrl: photoDataUrl, fileName: photoFileName } : null,
    };

    onAddMeal?.(entry);
    resetPhoto();
    setCustomName('');
    setCustomPortion('1 serving');
    setCustomProtein('');
    setCustomCarbs('');
    setCustomFats('');
  }

  return (
    <div className="stack">
      <div className="card">
        <div className="cardHeader">
          <div>
            <div className="cardTitle">Log a meal</div>
            <div className="muted">
              Quick log from desi foods or enter macros manually. Oil level adjusts fats.
            </div>
          </div>
          <div className="segmented">
            <button
              type="button"
              className={mode === 'quick' ? 'segBtn segBtnActive' : 'segBtn'}
              onClick={() => setMode('quick')}
            >
              Quick log
            </button>
            <button
              type="button"
              className={mode === 'custom' ? 'segBtn segBtnActive' : 'segBtn'}
              onClick={() => setMode('custom')}
            >
              Custom
            </button>
          </div>
        </div>

        <div className="grid2">
          <div className="stack">
            {mode === 'quick' ? (
              <form onSubmit={submitQuick} className="stack">
                <label className="field">
                  <span className="label">Selected food (IFCT 2017)</span>
                  <input
                    readOnly
                    value={
                      selectedFood
                        ? `${selectedFood.name} (${selectedFood.code})`
                        : 'Pick a food from the IFCT database panel'
                    }
                  />
                </label>

                <div className="row2">
                  <label className="field">
                    <span className="label">Portion (grams)</span>
                    <input
                      inputMode="numeric"
                      value={quickGrams}
                      onChange={e => setQuickGrams(e.target.value)}
                      placeholder="e.g., 200"
                    />
                  </label>
                  <label className="field">
                    <span className="label">Oil level</span>
                    <select value={quickOil} onChange={e => setQuickOil(e.target.value)}>
                      <option>Low</option>
                      <option>Medium</option>
                      <option>High</option>
                    </select>
                  </label>
                </div>

                <div className="row2">
                  <label className="field">
                    <span className="label">Meal photo (optional)</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={e => onPhotoChosen(e.target.files?.[0])}
                    />
                  </label>
                  <div className="field">
                    <span className="label">Preview</span>
                    <div className="previewBox">
                      {photoDataUrl ? (
                        // eslint-disable-next-line jsx-a11y/img-redundant-alt
                        <img className="mealPhoto" src={photoDataUrl} alt="Meal photo preview" />
                      ) : (
                        <div className="muted">No photo</div>
                      )}
                    </div>
                    {photoDataUrl ? (
                      <button type="button" className="linkBtn" onClick={resetPhoto}>
                        Remove photo
                      </button>
                    ) : null}
                  </div>
                </div>

                {quickPreview ? (
                  <div className="insight">
                    <div className="insightTop">
                      <span className="pill pillStrong">{quickPreview.calories} kcal</span>
                      <span className="muted">
                        P {quickPreview.protein}g • C {quickPreview.carbs}g • F {quickPreview.fats}g
                      </span>
                    </div>
                    <div className="mutedSmall">
                      {selectedFood
                        ? `IFCT per-100g values scaled to ${quickPreview.grams}g. Oil adds +${quickPreview.extraFat}g fat (${quickOil}).`
                        : `Oil adds +${quickPreview.extraFat}g fat (${quickOil}).`}
                    </div>
                  </div>
                ) : null}

                <button type="submit" className="primaryBtn">
                  Add meal
                </button>
              </form>
            ) : (
              <form onSubmit={submitCustom} className="stack">
                <label className="field">
                  <span className="label">Meal name</span>
                  <input
                    value={customName}
                    onChange={e => setCustomName(e.target.value)}
                    placeholder="e.g., Dal + Roti"
                  />
                </label>

                <label className="field">
                  <span className="label">Portion size</span>
                  <input
                    value={customPortion}
                    onChange={e => setCustomPortion(e.target.value)}
                    placeholder="e.g., 1 bowl + 2 rotis"
                  />
                </label>

                <div className="row2">
                  <label className="field">
                    <span className="label">Protein (g)</span>
                    <input
                      inputMode="numeric"
                      value={customProtein}
                      onChange={e => setCustomProtein(e.target.value)}
                      placeholder="e.g., 30"
                    />
                  </label>
                  <label className="field">
                    <span className="label">Oil level</span>
                    <select value={customOil} onChange={e => setCustomOil(e.target.value)}>
                      <option>Low</option>
                      <option>Medium</option>
                      <option>High</option>
                    </select>
                  </label>
                </div>

                <div className="row2">
                  <label className="field">
                    <span className="label">Carbs (g)</span>
                    <input
                      inputMode="numeric"
                      value={customCarbs}
                      onChange={e => setCustomCarbs(e.target.value)}
                      placeholder="e.g., 60"
                    />
                  </label>
                  <label className="field">
                    <span className="label">Fats (g)</span>
                    <input
                      inputMode="numeric"
                      value={customFats}
                      onChange={e => setCustomFats(e.target.value)}
                      placeholder="e.g., 15"
                    />
                  </label>
                </div>

                <div className="row2">
                  <label className="field">
                    <span className="label">Meal photo (optional)</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={e => onPhotoChosen(e.target.files?.[0])}
                    />
                  </label>
                  <div className="field">
                    <span className="label">Preview</span>
                    <div className="previewBox">
                      {photoDataUrl ? (
                        // eslint-disable-next-line jsx-a11y/img-redundant-alt
                        <img className="mealPhoto" src={photoDataUrl} alt="Meal photo preview" />
                      ) : (
                        <div className="muted">No photo</div>
                      )}
                    </div>
                    {photoDataUrl ? (
                      <button type="button" className="linkBtn" onClick={resetPhoto}>
                        Remove photo
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="insight">
                  <div className="insightTop">
                    <span className="pill pillStrong">{customPreview.calories} kcal</span>
                    <span className="muted">
                      P {customPreview.protein}g • C {customPreview.carbs}g • F {customPreview.fats}
                      g
                    </span>
                  </div>
                  <div className="mutedSmall">
                    {`Calories use 4/4/9 macro math. Oil adds +${customPreview.extraFat}g fat (${customOil}).`}
                  </div>
                </div>

                <button type="submit" className="primaryBtn">
                  Add meal
                </button>
              </form>
            )}
          </div>

          <div className="stack">
            {mode === 'quick' ? (
              <MealDatabase
                selectedCode={quickSelectedCode}
                onSelectFood={food => setQuickSelectedCode(food.code)}
              />
            ) : (
              <div className="card subtle">
                <div className="cardTitle">Tip</div>
                <div className="muted">
                  Use “Quick log” to pick foods from IFCT 2017 (official Indian food composition
                  data) and log by grams. Use “Custom” for composite dishes or restaurant meals.
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="cardHeader">
          <div>
            <div className="cardTitle">Today’s meals</div>
            <div className="muted">Saved locally on this device.</div>
          </div>
        </div>

        {mealsToday?.length ? (
          <div className="mealList">
            {mealsToday.map(m => (
              <div key={m.id} className="mealRow">
                <div className="mealRowLeft">
                  <div className="mealRowTitle">
                    <span className="strong">{m.mealName}</span>
                    <span className="muted">• {m.portionSize}</span>
                  </div>
                  <div className="mutedSmall">
                    {m.oilLevel ? `Oil: ${m.oilLevel} • ` : ''}
                    {m.macros.calories} kcal — P {m.macros.protein}g • C {m.macros.carbs}g • F{' '}
                    {m.macros.fats}g
                  </div>
                </div>
                <div className="mealRowRight">
                  {m.photo?.dataUrl ? (
                    // eslint-disable-next-line jsx-a11y/img-redundant-alt
                    <img className="mealThumb" src={m.photo.dataUrl} alt="Meal photo" />
                  ) : null}
                  <button type="button" className="dangerBtn" onClick={() => onDeleteMeal?.(m.id)}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty">No meals logged yet today.</div>
        )}
      </div>
    </div>
  );
}

