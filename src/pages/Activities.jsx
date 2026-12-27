import { useState } from 'react';
import { Bars, Choice, Labelled, Line, Pill, Plain, Round, Sheet } from '../ui';
import { GOALS, KEYS, dayDate, dayKey, hoursBetween, lastDays, mean, newId, number, onDay, read, savedAt, shortDay, sum, useStored, weekday } from '../lib/log';

const RANGES = { '7 days': 7, '14 days': 14 };
const TITLES = { weight: 'Weight', movement: 'Movement', sleep: 'Sleep', water: 'Water' };

export default function Activities() {
  const [range, setRange] = useState('14 days');
  const [open, setOpen] = useState(null); // weight | movement | sleep | water
  const [weights, setWeights] = useStored(KEYS.weight, []);
  const [movement, setMovement] = useStored(KEYS.movement, []);
  const [sleep, setSleep] = useStored(KEYS.sleep, []);
  const [water, setWater] = useStored(KEYS.water, []);
  const meals = read(KEYS.meals, []);

  const keys = lastDays(RANGES[range]);
  const series = (entries, field, scale = 1) => keys.map((key) => ({
    key, name: shortDay(key), letter: weekday(dayDate(key)).charAt(0), value: sum(onDay(entries, key), field) / scale,
  }));
  const calories = series(meals, 'calories');
  const protein = series(meals, 'protein');
  const goal = Number(read(KEYS.calorieGoal, GOALS.calories));
  const proteinGoal = Number(read(KEYS.proteinGoal, GOALS.protein));
  const waterGoal = Number(read(KEYS.waterGoal, GOALS.water)) / 1000;
  const inGoal = calories.filter((d) => d.value > 0 && Math.abs(d.value - goal) <= goal * 0.1).length;
  const line = [...weights].slice(0, RANGES[range]).reverse();

  const panel = (title, look, chart, onLog) => (
    <section aria-label={title} className={`glow ${look} flex flex-col gap-4 p-5 sm:p-6`}>
      <header className="flex min-h-11 items-center justify-between gap-3">
        <h2 className="text-[19px] tracking-tight">{title}</h2>
        {onLog && <Round icon="plus" label={`Log ${title.toLowerCase()}`} className="bg-white! text-black! hover:bg-white/90!" onClick={onLog} />}
      </header>
      <div className="mt-auto">{chart}</div>
    </section>
  );

  return (
    <div className="flex flex-1 flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-4 px-2 pt-1 pb-1">
        <h1 className="text-[40px] leading-none tracking-[-0.045em]">Trends</h1>
        <Choice label="Range" options={Object.keys(RANGES)} value={range} onChange={setRange} />
      </header>

      <div className="grid flex-1 gap-2 md:grid-cols-2 lg:grid-cols-6">
        <section aria-label="Calories" className="glow glow-dusk grid gap-6 p-5 sm:p-6 md:col-span-2 lg:col-span-4 lg:grid-cols-[200px_1fr] lg:items-end">
          <div className="flex h-full flex-col justify-between gap-6">
            <h2 className="text-[19px] tracking-tight">Calories</h2>
            <div>
              <p className="dots text-[60px]">{number(mean(calories.map((d) => d.value)))}</p>
              <p className="mt-3 text-[15px]">kcal a day on average</p>
              <p className="mt-1 text-[15px] text-white/85">{inGoal} of {keys.length} days within 10% of your goal</p>
            </div>
          </div>
          <Bars label="Calories per day" unit="kcal" goal={goal} height={132} days={calories} />
        </section>
        <div className="contents lg:[&>section]:col-span-2">
          {panel('Protein', 'glow-sage', <Bars label="Protein per day" unit="g" goal={proteinGoal} height={122} days={protein} />)}
          {panel('Sleep', 'glow-cobalt', <Bars label="Hours of sleep per night" unit="h" goal={GOALS.sleep} height={92} days={series(sleep, 'duration')} format={(v) => Number(v).toFixed(1).replace('.0', '')} />, () => setOpen('sleep'))}
          {panel('Water', 'glow-orchid', <Bars label="Water per day" unit="L" goal={waterGoal} height={92} days={series(water, 'ml', 1000)} format={(v) => Number(v).toFixed(1).replace('.0', '')} />, () => setOpen('water'))}
          {panel('Movement', 'glow-ember', <Bars label="Minutes moved per day" unit="min" goal={GOALS.movement} height={92} days={series(movement, 'duration')} />, () => setOpen('movement'))}
        </div>
        <section aria-label="Weight" className="glow glow-coal grid items-end gap-6 p-5 sm:p-6 md:col-span-2 lg:col-span-6 lg:grid-cols-[200px_1fr_auto]">
          <div>
            <h2 className="text-[19px] tracking-tight">Weight</h2>
            <p className="mt-5"><span className="dots text-[52px]">{weights[0]?.value ?? '--'}</span> kg</p>
          </div>
          <Line label="Weight by day" unit="kg" height={92} points={line.map((entry) => ({ value: Number(entry.value), name: shortDay(dayKey(new Date(entry.date))) }))} />
          <Pill onClick={() => setOpen('weight')}>Log weight</Pill>
        </section>
      </div>

      <Sheet open={Boolean(open)} onClose={() => setOpen(null)} title={TITLES[open] ?? ''}>
        {open === 'weight' && <Weight logs={weights} save={setWeights} />}
        {open === 'movement' && <Movement logs={movement} save={setMovement} />}
        {open === 'sleep' && <Sleep logs={sleep} save={setSleep} />}
        {open === 'water' && <Water logs={water} save={setWater} />}
      </Sheet>
    </div>
  );
}

/** The saved entries under each form, newest first. */
function Entries({ rows, onRemove }) {
  if (!rows.length) return <p className="mt-7 text-[15px] text-mute">Nothing logged yet.</p>;
  return (
    <ul className="mt-7 divide-y divide-line border-t border-line">
      {rows.map((row) => (
        <li key={row.id} className="pop-in grid grid-cols-[1fr_auto_auto] items-center gap-3 py-2.5">
          <span className="min-w-0"><span className="block truncate text-[16px]">{row.title}</span><span className="text-sm text-mute">{row.when}</span></span>
          <span className="text-[15px]"><span className="dots text-[26px]">{row.value}</span> {row.unit}</span>
          <Round icon="close" size={36} label={`Remove ${row.title}`} className="bg-transparent! text-faint! hover:text-white!" onClick={() => onRemove(row.id)} />
        </li>
      ))}
    </ul>
  );
}

function SaveButton({ onSave, disabled, children }) {
  const [saved, setSaved] = useState(false);
  return (
    <Pill tone="ink" className="w-full" icon={saved ? 'check' : 'plus'} disabled={disabled}
      onClick={() => { onSave(); setSaved(true); setTimeout(() => setSaved(false), 1600); }}>{saved ? 'Saved' : children}</Pill>
  );
}

function Stepper({ value, unit, step, min = 0, fixed = 0, label, onChange }) {
  const to = (next) => onChange(Math.max(min, Number(Number(next).toFixed(fixed))));
  return (
    <div className="flex items-center justify-between rounded-[30px] bg-key p-2.5">
      <Round icon="minus" label={`Less ${label}`} size={52} className="bg-key-up!" onClick={() => to(Number(value) - step)} />
      <span className="flex items-baseline gap-1.5">
        <input type="number" step={step} min={min} aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="dots w-40 bg-transparent text-center text-[58px] outline-none" />
        <span className="text-mute">{unit}</span>
      </span>
      <Round icon="plus" label={`More ${label}`} size={52} className="bg-key-up!" onClick={() => to(Number(value) + step)} />
    </div>
  );
}

function Weight({ logs, save }) {
  const [value, setValue] = useState(Number(logs[0]?.value ?? 70));
  const add = () => save([{
    id: newId(),
    date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
    value: Number(value).toFixed(1),
  }, ...logs]);
  return (
    <>
      <div className="flex flex-col gap-3">
        <Stepper label="weight" unit="kg" step={0.1} fixed={1} min={1} value={value} onChange={setValue} />
        <SaveButton disabled={!(Number(value) > 0)} onSave={add}>Save weight</SaveButton>
      </div>
      <Entries onRemove={(id) => save(logs.filter((log) => log.id !== id))}
        rows={logs.map((log) => ({ id: log.id, title: shortDay(dayKey(new Date(log.date))), when: log.date.split(', ').at(-1), value: log.value, unit: 'kg' }))} />
    </>
  );
}

function Movement({ logs, save }) {
  const [name, setName] = useState('');
  const [minutes, setMinutes] = useState(30);
  const add = () => { save([...logs, { id: newId(), date: dayKey(), name: name.trim(), duration: parseInt(minutes) || 0 }]); setName(''); };
  return (
    <>
      <div className="flex flex-col gap-3">
        <input aria-label="Activity" placeholder="Evening walk, badminton, yoga" value={name} onChange={(e) => setName(e.target.value)} className="field" />
        <Stepper label="minutes" unit="min" step={5} min={1} value={minutes} onChange={setMinutes} />
        <SaveButton disabled={!name.trim()} onSave={add}>Save activity</SaveButton>
      </div>
      <Entries onRemove={(id) => save(logs.filter((log) => log.id !== id))}
        rows={[...logs].reverse().map((log) => ({ id: log.id, title: log.name, when: shortDay(log.date), value: log.duration, unit: 'min' }))} />
    </>
  );
}

function Sleep({ logs, save }) {
  const [start, setStart] = useState('23:00');
  const [end, setEnd] = useState('07:00');
  const add = () => save([...logs, { id: newId(), date: dayKey(), start, end, duration: hoursBetween(start, end) }]);
  return (
    <>
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3">
          <Labelled label="Asleep at"><input type="time" value={start} onChange={(e) => setStart(e.target.value)} className="field" /></Labelled>
          <Labelled label="Up at"><input type="time" value={end} onChange={(e) => setEnd(e.target.value)} className="field" /></Labelled>
        </div>
        <SaveButton disabled={!start || !end} onSave={add}>Save {start && end ? hoursBetween(start, end) : 0} hours</SaveButton>
      </div>
      <Entries onRemove={(id) => save(logs.filter((log) => log.id !== id))}
        rows={[...logs].reverse().map((log) => ({ id: log.id, title: shortDay(log.date), when: `${log.start} to ${log.end}`, value: log.duration, unit: 'h' }))} />
    </>
  );
}

function Water({ logs, save }) {
  const [ml, setMl] = useState(250);
  const add = () => save([...logs, { id: newId(), date: dayKey(), ml: Number(ml) }]);
  return (
    <>
      <div className="flex flex-col gap-3">
        <div className="flex gap-2">{[150, 250, 500, 750].map((size) => <Plain key={size} aria-pressed={ml === size} className={`flex-1 px-0! ${ml === size ? 'bg-white! text-black!' : ''}`} onClick={() => setMl(size)}>{size}</Plain>)}</div>
        <Stepper label="water" unit="ml" step={50} min={50} value={ml} onChange={setMl} />
        <SaveButton disabled={!(Number(ml) > 0)} onSave={add}>Save water</SaveButton>
      </div>
      <Entries onRemove={(id) => save(logs.filter((log) => log.id !== id))}
        rows={[...logs].reverse().slice(0, 40).map((log) => ({ id: log.id, title: shortDay(log.date), when: savedAt(log).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }), value: log.ml, unit: 'ml' }))} />
    </>
  );
}
