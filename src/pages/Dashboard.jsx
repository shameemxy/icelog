import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Days, Dial, DotRow, Icon, Line, MealWave, Note, Pill, Plain, Round, TickGauge } from '../ui';
import { GOALS, KEYS, clock, dayDate, dayKey, lastDays, mean, newId, number, onDay, read, savedAt, shortDay, streak, sum, useStored, weekday } from '../lib/log';

const FIXED = ['protocol', 'fuel', 'streak'];
const OPTIONAL = ['protein', 'water', 'sleep', 'weight', 'motivation'];
const DEFAULT = ['fuel', 'protein', 'water', 'sleep', 'streak', 'protocol', 'weight'];
const NAMES = { fuel: 'Average', protein: 'Protein', water: 'Water', sleep: 'Sleep', streak: 'Movement', protocol: 'Training', weight: 'Weight', motivation: 'Photo' };
const LOOK = {
  fuel: 'glow-dusk col-span-2 lg:col-span-4',
  protein: 'glow-sage lg:col-span-2',
  water: 'glow-orchid lg:col-span-2',
  sleep: 'glow-cobalt lg:col-span-2',
  streak: 'glow-ember lg:col-span-2',
  protocol: 'glow-coal lg:col-span-3',
  weight: 'glow-coal lg:col-span-3',
  motivation: 'glow-coal col-span-2 lg:col-span-6',
};

const Big = ({ children, unit }) => (
  <p className="flex items-baseline gap-1.5"><span className="text-[34px] leading-none font-light tracking-[-0.04em] sm:text-[40px]">{children}</span><span className="text-[15px] text-white/85">{unit}</span></p>
);

export default function Dashboard() {
  const navigate = useNavigate();
  const today = dayKey();
  const [day, setDay] = useState(today);
  const [tiles, setTiles] = useStored(KEYS.tiles, DEFAULT);
  const [water, setWater] = useStored(KEYS.water, []);
  const [motto, setMotto] = useStored(KEYS.motto, 'Stay relentless.');
  const [photos, setPhotos] = useStored(KEYS.photos, []);
  const [photo, setPhoto] = useState(0);
  const [isEditing, setIsEditing] = useState(false);
  const [message, setMessage] = useState('');
  const [installPrompt, setInstallPrompt] = useState(null);
  const from = useRef(null);
  const over = useRef(null);

  useEffect(() => {
    const keep = (event) => { event.preventDefault(); setInstallPrompt(event); };
    window.addEventListener('beforeinstallprompt', keep);
    return () => window.removeEventListener('beforeinstallprompt', keep);
  }, []);

  const meals = read(KEYS.meals, []);
  const movement = read(KEYS.movement, []);
  const sleep = read(KEYS.sleep, []);
  const weights = read(KEYS.weight, []);
  const goal = Number(read(KEYS.calorieGoal, GOALS.calories));
  const proteinGoal = Number(read(KEYS.proteinGoal, GOALS.protein));
  const waterGoal = Number(read(KEYS.waterGoal, GOALS.water));

  const isToday = day === today;
  const dayMeals = onDay(meals, day);
  const calories = sum(dayMeals, 'calories');
  const protein = sum(dayMeals, 'protein');
  const drunk = sum(onDay(water, day), 'ml');
  const slept = sum(onDay(sleep, day), 'duration');
  const moved = sum(onDay(movement, day), 'duration');
  const fortnight = lastDays(14);
  const perDay = fortnight.map((key) => sum(onDay(meals, key), 'calories'));
  const average = mean(perDay.slice(0, -1)) || perDay.at(-1);
  const run = streak(meals);

  const picked = weekday(dayDate(day));
  const exercises = read(KEYS.exercises, []).filter((exercise) => exercise.day === picked);
  const sets = exercises.reduce((n, exercise) => n + Number(exercise.sets), 0);
  const done = exercises.reduce((n, exercise) => n + (exercise.completedSets?.filter(Boolean).length ?? 0), 0);
  const dayName = read(KEYS.dayNames, {})[picked] || picked;

  const now = new Date();
  const week = lastDays(7).map((key) => ({
    key,
    letter: weekday(dayDate(key)).charAt(0),
    name: key === today ? 'Today' : shortDay(key),
    marked: meals.some((meal) => meal.date === key),
  }));

  const drink = (ml) => setWater([...water, { id: newId(), date: day, ml }]);

  const move = (id, step) => {
    const at = tiles.indexOf(id);
    const to = at + step;
    if (to < 0 || to >= tiles.length) return;
    const next = [...tiles];
    next.splice(to, 0, next.splice(at, 1)[0]);
    setTiles(next);
  };

  const drop = () => {
    if (from.current === null || over.current === null) return;
    const next = [...tiles];
    next.splice(over.current, 0, next.splice(from.current, 1)[0]);
    setTiles(next);
    from.current = null;
    over.current = null;
  };

  const addPhoto = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setMessage(setPhotos([...photos, reader.result]) ? '' : 'That photo is too large for this browser. Try a smaller one.');
    };
    reader.readAsDataURL(file);
  };

  const content = {
    fuel: (
      <Link to="/activities" className="flex h-full items-center justify-between gap-4 p-5 sm:p-6">
        <span className="flex h-full flex-col justify-between gap-8">
          <span className="text-[17px]">Two-week average</span>
          <Big unit="kcal a day">{number(average)}</Big>
        </span>
        <span className="w-28 shrink-0 sm:w-36">
          <Dial share={average / goal} count={48} label={`${Math.round((average / goal) * 100)} percent of your goal`}>
            <span className="dots text-[34px] sm:text-[42px]">{Math.round((average / goal) * 100)}</span>
            <span className="text-[13px] text-white/85">% of goal</span>
          </Dial>
        </span>
      </Link>
    ),
    protein: (
      <Link to="/diet" className="flex h-full flex-col justify-between gap-3 p-5 sm:p-6">
        <span className="text-[17px]">Protein</span>
        <TickGauge share={protein / proteinGoal} count={21} label={`${protein} of ${proteinGoal} grams`} />
        <Big unit={`of ${proteinGoal} g`}>{protein}</Big>
      </Link>
    ),
    water: (
      <div className="flex h-full flex-col justify-between gap-3 p-5 sm:p-6">
        <span className="flex items-start justify-between text-[17px]">Water
          <button type="button" aria-label="Add a 250 ml glass" title="Add a 250 ml glass" onClick={() => drink(250)}
            className="press -mt-2 -mr-2 grid size-11 place-items-center rounded-full bg-white text-black hover:bg-white/90"><Icon name="plus" /></button>
        </span>
        <Glasses share={drunk / waterGoal} total={Math.round(waterGoal / 250)} />
        <Big unit={`of ${waterGoal / 1000} L`}>{(drunk / 1000).toFixed(2).replace(/0$/, '')}</Big>
      </div>
    ),
    sleep: (
      <Link to="/activities" className="flex h-full flex-col justify-between gap-3 p-5 sm:p-6">
        <span className="text-[17px]">Sleep</span>
        <TickGauge share={slept / 10} count={21} label={`${slept} hours of sleep`} />
        <span className="flex items-baseline justify-between"><Big unit="h">{slept ? slept.toFixed(1) : '--'}</Big>
          <span className="text-[15px]">{slept >= 7 ? 'Good' : slept ? 'Short' : 'Not logged'}</span></span>
      </Link>
    ),
    streak: (
      <Link to="/activities" className="flex h-full flex-col justify-between gap-3 p-5 sm:p-6">
        <span className="text-[17px]">Movement</span>
        <DotRow label="Minutes moved on each of the last 14 days"
          values={fortnight.map((key) => { const value = sum(onDay(movement, key), 'duration'); return { key, value, name: shortDay(key), text: `${value} min` }; })} />
        <Big unit="min">{moved}</Big>
      </Link>
    ),
    protocol: (
      <Link to="/workouts" className="flex h-full flex-col justify-between gap-5 p-5 sm:p-6">
        <span className="text-[17px]">Training</span>
        <span className="flex flex-wrap gap-1" aria-hidden="true">
          {Array.from({ length: sets }, (_, i) => <span key={i} className={`size-2.5 rounded-full ${i < done ? 'bg-signal' : 'ring-1 ring-white/45 ring-inset'}`} />)}
        </span>
        <span>
          <span className="line-clamp-2 text-[20px] leading-tight tracking-tight sm:text-[22px]">{exercises.length ? dayName : 'Rest day'}</span>
          <span className="text-[15px] text-mute">{!exercises.length ? 'No sets planned' : done === sets ? 'All sets done' : `${sets - done} of ${sets} sets to go`}</span>
        </span>
      </Link>
    ),
    weight: (
      <Link to="/activities" className="flex h-full flex-col justify-between gap-4 p-5 sm:p-6">
        <span className="text-[17px]">Weight</span>
        <Line height={62} unit="kg" label="Weight over the last two weeks"
          points={[...weights].slice(0, 14).reverse().map((entry) => ({ value: Number(entry.value), name: shortDay(dayKey(new Date(entry.date))) }))} />
        <Big unit="kg">{weights[0]?.value ?? '--'}</Big>
      </Link>
    ),
    motivation: (
      <div className="relative flex h-full min-h-52 flex-col justify-end">
        {photos[photo] && <img src={photos[photo]} alt="" className="absolute inset-0 -z-10 size-full object-cover opacity-80" />}
        <div className="flex items-end justify-between gap-4 bg-linear-to-t from-black/85 to-transparent p-6 pt-14">
          {isEditing
            ? <input aria-label="Text on the photo" maxLength={25} value={motto} onChange={(e) => setMotto(e.target.value)} className="field max-w-72" />
            : <p className="text-[28px] tracking-tight">{motto}</p>}
          <div className="flex items-center gap-1">
            {isEditing
              ? photos.map((src, i) => (
                <button key={i} type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => { setPhotos(photos.filter((_, n) => n !== i)); setPhoto(0); }}
                  className="press grid size-11 place-items-center overflow-hidden rounded-full bg-cover bg-center" style={{ backgroundImage: `linear-gradient(#0008,#0008),url(${src})` }}><Icon name="close" /></button>
              ))
              : photos.length > 1 && photos.map((_, i) => (
                <button key={i} type="button" aria-label={`Show photo ${i + 1}`} aria-pressed={i === photo} onClick={() => setPhoto(i)} className="grid size-6 place-items-center">
                  <span className={`size-2 rounded-full ${i === photo ? 'bg-signal' : 'bg-white/60'}`} /></button>
              ))}
            {(isEditing || !photos.length) && photos.length < 5 && (
              <label className="press inline-flex min-h-11 items-center rounded-full bg-white px-5 text-[15px] text-black focus-within:outline-2">Add photo<input type="file" accept="image/*" onChange={addPhoto} className="sr-only" /></label>
            )}
          </div>
        </div>
      </div>
    ),
  };

  const spare = OPTIONAL.filter((id) => !tiles.includes(id));

  return (
    <div className="grid flex-1 gap-2 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.35fr)] lg:gap-6">
      <h1 className="sr-only">Today</h1>
      <section aria-label="Calories" className="flex flex-col px-1 pt-1 pb-4 lg:pb-0">
        <Days days={week} value={day} onChange={setDay} />
        <div className="flex flex-1 flex-col items-center justify-center py-6 lg:py-3">
          <Dial size={352} share={calories / goal} label={`${calories} of ${goal} calories`}>
            <span className="text-[19px]">{isToday ? 'Calories' : shortDay(day)}</span>
            <span key={day + calories} className="dots pop-in mt-3 text-[70px] sm:text-[80px]">{number(calories)}</span>
            <span className="mt-3 text-[17px]">of {number(goal)} kcal</span>
          </Dial>
          <p className="mt-5 text-[15px] text-mute">
            {run > 1 ? `${run} days logged in a row` : 'Log a meal every day to start a streak'}
          </p>
        </div>
        <MealWave now={isToday ? now.getHours() * 60 + now.getMinutes() : undefined}
          meals={dayMeals.map((meal) => ({ calories: meal.calories, minute: savedAt(meal).getHours() * 60 + savedAt(meal).getMinutes() }))}
          label={dayMeals.length ? `Meals at ${dayMeals.map((meal) => clock(savedAt(meal))).join(', ')}` : 'No meals logged'} />
        <div className="mt-5 flex items-center justify-between gap-3">
          <Pill onClick={() => navigate('/diet')}>Log a meal</Pill>
          <div className="flex gap-2">
            {installPrompt && <Plain onClick={() => installPrompt.prompt()}>Install</Plain>}
            <Round icon={isEditing ? 'check' : 'tiles'} label={isEditing ? 'Finish arranging' : 'Arrange tiles'} aria-pressed={isEditing}
              onClick={() => { setIsEditing(!isEditing); setMessage(''); }} className={isEditing ? 'bg-signal! text-black!' : ''} />
          </div>
        </div>
      </section>

      <section aria-label="Tiles" className="flex flex-col gap-2">
        <Note>{message}</Note>
        {isEditing && (
          <div className="pop-in flex flex-wrap items-center gap-2 px-2 pb-1">
            <p className="mr-2 text-[15px] text-mute">Drag a tile, or use its arrows.</p>
            {spare.map((id) => <Plain key={id} onClick={() => setTiles([...tiles, id])}>Add {NAMES[id].toLowerCase()}</Plain>)}
          </div>
        )}
        <div className="grid flex-1 grid-flow-dense grid-cols-2 gap-2 lg:auto-rows-fr lg:grid-cols-6">
          {tiles.filter((id) => content[id]).map((id, i) => (
            <div key={id} draggable={isEditing} onDragStart={() => { from.current = i; }} onDragEnter={() => { over.current = i; }} onDragEnd={drop} onDragOver={(e) => e.preventDefault()}
              className={`glow min-h-44 ${LOOK[id]} ${isEditing ? 'cursor-grab' : ''}`}>
              {isEditing && (
                <div className={`absolute inset-0 z-10 flex items-center justify-center gap-1.5 bg-black/70 ${id === 'motivation' ? 'bottom-24' : ''}`}>
                  <Round icon="left" label={`Move ${NAMES[id]} earlier`} disabled={i === 0} onClick={() => move(id, -1)} />
                  <Round icon="right" label={`Move ${NAMES[id]} later`} disabled={i === tiles.length - 1} onClick={() => move(id, 1)} />
                  {FIXED.includes(id) ? null : <Round icon="close" label={`Remove ${NAMES[id]}`} onClick={() => setTiles(tiles.filter((tile) => tile !== id))} />}
                </div>
              )}
              {content[id]}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function Glasses({ share, total }) {
  const full = Math.min(share, 1) * total;
  return (
    <span className="flex h-8 items-center justify-between gap-1" role="img" aria-label={`${Math.floor(full)} of ${total} glasses`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`h-7 max-w-2 flex-1 rounded-full transition-colors duration-300 ${i < Math.floor(full) ? 'bg-white' : 'bg-white/28'}`} />
      ))}
    </span>
  );
}
