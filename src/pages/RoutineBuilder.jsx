import { useState, useEffect } from 'react';
import { api } from '../api';
import { Days, Dial, Icon, Pill, Plain, Round, Sheet, Toggle } from '../ui';
import { KEYS, WEEK, newId, read, useStored, weekday, write } from '../lib/log';

const DAY_NAMES = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };
const FRESH = { name: '', sets: 3, reps: 12, rest: 60 };
const time = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export default function RoutineBuilder() {
  const [restDays, setRestDays] = useState([]);
  const [trainAnyway, setTrainAnyway] = useState([]);
  const [names, setNames] = useStored(KEYS.dayNames, {});
  const [exercises, setExercises] = useStored(KEYS.exercises, []);
  const [day, setDay] = useState(weekday);
  const [isLive, setIsLive] = useState(false);
  const [rest, setRest] = useState(null); // { time, total }
  const [open, setOpen] = useState(null);
  const [isAdding, setIsAdding] = useState(false);
  const [draft, setDraft] = useState(FRESH);
  const [warning, setWarning] = useState(null); // 'skip' | 'rest'
  const [mute, setMute] = useState(false);

  // Rest days come from the profile. The routine still works if that fails.
  useEffect(() => {
    api('/api/profile')
      .then(({ profile }) => { if (profile?.health_dna?.rest_days) setRestDays(profile.health_dna.rest_days); })
      .catch((error) => console.error(error.message));
  }, []);

  const resting = rest !== null;
  useEffect(() => {
    if (!resting) return;
    const timer = setInterval(() => setRest((now) => (now && now.time > 1 ? { ...now, time: now.time - 1 } : null)), 1000);
    return () => clearInterval(timer);
  }, [resting]);

  const list = exercises.filter((exercise) => exercise.day === day);
  const isRestDay = restDays.includes(day) && !trainAnyway.includes(day);
  const total = list.reduce((n, exercise) => n + Number(exercise.sets), 0);
  const done = list.reduce((n, exercise) => n + (exercise.completedSets?.filter(Boolean).length ?? 0), 0);
  const current = list.find((exercise) => exercise.completedSets?.some((set) => !set));
  const title = names[day] || DAY_NAMES[day];

  const completeSet = (id, index, pause) => {
    if (!isLive || resting) return;
    setExercises(exercises.map((exercise) => (exercise.id === id
      ? { ...exercise, completedSets: Array.from({ length: exercise.sets }, (_, i) => i === index || Boolean(exercise.completedSets?.[i])) }
      : exercise)));
    setRest({ time: pause, total: pause });
  };

  const askFirst = (kind, key, action) => {
    if (read(key, false) === true) return action();
    setMute(false);
    setWarning(kind);
  };
  const skip = () => askFirst('skip', KEYS.muteSkip, () => setRest(null));
  const train = () => askFirst('rest', KEYS.muteRest, () => setTrainAnyway([...trainAnyway, day]));
  const confirm = () => {
    if (mute) write(warning === 'skip' ? KEYS.muteSkip : KEYS.muteRest, true);
    if (warning === 'skip') setRest(null);
    else setTrainAnyway([...trainAnyway, day]);
    setWarning(null);
  };

  const toggleLive = () => {
    // Finishing a session clears its ticks, ready for next week.
    if (isLive) {
      setExercises(exercises.map((exercise) => ({ ...exercise, completedSets: Array(Number(exercise.sets)).fill(false) })));
      setRest(null);
    }
    setIsLive(!isLive);
    setOpen(null);
    setIsAdding(false);
  };

  const add = (event) => {
    event.preventDefault();
    const sets = parseInt(draft.sets);
    if (!draft.name.trim() || !(sets > 0)) return;
    setExercises([...exercises, {
      id: newId(), day, name: draft.name.trim(), sets,
      targetReps: Array(sets).fill(parseInt(draft.reps)), rest: parseInt(draft.rest), completedSets: Array(sets).fill(false),
    }]);
    setDraft(FRESH);
    setIsAdding(false);
  };

  return (
    <div className="flex flex-1 flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-4 px-2 pt-1">
        <h1 className="text-[40px] leading-none tracking-[-0.045em]">Train</h1>
        <Days disabled={isLive} value={day} onChange={setDay} days={WEEK.map((key) => ({ key, letter: key.charAt(0), name: DAY_NAMES[key], marked: exercises.some((exercise) => exercise.day === key) }))} />
      </header>

      <div className="grid flex-1 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:gap-8">
        <section aria-label="Session" className="glow glow-dial flex flex-col items-center justify-between gap-6 p-6 text-center sm:p-8">
          <div className="flex w-full items-center justify-between text-left">
            <span className="text-[19px] tracking-tight">{isRestDay ? 'Rest day' : isLive ? 'Session is on' : 'Start this session'}</span>
            <span className="rounded-full bg-black/80 text-white"><Toggle on={isLive} disabled={isRestDay || !list.length} onChange={toggleLive} label="Session" /></span>
          </div>
          <Dial size={372} share={resting ? rest.time / rest.total : total ? done / total : 0}
            label={resting ? `${rest.time} seconds of rest left` : `${done} of ${total} sets done`}>
            {isRestDay ? (
              <><Icon name="lock" size={34} className="mx-auto" /><p className="mx-auto mt-4 max-w-44 text-[17px]">Your muscles grow today</p></>
            ) : resting ? (
              <><p className="text-[19px]">Rest</p><p className="dots mt-3 text-[86px]">{time(rest.time)}</p><p className="mt-3 text-[17px]">of {time(rest.total)}</p></>
            ) : (
              <><p className="text-[19px]">Sets</p><p key={done} className="dots pop-in mt-3 text-[86px]">{done}</p><p className="mt-3 text-[17px]">{done && done === total ? 'all done' : `of ${total}`}</p></>
            )}
          </Dial>
          <div className="flex min-h-13 items-center">
            {isRestDay ? <Pill tone="glass" className="bg-black/80!" icon="right" onClick={train}>Train anyway</Pill>
              : resting ? <Pill tone="glass" className="bg-black/80!" icon="right" onClick={skip}>Skip rest</Pill>
                : <p className="rounded-full bg-black/80 px-5 py-3 text-[15px]">{isLive ? (current ? `Next: ${current.name}` : 'Turn the session off to reset it') : `${list.length} exercises planned`}</p>}
          </div>
        </section>

        <section aria-label="Exercises" className="flex flex-col">
          <label className="px-2">
            <span className="sr-only">Name of this day</span>
            <input value={names[day] || ''} placeholder={`${DAY_NAMES[day]}, for example Push`} disabled={isLive} onChange={(e) => setNames({ ...names, [day]: e.target.value })}
              className="w-full border-b border-line bg-transparent pb-3 text-[26px] tracking-tight outline-none placeholder:text-faint focus:border-signal disabled:border-transparent" />
          </label>

          {list.length === 0 && !isAdding && <p className="mt-4 rounded-[26px] bg-key px-5 py-6 text-[15px] text-mute">Nothing planned for {title}. Add the first exercise.</p>}

          <ul className="divide-y divide-line px-2">
            {list.map((exercise) => {
              const sets = Array.from({ length: exercise.sets }, (_, i) => Boolean(exercise.completedSets?.[i]));
              const complete = sets.every(Boolean);
              const expanded = isLive ? exercise === current || open === exercise.id : open === exercise.id;
              return (
                <li key={exercise.id} className="py-4">
                  <div className="flex items-center justify-between gap-3">
                    <button type="button" aria-expanded={expanded} onClick={() => setOpen(open === exercise.id ? null : exercise.id)} className="min-w-0 flex-1 rounded-xl text-left">
                      <span className={`block text-[18px] leading-snug ${complete ? 'text-mute' : ''}`}>{exercise.name}</span>
                      <span className="text-sm text-mute">{exercise.sets} {Number(exercise.sets) === 1 ? 'set' : 'sets'} of {exercise.targetReps[0]}, {exercise.rest} s rest</span>
                    </button>
                    <span className="flex gap-1.5" aria-hidden="true">
                      {sets.map((set, i) => <span key={i} className={`size-2.5 rounded-full transition-colors duration-300 ${set ? 'bg-signal' : 'ring-1 ring-white/50 ring-inset'}`} />)}
                    </span>
                    {!isLive && <Round icon="close" size={36} label={`Remove ${exercise.name}`} className="bg-transparent! text-faint! hover:text-white!" onClick={() => setExercises(exercises.filter((item) => item.id !== exercise.id))} />}
                  </div>
                  {expanded && (
                    <ol className="pop-in mt-4 flex flex-wrap gap-2">
                      {sets.map((set, i) => (
                        <li key={i}>
                          <button type="button" disabled={!isLive || set || resting} aria-label={`Set ${i + 1}, ${exercise.targetReps[i]} reps${set ? ', done' : ''}`} onClick={() => completeSet(exercise.id, i, exercise.rest)}
                            className={`press grid h-20 w-[74px] place-content-center rounded-[24px] text-center ${set ? 'bg-signal text-black' : 'bg-key text-white enabled:hover:bg-key-up'}`}>
                            {set ? <Icon name="check" size={24} className="mx-auto" /> : <><span className="dots text-[30px]">{exercise.targetReps[i]}</span><span className="mt-1 text-[13px] text-mute">reps</span></>}
                          </button>
                        </li>
                      ))}
                    </ol>
                  )}
                </li>
              );
            })}
          </ul>

          {!isLive && !isRestDay && (isAdding ? (
            <form onSubmit={add} className="pop-in mt-4 flex flex-col gap-3 rounded-[30px] bg-[#0f0f10] p-5">
              <input autoFocus required aria-label="Exercise" placeholder="Incline dumbbell press" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="field" />
              <div className="grid grid-cols-3 gap-2">
                {[['sets', 'Sets', 1], ['reps', 'Reps', 1], ['rest', 'Rest, s', 15]].map(([key, label, step]) => (
                  <label key={key} className="text-sm text-mute">{label}
                    <input type="number" required min={step} max="600" step={step} value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} className="field dots mt-1.5 px-4! text-[28px]!" /></label>
                ))}
              </div>
              <div className="mt-1 flex justify-end gap-2"><Plain onClick={() => setIsAdding(false)}>Cancel</Plain><Pill type="submit" tone="ink">Add exercise</Pill></div>
            </form>
          ) : <Pill className="mt-4 w-fit" onClick={() => setIsAdding(true)}>Add an exercise</Pill>)}
        </section>
      </div>

      <Sheet open={Boolean(warning)} onClose={() => setWarning(null)} title={warning === 'skip' ? 'Skip the rest?' : 'Train on a rest day?'}>
        <p className="text-[16px] leading-relaxed text-mute">{warning === 'skip'
          ? 'A full rest lets you lift the same weight on the next set.'
          : 'You marked this day for recovery. Training through it raises your risk of injury.'}</p>
        <label className="mt-6 flex min-h-11 items-center gap-3 text-[15px]"><input type="checkbox" checked={mute} onChange={(e) => setMute(e.target.checked)} className="size-5 accent-[#eef35a]" />Do not ask again</label>
        <div className="mt-5 flex justify-end gap-2">
          <Plain onClick={() => setWarning(null)}>{warning === 'skip' ? 'Keep resting' : 'Keep the rest day'}</Plain>
          <Pill tone="ink" icon="right" onClick={confirm}>{warning === 'skip' ? 'Skip rest' : 'Train anyway'}</Pill>
        </div>
      </Sheet>
    </div>
  );
}
