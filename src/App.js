import './App.css';
import React, { useEffect, useMemo, useState } from 'react';
import MealLog from './components/MealLog';
import Summary from './components/Summary';

function isoDate(d = new Date()) {
  return d.toISOString().slice(0, 10);
}

function safeJsonParse(value, fallback) {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function useLocalStorageState(key, initialValue) {
  const [state, setState] = useState(() => {
    const raw = localStorage.getItem(key);
    if (raw == null) return initialValue;
    return safeJsonParse(raw, initialValue);
  });

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(state));
  }, [key, state]);

  return [state, setState];
}

function upsertByDate(list, entry) {
  const idx = (list || []).findIndex(x => x?.date === entry.date);
  if (idx === -1) return [...(list || []), entry].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const next = (list || []).slice();
  next[idx] = { ...next[idx], ...entry };
  return next.sort((a, b) => String(a.date).localeCompare(String(b.date)));
}

function App() {
  const today = useMemo(() => isoDate(), []);

  const [meals, setMeals] = useLocalStorageState('desifuel.meals.v1', []);
  const [goals, setGoals] = useLocalStorageState('desifuel.goals.v1', {
    calorieTarget: 2400,
    proteinTarget: 140,
    weightGoal: 70,
    mode: 'Maintain',
    routine: 'Run • Strength • Mobility',
  });
  const [weeklyMetrics, setWeeklyMetrics] = useLocalStorageState('desifuel.weeklyMetrics.v1', []);
  const [weighIns, setWeighIns] = useLocalStorageState('desifuel.weighIns.v1', []);

  const mealsToday = useMemo(() => (meals || []).filter(m => m?.date === today), [meals, today]);

  const [tab, setTab] = useState('log'); // log | summary

  function addMeal(entry) {
    setMeals(prev => [entry, ...(prev || [])]);
    setTab('summary');
  }

  function deleteMeal(id) {
    setMeals(prev => (prev || []).filter(m => m?.id !== id));
  }

  function upsertMetric(entry) {
    setWeeklyMetrics(prev => upsertByDate(prev || [], entry));
  }

  function addWeighIn(entry) {
    setWeighIns(prev => [entry, ...(prev || [])]);
  }

  function clearAll() {
    const ok = window.confirm('This will delete meals, goals, metrics, and weigh-ins from this device. Continue?');
    if (!ok) return;
    setMeals([]);
    setGoals({
      calorieTarget: 2400,
      proteinTarget: 140,
      weightGoal: 70,
      mode: 'Maintain',
      routine: 'Run • Strength • Mobility',
    });
    setWeeklyMetrics([]);
    setWeighIns([]);
  }

  return (
    <div className="appShell">
      <header className="topBar">
        <div className="brand">
          <div className="brandMark">DF</div>
          <div>
            <div className="brandName">DesiFuel</div>
            <div className="mutedSmall">South Asian athlete meal tracking • {today}</div>
          </div>
        </div>
        <div className="topActions">
          <div className="segmented">
            <button
              type="button"
              className={tab === 'log' ? 'segBtn segBtnActive' : 'segBtn'}
              onClick={() => setTab('log')}
            >
              Meal log
            </button>
            <button
              type="button"
              className={tab === 'summary' ? 'segBtn segBtnActive' : 'segBtn'}
              onClick={() => setTab('summary')}
            >
              Summary + goals
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        {tab === 'log' ? (
          <MealLog mealsToday={mealsToday} onAddMeal={addMeal} onDeleteMeal={deleteMeal} />
        ) : (
          <Summary
            mealsToday={mealsToday}
            goals={goals}
            onUpdateGoals={setGoals}
            weeklyMetrics={weeklyMetrics}
            onUpsertWeeklyMetric={upsertMetric}
            weighIns={weighIns}
            onAddWeighIn={addWeighIn}
            onClearAllData={clearAll}
          />
        )}
      </main>

      <footer className="footer">
        <div className="mutedSmall">
          Data stays on your device (local storage). Photos are stored as data URLs—keep them small.
        </div>
      </footer>
    </div>
  );
}

export default App;
