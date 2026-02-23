import React, { useMemo, useState } from 'react';

function isoDate(d = new Date()) {
  return d.toISOString().slice(0, 10);
}

function lastNDates(n, endDate = new Date()) {
  const dates = [];
  const end = new Date(endDate);
  end.setHours(0, 0, 0, 0);

  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(end);
    d.setDate(end.getDate() - i);
    dates.push(isoDate(d));
  }
  return dates;
}

function sumMeals(meals = []) {
  return meals.reduce(
    (acc, m) => {
      acc.calories += m?.macros?.calories || 0;
      acc.protein += m?.macros?.protein || 0;
      acc.carbs += m?.macros?.carbs || 0;
      acc.fats += m?.macros?.fats || 0;
      return acc;
    },
    { calories: 0, protein: 0, carbs: 0, fats: 0 }
  );
}

function formatDelta(n) {
  if (!Number.isFinite(n)) return '—';
  if (n === 0) return '0';
  return n > 0 ? `+${n}` : `${n}`;
}

function clampNumber(n, { min = 0, max = 100000 } = {}) {
  const v = Number.isFinite(n) ? n : Number(n);
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function normalizeNumber(value) {
  const v = String(value ?? '').trim();
  if (!v) return 0;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function onTrackMessage({ totalCalories, goalCalories, mode }) {
  if (!goalCalories) return { tone: 'neutral', text: 'Set a calorie target to see on-track insights.' };

  const diff = totalCalories - goalCalories;
  const abs = Math.abs(diff);
  const within = abs <= 150;

  if (within) {
    return { tone: 'good', text: `On track: within 150 kcal of your target (${formatDelta(diff)} kcal).` };
  }

  if (mode === 'Cut') {
    return diff <= 0
      ? { tone: 'good', text: `Good cut day: ${Math.abs(diff)} kcal under target.` }
      : { tone: 'warn', text: `Over target by ${diff} kcal. Consider a lighter dinner or extra steps.` };
  }
  if (mode === 'Bulk') {
    return diff >= 0
      ? { tone: 'good', text: `On a surplus: ${diff} kcal over target (fine for bulking).` }
      : { tone: 'warn', text: `${Math.abs(diff)} kcal under target. Add a carb + protein snack.` };
  }

  return diff <= 0
    ? { tone: 'good', text: `${Math.abs(diff)} kcal under target.` }
    : { tone: 'warn', text: `Over target by ${diff} kcal.` };
}

export default function Summary({
  mealsToday,
  goals,
  onUpdateGoals,
  weeklyMetrics,
  onUpsertWeeklyMetric,
  weighIns,
  onAddWeighIn,
  onClearAllData,
}) {
  const totals = useMemo(() => sumMeals(mealsToday), [mealsToday]);

  const goalCalories = goals?.calorieTarget || 0;
  const goalProtein = goals?.proteinTarget || 0;
  const mode = goals?.mode || 'Maintain';

  const track = useMemo(
    () => onTrackMessage({ totalCalories: totals.calories, goalCalories, mode }),
    [totals.calories, goalCalories, mode]
  );

  const [draft, setDraft] = useState(() => ({
    calorieTarget: String(goals?.calorieTarget ?? 2400),
    proteinTarget: String(goals?.proteinTarget ?? 140),
    weightGoal: String(goals?.weightGoal ?? 70),
    mode: goals?.mode ?? 'Maintain',
    routine: goals?.routine ?? 'Run • Strength • Mobility',
  }));

  const [metricsDate, setMetricsDate] = useState(isoDate());
  const [metricsWeight, setMetricsWeight] = useState('');
  const [metricsRunKm, setMetricsRunKm] = useState('');
  const [metricsSteps, setMetricsSteps] = useState('');

  const [weighInWeight, setWeighInWeight] = useState('');
  const [weighInDate, setWeighInDate] = useState(isoDate());

  const last7 = useMemo(() => lastNDates(7), []);
  const metricsByDate = useMemo(() => {
    const map = new Map();
    (weeklyMetrics || []).forEach(m => {
      if (m?.date) map.set(m.date, m);
    });
    return map;
  }, [weeklyMetrics]);

  const weekAgg = useMemo(() => {
    const week = last7.map(d => metricsByDate.get(d)).filter(Boolean);
    const avgSteps =
      week.length > 0
        ? Math.round(week.reduce((acc, m) => acc + (m.steps || 0), 0) / week.length)
        : 0;
    const totalRunKm = Math.round(week.reduce((acc, m) => acc + (m.runKm || 0), 0) * 10) / 10;
    const weights = week.map(m => m.weightKg).filter(w => Number.isFinite(w));
    const startW = weights.length ? weights[0] : null;
    const endW = weights.length ? weights[weights.length - 1] : null;
    const deltaW =
      startW != null && endW != null ? Math.round((endW - startW) * 10) / 10 : null;
    return { avgSteps, totalRunKm, startW, endW, deltaW };
  }, [last7, metricsByDate]);

  const latestWeighIn = useMemo(() => {
    const sorted = (weighIns || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    return sorted[0] || null;
  }, [weighIns]);

  const prevWeighIn = useMemo(() => {
    const sorted = (weighIns || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    return sorted[1] || null;
  }, [weighIns]);

  const weighInDelta = useMemo(() => {
    if (!latestWeighIn || !prevWeighIn) return null;
    const d = Math.round((latestWeighIn.weightKg - prevWeighIn.weightKg) * 10) / 10;
    return d;
  }, [latestWeighIn, prevWeighIn]);

  function saveGoals(e) {
    e.preventDefault();
    onUpdateGoals?.({
      calorieTarget: clampNumber(normalizeNumber(draft.calorieTarget), { min: 0, max: 12000 }),
      proteinTarget: clampNumber(normalizeNumber(draft.proteinTarget), { min: 0, max: 600 }),
      weightGoal: clampNumber(normalizeNumber(draft.weightGoal), { min: 0, max: 500 }),
      mode: draft.mode,
      routine: String(draft.routine || '').trim(),
    });
  }

  function saveMetrics(e) {
    e.preventDefault();
    const entry = {
      date: metricsDate,
      weightKg: normalizeNumber(metricsWeight) ? clampNumber(normalizeNumber(metricsWeight), { min: 0, max: 500 }) : null,
      runKm: clampNumber(normalizeNumber(metricsRunKm), { min: 0, max: 300 }),
      steps: Math.round(clampNumber(normalizeNumber(metricsSteps), { min: 0, max: 200000 })),
    };
    onUpsertWeeklyMetric?.(entry);
    setMetricsWeight('');
    setMetricsRunKm('');
    setMetricsSteps('');
  }

  function addWeighIn(e) {
    e.preventDefault();
    const w = clampNumber(normalizeNumber(weighInWeight), { min: 0, max: 500 });
    if (!w) return;
    onAddWeighIn?.({ id: `${Date.now()}-${Math.random().toString(16).slice(2)}`, date: weighInDate, weightKg: w });
    setWeighInWeight('');
  }

  const mealsContribution = useMemo(() => {
    const base = mealsToday || [];
    const byCalories = base.slice().sort((a, b) => (b.macros?.calories || 0) - (a.macros?.calories || 0));
    return byCalories.slice(0, 5);
  }, [mealsToday]);

  return (
    <div className="stack">
      <div className="card">
        <div className="cardHeader">
          <div>
            <div className="cardTitle">Daily summary</div>
            <div className="muted">Totals for today and how you’re tracking vs goals.</div>
          </div>
          <button type="button" className="dangerBtn" onClick={onClearAllData}>
            Clear all local data
          </button>
        </div>

        <div className="kpiRow">
          <div className="kpi">
            <div className="kpiLabel">Calories</div>
            <div className="kpiValue">{totals.calories}</div>
            <div className="mutedSmall">{goalCalories ? `Target: ${goalCalories}` : 'No target set'}</div>
          </div>
          <div className="kpi">
            <div className="kpiLabel">Protein</div>
            <div className="kpiValue">{totals.protein}g</div>
            <div className="mutedSmall">{goalProtein ? `Target: ${goalProtein}g` : 'No target set'}</div>
          </div>
          <div className="kpi">
            <div className="kpiLabel">Carbs</div>
            <div className="kpiValue">{totals.carbs}g</div>
            <div className="mutedSmall">Fuel for training</div>
          </div>
          <div className="kpi">
            <div className="kpiLabel">Fats</div>
            <div className="kpiValue">{totals.fats}g</div>
            <div className="mutedSmall">Oil level impacts this</div>
          </div>
        </div>

        <div className={track.tone === 'good' ? 'callout calloutGood' : track.tone === 'warn' ? 'callout calloutWarn' : 'callout'}>
          <div className="strong">Caloric balance</div>
          <div className="muted">{track.text}</div>
        </div>

        <div className="split">
          <div className="card subtle">
            <div className="cardTitle">Meal → goal insights</div>
            <div className="mutedSmall">
              Biggest calorie contributors today (helps you tweak portions and oil level).
            </div>
            {mealsContribution.length ? (
              <div className="miniList">
                {mealsContribution.map(m => {
                  const c = m.macros?.calories || 0;
                  const pct = goalCalories ? Math.round((c / goalCalories) * 100) : null;
                  return (
                    <div key={m.id} className="miniRow">
                      <div className="miniRowLeft">
                        <div className="strong">{m.mealName}</div>
                        <div className="mutedSmall">{m.portionSize}</div>
                      </div>
                      <div className="miniRowRight">
                        <span className="pill">{c} kcal</span>
                        {pct != null ? <span className="mutedSmall">{pct}% of target</span> : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty">Log meals to see insights.</div>
            )}
          </div>

          <div className="card subtle">
            <div className="cardTitle">Goals</div>
            <div className="mutedSmall">Saved locally. Update anytime.</div>
            <form className="stack" onSubmit={saveGoals}>
              <div className="row2">
                <label className="field">
                  <span className="label">Mode</span>
                  <select
                    value={draft.mode}
                    onChange={e => setDraft(s => ({ ...s, mode: e.target.value }))}
                  >
                    <option>Cut</option>
                    <option>Maintain</option>
                    <option>Bulk</option>
                  </select>
                </label>
                <label className="field">
                  <span className="label">Weight goal (kg)</span>
                  <input
                    inputMode="decimal"
                    value={draft.weightGoal}
                    onChange={e => setDraft(s => ({ ...s, weightGoal: e.target.value }))}
                  />
                </label>
              </div>

              <div className="row2">
                <label className="field">
                  <span className="label">Daily calorie target</span>
                  <input
                    inputMode="numeric"
                    value={draft.calorieTarget}
                    onChange={e => setDraft(s => ({ ...s, calorieTarget: e.target.value }))}
                  />
                </label>
                <label className="field">
                  <span className="label">Daily protein target (g)</span>
                  <input
                    inputMode="numeric"
                    value={draft.proteinTarget}
                    onChange={e => setDraft(s => ({ ...s, proteinTarget: e.target.value }))}
                  />
                </label>
              </div>

              <label className="field">
                <span className="label">Workout routine</span>
                <input
                  value={draft.routine}
                  onChange={e => setDraft(s => ({ ...s, routine: e.target.value }))}
                  placeholder="e.g., Mon: Run • Tue: Lower • Wed: Easy steps..."
                />
              </label>

              <button type="submit" className="primaryBtn">
                Save goals
              </button>
            </form>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="cardHeader">
          <div>
            <div className="cardTitle">Weekly progress tracker</div>
            <div className="muted">Track weight, running distance, and steps over the last 7 days.</div>
          </div>
        </div>

        <div className="kpiRow">
          <div className="kpi">
            <div className="kpiLabel">Avg steps (7d)</div>
            <div className="kpiValue">{weekAgg.avgSteps}</div>
            <div className="mutedSmall">Consistency wins</div>
          </div>
          <div className="kpi">
            <div className="kpiLabel">Run distance (7d)</div>
            <div className="kpiValue">{weekAgg.totalRunKm} km</div>
            <div className="mutedSmall">Total</div>
          </div>
          <div className="kpi">
            <div className="kpiLabel">Weight change (7d)</div>
            <div className="kpiValue">{weekAgg.deltaW != null ? `${formatDelta(weekAgg.deltaW)} kg` : '—'}</div>
            <div className="mutedSmall">
              {weekAgg.startW != null && weekAgg.endW != null ? `${weekAgg.startW} → ${weekAgg.endW} kg` : 'Log weights to see trend'}
            </div>
          </div>
          <div className="kpi">
            <div className="kpiLabel">Workout routine</div>
            <div className="kpiValue kpiValueSmall">{goals?.routine || '—'}</div>
            <div className="mutedSmall">Your plan</div>
          </div>
        </div>

        <div className="split">
          <div className="card subtle">
            <div className="cardTitle">Add / update a day</div>
            <div className="mutedSmall">This will overwrite the same date if it exists.</div>
            <form className="stack" onSubmit={saveMetrics}>
              <label className="field">
                <span className="label">Date</span>
                <input type="date" value={metricsDate} onChange={e => setMetricsDate(e.target.value)} />
              </label>
              <div className="row3">
                <label className="field">
                  <span className="label">Weight (kg)</span>
                  <input
                    inputMode="decimal"
                    value={metricsWeight}
                    onChange={e => setMetricsWeight(e.target.value)}
                    placeholder="optional"
                  />
                </label>
                <label className="field">
                  <span className="label">Run (km)</span>
                  <input
                    inputMode="decimal"
                    value={metricsRunKm}
                    onChange={e => setMetricsRunKm(e.target.value)}
                    placeholder="0"
                  />
                </label>
                <label className="field">
                  <span className="label">Steps</span>
                  <input
                    inputMode="numeric"
                    value={metricsSteps}
                    onChange={e => setMetricsSteps(e.target.value)}
                    placeholder="0"
                  />
                </label>
              </div>
              <button type="submit" className="primaryBtn">
                Save day
              </button>
            </form>
          </div>

          <div className="card subtle">
            <div className="cardTitle">Last 7 days</div>
            <div className="table">
              <div className="tableHead">
                <div>Date</div>
                <div className="right">Weight</div>
                <div className="right">Run</div>
                <div className="right">Steps</div>
              </div>
              {last7.map(d => {
                const m = metricsByDate.get(d);
                return (
                  <div key={d} className="tableRow">
                    <div>{d}</div>
                    <div className="right">{m?.weightKg != null ? `${m.weightKg} kg` : '—'}</div>
                    <div className="right">{m?.runKm != null ? `${m.runKm} km` : '—'}</div>
                    <div className="right">{m?.steps != null ? m.steps : '—'}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="cardHeader">
          <div>
            <div className="cardTitle">Weekly weigh-ins</div>
            <div className="muted">Track weight over time (saved locally).</div>
          </div>
        </div>

        <div className="split">
          <div className="card subtle">
            <div className="cardTitle">Add weigh-in</div>
            <form className="stack" onSubmit={addWeighIn}>
              <div className="row2">
                <label className="field">
                  <span className="label">Date</span>
                  <input type="date" value={weighInDate} onChange={e => setWeighInDate(e.target.value)} />
                </label>
                <label className="field">
                  <span className="label">Weight (kg)</span>
                  <input
                    inputMode="decimal"
                    value={weighInWeight}
                    onChange={e => setWeighInWeight(e.target.value)}
                    placeholder="e.g., 72.4"
                  />
                </label>
              </div>
              <button type="submit" className="primaryBtn">
                Add weigh-in
              </button>
            </form>
          </div>

          <div className="card subtle">
            <div className="cardTitle">Trend</div>
            {latestWeighIn ? (
              <div className="stack">
                <div className="callout">
                  <div className="strong">
                    Latest: {latestWeighIn.weightKg} kg ({latestWeighIn.date})
                  </div>
                  <div className="muted">
                    {weighInDelta != null
                      ? `Change since previous: ${formatDelta(weighInDelta)} kg`
                      : 'Add at least two weigh-ins to see change.'}
                  </div>
                </div>

                {(weighIns || []).length ? (
                  <div className="miniList">
                    {(weighIns || [])
                      .slice()
                      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
                      .slice(0, 8)
                      .map(w => (
                        <div key={w.id} className="miniRow">
                          <div className="miniRowLeft">{w.date}</div>
                          <div className="miniRowRight">
                            <span className="pill">{w.weightKg} kg</span>
                          </div>
                        </div>
                      ))}
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="empty">No weigh-ins yet.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

