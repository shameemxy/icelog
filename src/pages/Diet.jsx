import { useState } from 'react';
import { api } from '../api';
import { Bars, Choice, Dial, Note, Pill, Plain, Round, TickInput } from '../ui';
import { GOALS, KEYS, clock, dayDate, dayKey, lastDays, longDay, newId, number, onDay, savedAt, shortDay, sum, useStored, weekday } from '../lib/log';

const TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Pre-Workout', 'Post-Workout'];
const guess = () => {
  const hour = new Date().getHours();
  return hour < 11 ? 'Breakfast' : hour < 16 ? 'Lunch' : hour < 19 ? 'Snack' : 'Dinner';
};
const EMPTY = { details: '', calories: 0, protein: 0, ai: null };

export default function Diet() {
  const today = dayKey();
  const [view, setView] = useState('Today');
  const [meals, setMeals] = useStored(KEYS.meals, []);
  const [goal, setGoal] = useStored(KEYS.calorieGoal, GOALS.calories);
  const [proteinGoal] = useStored(KEYS.proteinGoal, GOALS.protein);
  const [editGoal, setEditGoal] = useState(false);
  const [type, setType] = useState(guess);
  const [draft, setDraft] = useState(EMPTY);
  const [state, setState] = useState('idle'); // idle | analyzing | estimated | saved
  const [error, setError] = useState('');

  const todayMeals = onDay(meals, today);
  const calories = sum(todayMeals, 'calories');
  const protein = sum(todayMeals, 'protein');
  const change = (patch) => { setDraft((old) => ({ ...old, ...patch })); setError(''); if (state === 'saved') setState('idle'); };

  const estimate = async () => {
    if (!draft.details.trim()) return setError('Write what you ate first.');
    setState('analyzing');
    setError('');
    try {
      const data = await api('/api/ai', { method: 'POST', body: { task: 'meal', details: draft.details } });
      setDraft((old) => ({ ...old, calories: data.calories, protein: data.protein, ai: { calories: data.calories, protein: data.protein } }));
      setState('estimated');
    } catch (failure) {
      setState('idle');
      setError(`${failure.message} You can still set the numbers yourself.`);
    }
  };

  const save = () => {
    if (!draft.details.trim()) return setError('Write what you ate first.');
    const untouched = draft.ai && draft.ai.calories === draft.calories && draft.ai.protein === draft.protein;
    setMeals([...meals, {
      id: newId(), date: today, type, details: draft.details.trim(),
      calories: Number(draft.calories) || 0, protein: Number(draft.protein) || 0, ...(untouched && { ai: true }),
    }]);
    setDraft(EMPTY);
    setState('saved');
  };

  const remove = (id) => setMeals(meals.filter((meal) => meal.id !== id));

  return (
    <div className="flex flex-1 flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-4 px-2 pt-1 pb-1">
        <h1 className="text-[40px] leading-none tracking-[-0.045em]">Food</h1>
        <Choice label="View" options={['Today', 'History']} value={view} onChange={setView} />
      </header>

      {view === 'History' ? <History meals={meals} goal={Number(goal)} /> : (
        <div className="grid flex-1 gap-3 lg:grid-cols-[minmax(0,1.32fr)_minmax(0,1fr)] lg:gap-6">
          <section aria-label="Log a meal" className="glow glow-bloom flex flex-col justify-between gap-5 p-5 sm:p-7">
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3 text-[#23051c]">
                <h2 className="text-[20px] tracking-tight sm:text-[24px]">What did you eat?</h2>
                <select aria-label="Meal" value={type} onChange={(e) => setType(e.target.value)}
                  className="press min-h-11 rounded-full bg-black/70 px-4 text-[15px] text-white">
                  {TYPES.map((name) => <option key={name} className="bg-black">{name}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input aria-label="What you ate" maxLength={300} placeholder="2 rotis, dal tadka and a bowl of curd" value={draft.details}
                  onChange={(e) => change({ details: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && estimate()}
                  className="field flex-1 bg-black/72! placeholder:text-white/70!" />
                <Pill tone="ink" icon={state === 'estimated' ? 'check' : 'right'} busy={state === 'analyzing'} onClick={estimate}>
                  {state === 'analyzing' ? 'Estimating' : 'Estimate'}
                </Pill>
              </div>
              {error && <p role="alert" className="pop-in w-fit rounded-full bg-black/80 px-4 py-2 text-[15px] text-coral">{error}</p>}
            </div>

            <div className="mx-auto w-full max-w-[460px] text-center" aria-live="polite">
              {state === 'analyzing' ? <Scanning /> : (
                <>
                  <p key={draft.calories} className="dots text-[112px] sm:text-[140px]">{draft.calories}</p>
                  <p className="mt-2 text-[19px]">kcal</p>
                  <TickInput label="Calories" unit="kcal" min={0} max={1500} step={5} value={Math.min(draft.calories, 1500)} onChange={(value) => change({ calories: value })} />
                </>
              )}
            </div>

            <div className="flex flex-wrap items-end justify-between gap-5">
              <div className="min-w-56 flex-1 rounded-[26px] bg-black/72 px-5 pt-4 pb-3 sm:max-w-80">
                <p className="flex items-baseline justify-between text-[15px]">Protein <span><span className="dots text-[32px]">{draft.protein}</span> g</span></p>
                <TickInput label="Protein" unit="g" min={0} max={100} value={Math.min(draft.protein, 100)} onChange={(value) => change({ protein: value })} />
              </div>
              <Pill tone="glass" className="bg-black/80! hover:bg-black!" icon={state === 'saved' ? 'check' : 'plus'} disabled={state === 'analyzing' || (!draft.details.trim() && state !== 'saved')} onClick={save}>
                {state === 'saved' ? 'Saved' : 'Save meal'}
              </Pill>
            </div>
          </section>

          <section aria-label="Today so far" className="flex flex-col">
            <div className="grid grid-cols-[132px_1fr] items-center gap-5 px-2 sm:grid-cols-[164px_1fr]">
              <Dial count={56} share={calories / goal} label={`${calories} of ${goal} calories`}>
                <span className="dots text-[27px] sm:text-[34px]">{number(calories)}</span>
                <span className="mt-1 text-[13px] text-mute">kcal</span>
              </Dial>
              <div className="flex flex-col gap-3">
                {editGoal ? (
                  <input type="number" autoFocus defaultValue={goal} aria-label="Daily calorie goal" className="field max-w-40"
                    onBlur={(e) => { if (Number(e.target.value) > 0) setGoal(Math.round(Number(e.target.value))); setEditGoal(false); }}
                    onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
                ) : (
                  <p className="text-[17px]">{calories > goal ? `${number(calories - goal)} kcal over your goal` : `${number(goal - calories)} kcal left today`}
                    <button type="button" onClick={() => setEditGoal(true)} className="mt-1 block min-h-8 text-[15px] text-mute underline decoration-white/35 underline-offset-4 hover:text-white">Goal {number(Number(goal))} kcal, change</button>
                  </p>
                )}
                <p className="text-[15px] text-mute">Protein <span className="text-ink">{protein}</span> of {proteinGoal} g</p>
              </div>
            </div>

            <h2 className="mt-6 px-2 text-[17px]">Today</h2>
            {todayMeals.length === 0
              ? <p className="mt-3 rounded-[26px] bg-key px-5 py-6 text-[15px] text-mute">Nothing logged yet. Write your first meal and it shows up here.</p>
              : <ul className="mt-1 divide-y divide-line px-2">{todayMeals.map((meal) => <Meal key={meal.id} meal={meal} onRemove={remove} />)}</ul>}
          </section>
        </div>
      )}
    </div>
  );
}

function Meal({ meal, onRemove }) {
  return (
    <li className="pop-in grid grid-cols-[1fr_auto] items-center gap-x-4 py-3.5">
      <div className="min-w-0">
        <p className="text-[16px] leading-snug">{meal.details}</p>
        <p className="mt-1 text-sm text-mute">{meal.type}, {clock(savedAt(meal))}{meal.ai && ', estimated by AI'}</p>
      </div>
      <div className="flex items-center gap-3">
        <p className="text-right"><span className="dots block text-[26px]">{meal.calories}</span><span className="text-sm text-mute">{meal.protein} g protein</span></p>
        {onRemove && <Round icon="close" size={36} label={`Remove ${meal.details}`} className="bg-transparent! text-faint! hover:text-white!" onClick={() => onRemove(meal.id)} />}
      </div>
    </li>
  );
}

function Scanning() {
  return (
    <div className="py-6">
      <p className="text-[24px] tracking-tight">Reading your meal</p>
      <div className="relative mx-auto mt-8 h-14 w-[280px]" aria-hidden="true">
        {Array.from({ length: 29 }, (_, i) => <span key={i} className="absolute bottom-0 w-px bg-white/55" style={{ left: i * 10, height: i % 5 === 0 ? 34 : 22 }} />)}
        <span className="scan-line absolute top-0 left-0 h-14 w-0.5 bg-signal" style={{ '--travel': 279 }} />
      </div>
    </div>
  );
}

function History({ meals, goal }) {
  const days = lastDays(14);
  const [day, setDay] = useState(null);
  const [type, setType] = useState('All');
  const used = ['All', ...TYPES.filter((name) => meals.some((meal) => meal.type === name))];
  const kept = meals.filter((meal) => (type === 'All' || meal.type === type) && (!day || meal.date === day));
  const dates = [...new Set(kept.map((meal) => meal.date))].sort().reverse();

  if (!meals.length) return <p className="mx-2 rounded-[26px] bg-key px-5 py-6 text-[15px] text-mute">No meals yet. Log one under Today and it stays here.</p>;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)] lg:gap-10">
      <aside className="flex flex-col gap-4 lg:sticky lg:top-4 lg:self-start">
        <div className="glow glow-cobalt p-5 sm:p-6">
          <h2 className="mb-2 text-[17px]">Calories, last 14 days</h2>
          <Bars label="Calories per day" unit="kcal" goal={goal} height={220} value={day ?? undefined} onPick={(key) => setDay(key === day ? null : key)}
            days={days.map((key) => ({ key, name: shortDay(key), letter: weekday(dayDate(key)).charAt(0), value: sum(onDay(meals, key), 'calories') }))} />
        </div>
        <Choice label="Meal type" options={used} value={type} onChange={setType} />
        {day && <Plain className="w-fit" onClick={() => setDay(null)}>Show every day</Plain>}
      </aside>
      <div className="flex flex-col gap-7">
        {dates.length === 0 && <Note>No {type.toLowerCase()} on that day.</Note>}
        {dates.map((date) => {
          const list = onDay(kept, date);
          const total = sum(list, 'calories');
          return (
            <section key={date} aria-label={longDay(date)}>
              <header className="grid grid-cols-[1fr_auto] items-end gap-4 border-b border-line px-2 pb-2">
                <h2 className="text-[19px] tracking-tight">{longDay(date)}</h2>
                <p className="text-[15px] text-mute"><span className="dots text-[30px] text-ink">{number(total)}</span> kcal, {sum(list, 'protein')} g protein</p>
              </header>
              <ul className="divide-y divide-line px-2">{list.map((meal) => <Meal key={meal.id} meal={meal} />)}</ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
