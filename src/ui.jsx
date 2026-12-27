import { useEffect, useId, useRef, useState } from 'react';

const PATHS = {
  back: 'M19 12H5m6-6-6 6 6 6',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  check: 'M5 12.5 10 17.5 19.5 7',
  close: 'M6 6l12 12M18 6 6 18',
  user: 'M12 12.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20c.8-3.4 3.7-5 7.5-5s6.7 1.6 7.5 5',
  send: 'M12 19V5m-6 6 6-6 6 6',
  down: 'M12 4v11m-5-4.5 5 5 5-5M5 20h14',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Zm9.5 2.7a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.4Z',
  tiles: 'M4 5h16v6H4zM4 14.5h7V20H4zM14.5 14.5H20V20h-5.5z',
  left: 'M14.5 5.5 8 12l6.5 6.5',
  right: 'M9.5 5.5 16 12l-6.5 6.5',
  lock: 'M6.5 11h11v9h-11zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
};

export function Icon({ name, size = 18, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 ${className}`}>
      <path d={PATHS[name]} className={name === 'check' ? 'tick-in' : undefined} />
    </svg>
  );
}

export const Round = ({ icon, label, className = '', size = 44, ...rest }) => (
  <button type="button" aria-label={label} title={label} style={{ width: size, height: size }}
    className={`press grid shrink-0 place-items-center rounded-full bg-key text-ink hover:bg-key-up disabled:opacity-40 ${className}`} {...rest}>
    <Icon name={icon} />
  </button>
);

/** The main action: a soft pill with a white disc at its end. */
export function Pill({ children, icon = 'plus', tone = 'key', busy = false, className = '', ...rest }) {
  const tones = {
    key: 'bg-key hover:bg-key-up text-ink',
    glass: 'bg-black/45 hover:bg-black/60 text-ink',
    ink: 'bg-ink hover:bg-white/90 text-black',
  };
  return (
    <button type="button" disabled={busy || rest.disabled} {...rest}
      className={`press inline-flex min-h-13 items-center justify-between gap-5 rounded-full py-2 pr-2 pl-6 text-[15px] font-medium disabled:opacity-45 ${tones[tone]} ${className}`}>
      <span>{children}</span>
      <span className={`grid size-9 place-items-center rounded-full ${tone === 'ink' ? 'bg-black text-white' : 'bg-white text-black'}`}>
        <Icon key={icon} name={icon} size={17} />
      </span>
    </button>
  );
}

export const Plain = ({ className = '', ...rest }) => (
  <button type="button" {...rest}
    className={`press min-h-11 rounded-full px-5 text-[15px] text-ink ring-1 ring-inset ring-white/20 hover:bg-white/8 disabled:opacity-45 ${className}`} />
);

/** One choice out of a few, as pills. */
export function Choice({ options, value, onChange, label, className = '' }) {
  const isOn = (option) => (Array.isArray(value) ? value.includes(option) : value === option);
  return (
    <div role="group" aria-label={label} className={`flex flex-wrap gap-2 ${className}`}>
      {options.map((option) => (
        <button key={option} type="button" aria-pressed={isOn(option)} onClick={() => onChange(option)}
          className={`press min-h-11 rounded-full px-4.5 text-[15px] ${isOn(option) ? 'bg-white text-black' : 'text-mute ring-1 ring-inset ring-white/22 hover:text-white'}`}>
          {option}
        </button>
      ))}
    </div>
  );
}

/** Circular day buttons. `days` holds { key, letter, name, marked }. */
export function Days({ days, value, onChange, disabled, label = 'Day' }) {
  const isOn = (key) => (Array.isArray(value) ? value.includes(key) : value === key);
  return (
    <div role="group" aria-label={label} className="flex w-full gap-1.5 sm:w-auto sm:gap-2 sm:[&>button]:w-11">
      {days.map((day) => (
        <button key={day.key} type="button" aria-pressed={isOn(day.key)} aria-label={day.name} title={day.name}
          disabled={disabled && !isOn(day.key)} onClick={() => onChange(day.key)}
          className={`press relative grid aspect-square w-full max-w-11 min-w-0 place-items-center rounded-full text-sm font-medium disabled:opacity-35 ${isOn(day.key) ? 'bg-white text-black' : 'text-white ring-1 ring-inset ring-white/35 hover:ring-white/70'}`}>
          {day.letter}
          {day.marked && !isOn(day.key) && <span className="absolute -bottom-2 size-1 rounded-full bg-signal" />}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ on, onChange, label, disabled }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}
      className={`press flex h-11 w-24 items-center rounded-full p-1.5 text-sm disabled:opacity-40 ${on ? 'flex-row-reverse bg-white/28' : 'bg-white/12'}`}>
      <span className="size-8 rounded-full bg-white" />
      <span className="flex-1 text-center">{on ? 'On' : 'Off'}</span>
    </button>
  );
}

/** A ring of hairline ticks. `share` (0 to 1) of them light up and the last ones turn lime. */
export function Dial({ share = 0, size = 320, count = 72, label, children, className = '' }) {
  const lit = Math.round(Math.min(Math.max(share, 0), 1) * count);
  return (
    <div role="img" aria-label={label} className={`relative mx-auto aspect-square w-full ${className}`} style={{ maxWidth: size }}>
      <svg viewBox="0 0 200 200" className="absolute inset-0 size-full" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => {
          const pointer = lit > 0 && i >= lit - 4 && i < lit;
          const on = i < lit;
          return (
            <line key={i} x1="100" x2="100" y1={pointer ? 3 : 8} y2={pointer ? 19 : 15}
              transform={`rotate(${(i * 360) / count} 100 100)`} strokeWidth={pointer ? 1.5 : 1.1}
              stroke={pointer ? 'var(--color-signal)' : '#fff'} opacity={on ? 1 : 0.32}
              style={{ transition: 'opacity 400ms, stroke 400ms' }} />
          );
        })}
        <circle cx="100" cy="100" r="74" fill="none" stroke="#fff" strokeOpacity="0.2" strokeWidth="0.7" />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">{children}</div>
    </div>
  );
}

function TickRow({ share, count = 41, height = 56 }) {
  const at = Math.min(Math.max(share, 0), 1) * 100;
  return (
    <svg className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const tall = i % 5 === 0;
        const x = `${(i / (count - 1)) * 100}%`;
        return <line key={i} x1={x} x2={x} y1={height - (tall ? 32 : 22)} y2={height - 4} stroke="#fff" strokeOpacity={tall ? 0.7 : 0.38} strokeWidth="1" />;
      })}
      <svg x={`${at}%`} y="0" className="overflow-visible" style={{ transition: 'x 240ms' }}>
        <path d="M-6 6H6L0 15Z" fill="var(--color-signal)" />
        <line x1="0" x2="0" y1="15" y2={height} stroke="var(--color-signal)" strokeWidth="2" />
      </svg>
    </svg>
  );
}

/** A value you can drag, or type with the arrow keys. */
export function TickInput({ value, min, max, step = 1, onChange, label, unit = '' }) {
  return (
    <label className="ticks">
      <TickRow share={(value - min) / (max - min)} />
      <input type="range" min={min} max={max} step={step} value={value} aria-label={label} aria-valuetext={`${value} ${unit}`}
        onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}

export const TickGauge = ({ share, label, count }) => (
  <div role="img" aria-label={label} className="ticks"><TickRow share={share} count={count} /></div>
);

/** Fourteen small dots, one a day. The size of each dot is that day's value. */
export function DotRow({ values, label }) {
  const top = Math.max(...values.map((v) => v.value), 1);
  return (
    <div role="img" aria-label={label} className="flex h-8 items-center justify-between">
      {values.map((v) => (
        <span key={v.key} title={`${v.name}: ${v.text}`} className="grid size-4 place-items-center">
          <span className={`rounded-full ${v.value ? 'bg-white' : 'bg-white/35'}`} style={{ width: 3 + (v.value / top) * 9, height: 3 + (v.value / top) * 9 }} />
        </span>
      ))}
    </div>
  );
}

const smooth = (points) => points.reduce((path, [x, y], i) => {
  if (i === 0) return `M${x} ${y}`;
  const [px, py] = points[i - 1];
  const mid = (px + x) / 2;
  return `${path}C${mid} ${py} ${mid} ${y} ${x} ${y}`;
}, '');

/** The day as a wave: it swells where a meal was logged, then runs flat after now. */
export function MealWave({ meals, now, label }) {
  const span = 24 * 60;
  const top = Math.max(...meals.map((meal) => meal.calories), 500);
  const end = Math.min(now ?? span, span);
  const line = (sign) => {
    const points = [];
    for (let x = 0; x <= end; x += 8) {
      const lift = meals.reduce((h, meal) => h + (meal.calories / top) * Math.exp(-(((x - meal.minute) / 62) ** 2)), 0);
      points.push(`${(x / span) * 600} ${50 - sign * Math.min(lift, 1.15) * 34}`);
    }
    return `M${points.join('L')}`;
  };
  const mark = (end / span) * 600;
  return (
    <figure className="w-full">
      <svg viewBox="0 0 600 100" className="w-full overflow-visible" role="img" aria-label={label}>
        <defs>
          <linearGradient id="wave-fade" x1="0" x2="1"><stop offset="0" stopColor="#eef35a" stopOpacity="0.15" /><stop offset="0.35" stopColor="#eef35a" /></linearGradient>
          <linearGradient id="line-fade" x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.2" stopColor="#fff" stopOpacity="0.7" /><stop offset="1" stopColor="#fff" stopOpacity="0.1" /></linearGradient>
        </defs>
        <rect x="0" y="49.5" width="600" height="1" fill="url(#line-fade)" />
        <path d={line(-1)} fill="none" stroke="#fff" strokeOpacity="0.26" strokeWidth="1.5" />
        <path d={line(1)} fill="none" stroke="url(#wave-fade)" strokeWidth="2" strokeLinejoin="round" />
        {now !== undefined && <path d={`M${mark - 7} 34H${mark + 7}L${mark} 46Z`} fill="var(--color-signal)" />}
      </svg>
      <figcaption className="mt-1 flex justify-between text-[13px] text-faint"><span>midnight</span><span>6 am</span><span>noon</span><span>6 pm</span><span>midnight</span></figcaption>
    </figure>
  );
}

/** One smooth line with a lime marker on the picked point. */
export function Line({ points, unit, label, height = 120, fixed = 1 }) {
  const [picked, setPicked] = useState(null);
  const id = useId();
  if (points.length < 2) return <p className="text-[15px] text-mute">Log at least two days to see a line.</p>;
  const values = points.map((p) => p.value);
  const low = Math.min(...values);
  const range = Math.max(...values) - low || 1;
  const xy = points.map((p, i) => [8 + (i / (points.length - 1)) * 584, height - 10 - ((p.value - low) / range) * (height - 20)]);
  const at = picked ?? points.length - 1;
  const move = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    setPicked(Math.min(points.length - 1, Math.max(0, Math.round(((event.clientX - box.left) / box.width) * (points.length - 1)))));
  };
  return (
    <div onPointerMove={move} onPointerLeave={() => setPicked(null)}>
      <p className="text-right text-sm text-white/85">{points[at].value.toFixed(fixed)} {unit}, {points[at].name}</p>
      <div className="relative">
      <svg viewBox={`0 0 600 ${height}`} preserveAspectRatio="none" className="block w-full overflow-visible" style={{ height }} role="img" aria-label={label}>
        <defs><linearGradient id={id} x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.3" stopColor="#fff" /></linearGradient></defs>
        <path d={smooth(xy)} fill="none" stroke={`url(#${id})`} strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-signal" style={{ left: `${xy[at][0] / 6}%`, top: xy[at][1] }} />
      </div>
    </div>
  );
}

/** Thin bars, one a day, with a hairline at the goal. */
export function Bars({ days, goal, unit, value, onPick, height = 150, label, format = (v) => Math.round(v).toLocaleString('en-US') }) {
  const [hover, setHover] = useState(null);
  const top = Math.max(goal ?? 0, ...days.map((d) => d.value)) * 1.02 || 1;
  const shown = hover ?? value ?? days.at(-1)?.key;
  const active = days.find((d) => d.key === shown) ?? days.at(-1);
  return (
    <div role="group" aria-label={label}>
      <p className="mb-3 flex items-baseline justify-between gap-3 text-[15px]">
        <span><span className="tabular-nums">{active.value ? `${format(active.value)} ${unit}` : 'Nothing logged'}</span><span className="text-white/80">, {active.name}</span></span>
        {goal && <span className="shrink-0 text-sm text-white/85">goal {format(goal)}</span>}
      </p>
      <div className="relative" style={{ height }}>
        {goal && (
          <div className="absolute inset-x-0 border-t border-dashed border-white/50" style={{ bottom: `${(goal / top) * 100}%` }} />
        )}
        <div className="-mx-2 flex h-full items-end sm:mx-0">
          {days.map((d) => (
            <button key={d.key} type="button" aria-label={`${d.name}: ${d.value ? `${format(d.value)} ${unit}` : 'nothing logged'}`} aria-pressed={value === undefined ? undefined : value === d.key}
              onPointerEnter={() => setHover(d.key)} onPointerLeave={() => setHover(null)} onFocus={() => setHover(d.key)} onBlur={() => setHover(null)}
              onClick={() => onPick?.(d.key)} className="flex h-full flex-1 items-end justify-center rounded-lg">
              <span className={`w-full max-w-2 rounded-full ${d.key === shown ? 'bg-signal' : 'bg-white'} ${d.value ? '' : 'opacity-35'}`}
                style={{ height: `max(6px, ${(d.value / top) * 100}%)`, transition: 'height 300ms var(--ease-out), background-color 120ms' }} />
            </button>
          ))}
        </div>
      </div>
      <div className="-mx-2 mt-2 flex text-xs text-white/85 sm:mx-0">
        {days.map((d) => <span key={d.key} aria-hidden="true" className="flex-1 text-center">{d.letter}</span>)}
      </div>
    </div>
  );
}

export function Sheet({ open, onClose, title, children }) {
  const ref = useRef(null);
  useEffect(() => {
    if (open && !ref.current.open) ref.current.showModal();
    if (!open && ref.current.open) ref.current.close();
  }, [open]);
  return (
    <dialog ref={ref} className="sheet quiet-scroll" aria-label={title} onClose={onClose} onClick={(event) => event.target === ref.current && onClose()}>
      {open && (
        <div className="p-6 sm:p-8">
          <header className="mb-6 flex items-center justify-between gap-4">
            <h2 className="text-2xl tracking-tight">{title}</h2>
            <Round icon="close" label="Close" onClick={onClose} />
          </header>
          {children}
        </div>
      )}
    </dialog>
  );
}

export const Note = ({ children, className = '' }) => children
  ? <p role="alert" className={`pop-in text-[15px] text-coral ${className}`}>{children}</p>
  : null;

export const Labelled = ({ label, children, hint }) => (
  <label className="block">
    <span className="mb-2 block text-[15px] text-mute">{label}</span>
    {children}
    {hint && <span className="mt-2 block text-sm text-faint">{hint}</span>}
  </label>
);
