import { KEYS, dayKey, read, setSpace, write } from './log.js';

const LATEST_FIRST = (a, b) => Number(b.id) - Number(a.id);

/** Turns "3 days ago at 13:10" into real entries, so the history always ends today. */
function build(log, now = new Date()) {
  const meals = [];
  const water = [];
  const movement = [];
  const sleep = [];
  const weight = [];

  for (const day of log.days) {
    const at = (time) => {
      const [hours, minutes] = time.split(':').map(Number);
      const date = new Date(now);
      date.setDate(date.getDate() - day.ago);
      date.setHours(hours, minutes, 0, 0);
      return date;
    };
    const date = dayKey(at('12:00'));
    let extra = 0;
    // Later today has not happened yet. The first two meals always show.
    const stamp = (time, always) => {
      const when = at(time);
      if (when <= now) return when.getTime() + extra++;
      return always ? now.getTime() - 60_000 * (30 - extra++) : null;
    };

    day.meals.forEach(([time, type, details, calories, protein, ai], i) => {
      const id = stamp(time, i < 2);
      if (id) meals.push({ id: String(id), date, type, details, calories, protein, ...(ai && { ai: true }) });
    });
    day.water.forEach(([time, ml], i) => {
      const id = stamp(time, i < 3);
      if (id) water.push({ id: String(id), date, ml });
    });
    day.movement.forEach(([time, name, duration], i) => {
      const id = stamp(time, i < 1);
      if (id) movement.push({ id: String(id), date, name, duration });
    });
    if (day.sleep) {
      const [start, end, duration] = day.sleep;
      sleep.push({ id: String(at('07:15').getTime()), date, start, end, duration });
    }
    if (day.weight) {
      const when = at('07:20');
      weight.push({
        id: String(when.getTime()),
        date: when.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
        value: day.weight.toFixed(1),
      });
    }
  }
  return { meals, water, movement, sleep, weight: weight.sort(LATEST_FIRST) };
}

/** Opens the right log for this account. The showcase log is rebuilt once a day. */
export function openLog(profile) {
  const log = profile?.health_dna?.showcase_log;
  setSpace(log ? 'showcase:' : '');
  if (!log) return;
  const mark = `${dayKey()} v${log.version}`;
  if (read('built', '') === mark) return;

  const entries = build(log);
  for (const name of Object.keys(entries)) write(KEYS[name], entries[name]);
  write(KEYS.exercises, log.exercises);
  write(KEYS.dayNames, log.dayNames);
  write(KEYS.calorieGoal, log.goals.calories);
  write(KEYS.proteinGoal, log.goals.protein);
  write(KEYS.waterGoal, log.goals.water);
  write('built', mark);
}
