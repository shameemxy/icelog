import { useState, useEffect } from 'react';
import { authClient } from '../auth';
import { api } from '../api';
import { Choice, Days, Dial, Labelled, Note, Pill, Plain, TickInput } from '../ui';
import { GOALS, KEYS, WEEK, number, useStored } from '../lib/log';

const INJURIES = ['None', 'Lower Back', 'Knees', 'Shoulders', 'Wrists', 'Asthma', 'Other'];
const DAY_NAMES = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };
const withCurrent = (options, value) => (value && !options.includes(value) ? [...options, value] : options);

function toForm(profile) {
  const dna = profile.health_dna ?? {};
  const known = (dna.medical_context ?? []).filter((item) => INJURIES.includes(item));
  const other = (dna.medical_context ?? []).find((item) => !INJURIES.includes(item));
  return {
    name: profile.full_name, age: profile.age, height: profile.height_cm,
    goal: dna.primary_goal ?? '', diet: dna.dietary_preference ?? '', restDays: dna.rest_days ?? ['Sun'],
    injuries: other ? [...known, 'Other'] : known, other: other ?? '',
  };
}

export default function Profile({ onRenamed }) {
  const [saved, setSaved] = useState(null);
  const [form, setForm] = useState(null);
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle'); // idle | saving | saved
  const [error, setError] = useState('');
  const [calorieGoal, setCalorieGoal] = useStored(KEYS.calorieGoal, GOALS.calories);
  const [proteinGoal, setProteinGoal] = useStored(KEYS.proteinGoal, GOALS.protein);
  const [waterGoal, setWaterGoal] = useStored(KEYS.waterGoal, GOALS.water);
  const [passwords, setPasswords] = useState({ current: '', next: '' });
  const [passwordNote, setPasswordNote] = useState({ text: '', ok: false });

  useEffect(() => {
    (async () => {
      try {
        const [{ data: session }, { profile }] = await Promise.all([authClient.getSession(), api('/api/profile')]);
        setEmail(session?.user?.email || '');
        setSaved(toForm(profile));
        setForm(toForm(profile));
      } catch (failure) {
        setError(`Your profile did not load. ${failure.message}`);
      }
    })();
  }, []);

  if (!form) return (
    <div className="grid flex-1 place-items-center">{error ? <Note>{error}</Note> : <Dial size={200} label="Loading your profile"><span className="text-[15px] text-mute">Loading</span></Dial>}</div>
  );

  const change = (patch) => { setForm({ ...form, ...patch }); setStatus('idle'); setError(''); };
  const dirty = JSON.stringify(form) !== JSON.stringify(saved);

  const toggleInjury = (injury) => {
    if (injury === 'None') return change({ injuries: ['None'] });
    const rest = form.injuries.filter((item) => item !== 'None');
    change({ injuries: rest.includes(injury) ? rest.filter((item) => item !== injury) : [...rest, injury] });
  };

  const save = async (event) => {
    event.preventDefault();
    setStatus('saving');
    setError('');
    const other = form.injuries.includes('Other') && form.other.trim();
    try {
      await api('/api/profile', {
        method: 'PATCH',
        body: {
          full_name: form.name, age: form.age, height_cm: form.height,
          health_dna: {
            primary_goal: form.goal, dietary_preference: form.diet, rest_days: form.restDays,
            medical_context: other ? [...form.injuries.filter((item) => item !== 'Other'), other] : form.injuries,
          },
        },
      });
      if (form.name !== saved.name) onRenamed?.();
      setSaved(form);
      setStatus('saved');
    } catch (failure) {
      setStatus('idle');
      setError(`Your changes were not saved. ${failure.message}`);
    }
  };

  const updatePassword = async (event) => {
    event.preventDefault();
    if (!passwords.current || !passwords.next) return setPasswordNote({ text: 'Enter your current password and a new one.', ok: false });
    try {
      const { error: refused } = await authClient.changePassword({ currentPassword: passwords.current, newPassword: passwords.next, revokeOtherSessions: true });
      if (refused) throw new Error(refused.message);
      setPasswords({ current: '', next: '' });
      setPasswordNote({ text: 'Password changed. Other devices are logged out.', ok: true });
    } catch (failure) {
      setPasswordNote({ text: `Password not changed. ${failure.message}`, ok: false });
    }
  };

  const logout = async () => {
    await authClient.signOut();
    window.location.href = '/';
  };

  const goals = [
    ['Calories', Number(calorieGoal), setCalorieGoal, 1200, 4000, 50, 'kcal', number(Number(calorieGoal))],
    ['Protein', Number(proteinGoal), setProteinGoal, 40, 240, 5, 'g', proteinGoal],
    ['Water', Number(waterGoal), setWaterGoal, 1000, 5000, 250, 'ml', number(Number(waterGoal))],
  ];

  return (
    <div className="flex flex-1 flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-4 px-2 pt-1 pb-1">
        <div><h1 className="text-[40px] leading-none tracking-[-0.045em]">{saved.name}</h1><p className="mt-3 text-[15px] text-mute">{email}</p></div>
        <Plain onClick={logout}>Log out</Plain>
      </header>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] lg:gap-x-8">
        <div className="contents lg:flex lg:flex-col lg:gap-3">
          <section aria-label="Daily goals" className="glow glow-cobalt flex flex-col gap-3.5 p-6 sm:p-7">
            <h2 className="text-[19px] tracking-tight">Daily goals</h2>
            {goals.map(([name, value, set, min, max, step, unit, text]) => (
              <div key={name}>
                <p className="flex items-baseline justify-between text-[15px]">{name}<span><span className="dots text-[44px]">{text}</span> {unit}</span></p>
                <TickInput label={`${name} goal`} unit={unit} min={min} max={max} step={step} value={Math.min(max, Math.max(min, value))} onChange={set} />
              </div>
            ))}
            <p className="text-sm text-white/85">Goals save as you move them.</p>
          </section>
          <form onSubmit={updatePassword} className="glow glow-coal order-last flex flex-col gap-3 p-6 sm:p-7">
            <h2 className="mb-1 text-[19px] tracking-tight">Password</h2>
            <input type="text" autoComplete="username" value={email} readOnly hidden />
            <input type="password" autoComplete="current-password" aria-label="Current password" placeholder="Current password" value={passwords.current} onChange={(e) => setPasswords({ ...passwords, current: e.target.value })} className="field" />
            <input type="password" autoComplete="new-password" aria-label="New password" placeholder="New password" value={passwords.next} onChange={(e) => setPasswords({ ...passwords, next: e.target.value })} className="field" />
            {passwordNote.text && <p role="alert" className={`pop-in text-[15px] ${passwordNote.ok ? 'text-signal' : 'text-coral'}`}>{passwordNote.text}</p>}
            <Plain type="submit" className="w-fit">Change password</Plain>
          </form>
        </div>

        <form onSubmit={save} className="flex flex-col gap-7 rounded-[34px] px-2 pt-2 lg:px-0">
          <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
            <Labelled label="Name"><input required maxLength={100} value={form.name} onChange={(e) => change({ name: e.target.value })} className="field" /></Labelled>
            <Labelled label="Age"><input required type="number" min="1" max="130" value={form.age} onChange={(e) => change({ age: e.target.value === '' ? '' : Number(e.target.value) })} className="field" /></Labelled>
          </div>
          <div>
            <p className="flex items-baseline justify-between text-[15px] text-mute">Height <span className="text-ink"><span className="dots text-[34px]">{form.height}</span> cm</span></p>
            <TickInput label="Height" unit="cm" min={120} max={220} value={form.height} onChange={(value) => change({ height: value })} />
          </div>
          <div><p className="mb-3 text-[15px] text-mute">Goal</p><Choice label="Goal" options={withCurrent(['Build Muscle', 'Lose Fat', 'Body Recomposition'], form.goal)} value={form.goal} onChange={(value) => change({ goal: value })} /></div>
          <div><p className="mb-3 text-[15px] text-mute">Diet</p><Choice label="Diet" options={withCurrent(['None', 'Vegetarian', 'Vegan', 'Keto'], form.diet)} value={form.diet} onChange={(value) => change({ diet: value })} /></div>
          <div><p className="mb-3 text-[15px] text-mute">Rest days</p>
            <Days label="Rest days" value={form.restDays} days={WEEK.map((key) => ({ key, letter: key.charAt(0), name: DAY_NAMES[key] }))}
              onChange={(key) => change({ restDays: form.restDays.includes(key) ? form.restDays.filter((item) => item !== key) : [...form.restDays, key] })} /></div>
          <div><p className="mb-3 text-[15px] text-mute">Be careful with</p><Choice label="Injuries" options={INJURIES} value={form.injuries} onChange={toggleInjury} />
            {form.injuries.includes('Other') && <input aria-label="Other injury" placeholder="Describe it in a few words" maxLength={100} value={form.other} onChange={(e) => change({ other: e.target.value })} className="field pop-in mt-3" />}</div>
          <Note>{error}</Note>
          <Pill type="submit" tone="ink" className="w-fit" icon="check" busy={status === 'saving'} disabled={!dirty && status !== 'saved'}>{status === 'saving' ? 'Saving' : status === 'saved' ? 'Saved' : 'Save changes'}</Pill>
        </form>
      </div>
    </div>
  );
}
