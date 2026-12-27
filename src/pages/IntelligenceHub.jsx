import { useState, useRef, useEffect } from 'react';
import { api } from '../api';
import { Icon, Note, Plain } from '../ui';
import { GOALS, KEYS, dayKey, lastDays, mean, number, onDay, read, sum } from '../lib/log';

const ASK = ['Am I eating enough protein?', 'How did I sleep this week?', 'What should I eat for dinner tonight?', 'Is my weight moving the right way?'];
const RANGES = [['week', 'Last 7 days', 7], ['month', 'Last 30 days', 30], ['all', 'Everything', 36500]];

export default function IntelligenceHub() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [notConfigured, setNotConfigured] = useState(false);
  const [exported, setExported] = useState('');
  const chatEnd = useRef(null);

  useEffect(() => {
    api('/api/ai').then((data) => setNotConfigured(!data.configured)).catch(() => {});
  }, []);

  useEffect(() => {
    if (messages.length) chatEnd.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, isTyping]);

  const send = async (text) => {
    const question = text.trim();
    if (!question || isTyping) return;
    setMessages((old) => [...old, { role: 'user', text: question }]);
    setInput('');
    setIsTyping(true);
    try {
      const data = await api('/api/ai', {
        method: 'POST',
        body: {
          task: 'chat',
          message: question,
          context: {
            diet: read(KEYS.meals, []).slice(-30),
            workouts: read(KEYS.exercises, []).slice(-30),
            weight: read(KEYS.weight, []).slice(0, 30),
            sleep: read(KEYS.sleep, []).slice(-30),
          },
        },
      });
      setMessages((old) => [...old, { role: 'ai', text: data.text }]);
    } catch (error) {
      setMessages((old) => [...old, { role: 'error', text: error.message }]);
    }
    setIsTyping(false);
  };

  const exportLog = (name, days) => {
    const limit = new Date();
    limit.setDate(limit.getDate() - days);
    const pick = (key) => read(key, []).filter((entry) => new Date(entry.date) >= limit);
    const data = {
      diet: pick(KEYS.meals), water: pick(KEYS.water), weight: pick(KEYS.weight), sleep: pick(KEYS.sleep), activity: pick(KEYS.movement),
      generatedAt: new Date().toISOString(),
    };
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    link.download = `icelog_${name}_${dayKey()}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
    setExported(name);
  };

  const meals = read(KEYS.meals, []);
  const week = lastDays(8).slice(0, 7);
  const facts = [
    ['Calories', number(mean(week.map((key) => sum(onDay(meals, key), 'calories')))), 'kcal'],
    ['Protein', number(mean(week.map((key) => sum(onDay(meals, key), 'protein')))), `of ${read(KEYS.proteinGoal, GOALS.protein)} g`],
    ['Sleep', mean(week.map((key) => sum(onDay(read(KEYS.sleep, []), key), 'duration'))).toFixed(1), 'h'],
    ['Weight', read(KEYS.weight, [])[0]?.value ?? '--', 'kg'],
  ];

  return (
    <div className="grid flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-8">
      <aside className="flex flex-col gap-6">
        <h1 className="px-2 pt-1 text-[40px] leading-none tracking-[-0.045em]">Coach</h1>
        <section aria-label="What the coach can see" className="glow glow-ember p-6">
          <h2 className="text-[17px]">What it can see: your last week</h2>
          <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6">
            {facts.map(([name, value, unit]) => (
              <div key={name}><dt className="text-[15px] text-white/90">{name}</dt><dd className="mt-2"><span className="dots text-[40px]">{value}</span> <span className="text-[15px]">{unit}</span></dd></div>
            ))}
          </dl>
        </section>
        <section aria-label="Export" className="hidden px-2 lg:block">
          <h2 className="text-[17px]">Download your log</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {RANGES.map(([name, label, days]) => (
              <Plain key={name} onClick={() => exportLog(name, days)} className="inline-flex items-center gap-2"><Icon key={String(exported === name)} name={exported === name ? 'check' : 'down'} size={16} />{label}</Plain>
            ))}
          </div>
        </section>
      </aside>

      <section aria-label="Conversation" className="flex min-h-[460px] flex-col lg:max-h-[calc(100dvh-116px)]">
        {notConfigured && <Note className="mb-3">The coach is not set up on this server yet.</Note>}
        <div className="quiet-scroll flex flex-1 flex-col gap-3 overflow-y-auto pr-1" aria-live="polite">
          {messages.length === 0 && (
            <div className="my-auto max-w-xl py-6">
              <p className="text-[30px] leading-tight tracking-[-0.035em]">Ask about your food, sleep or training. It answers from what you logged.</p>
              <div className="mt-6 flex flex-col items-start gap-2">
                {ASK.map((question) => <Plain key={question} onClick={() => send(question)}>{question}</Plain>)}
              </div>
            </div>
          )}
          {messages.map((message, i) => (
            <p key={i} className={`pop-in max-w-[84%] px-5 py-4 text-[16px] leading-relaxed whitespace-pre-line ${message.role === 'user'
              ? 'self-end rounded-[28px] rounded-br-lg bg-white text-black'
              : `self-start rounded-[28px] rounded-bl-lg bg-key ${message.role === 'error' ? 'text-coral' : ''}`}`}>{message.text}</p>
          ))}
          {isTyping && (
            <div className="self-start rounded-[28px] rounded-bl-lg bg-key px-5 py-4" role="status">
              <span className="text-[15px] text-mute">Reading your log</span>
              <span className="relative mt-3 block h-5 w-[140px]" aria-hidden="true">
                {Array.from({ length: 15 }, (_, i) => <span key={i} className="absolute bottom-0 h-3 w-px bg-white/45" style={{ left: i * 10 }} />)}
                <span className="scan-line absolute top-0 left-0 h-5 w-0.5 bg-signal" style={{ '--travel': 139 }} />
              </span>
            </div>
          )}
          <div ref={chatEnd} />
        </div>
        <form onSubmit={(event) => { event.preventDefault(); send(input); }} className="mt-4 flex items-center gap-2 rounded-full bg-key p-1.5 focus-within:ring-1 focus-within:ring-signal">
          <input aria-label="Your question" maxLength={1000} placeholder="Ask the coach" value={input} onChange={(e) => setInput(e.target.value)} className="min-w-0 flex-1 bg-transparent px-5 text-[16px] outline-none placeholder:text-mute" />
          <button type="submit" aria-label="Send" disabled={!input.trim() || isTyping} className="press grid size-12 place-items-center rounded-full bg-white text-black disabled:opacity-35"><Icon name="send" size={20} /></button>
        </form>
      </section>
    </div>
  );
}
