import { useState, useEffect } from 'react';

export default function Activities() {
  // --- NAVIGATION STATE ---
  const [activeView, setActiveView] = useState('menu'); // 'menu' | 'weight' | 'activity' | 'sleep'
  
  // --- DATA STATES ---
  const [weightLogs, setWeightLogs] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [sleepLogs, setSleepLogs] = useState([]);

  // --- FORM STATES ---
  const [weightInput, setWeightInput] = useState(75.0);
  
  const [activityTab, setActivityTab] = useState('today');
  const [isAddingActivity, setIsAddingActivity] = useState(false);
  const [activityName, setActivityName] = useState('');
  const [activityDuration, setActivityDuration] = useState(15);
  
  const [sleepTab, setSleepTab] = useState('today');
  const [isAddingSleep, setIsAddingSleep] = useState(false);
  const [sleepStart, setSleepStart] = useState('23:00');
  const [sleepEnd, setSleepEnd] = useState('07:00');

  // --- INITIALIZATION & PERSISTENCE ---
  useEffect(() => {
    const savedWeights = localStorage.getItem('icelog_weight_history');
    const savedActivities = localStorage.getItem('icelog_activity_history');
    const savedSleep = localStorage.getItem('icelog_sleep_history');

    if (savedWeights) {
      const parsed = JSON.parse(savedWeights);
      setWeightLogs(parsed);
      if (parsed.length > 0) setWeightInput(parseFloat(parsed[0].value));
    }
    if (savedActivities) setActivityLogs(JSON.parse(savedActivities));
    if (savedSleep) setSleepLogs(JSON.parse(savedSleep));
  }, []);

  const saveToLocal = (key, data) => {
    localStorage.setItem(key, JSON.stringify(data));
  };

  // --- DATE LOGIC ---
  const todayDateString = new Date().toISOString().split('T')[0];
  const todayActivities = activityLogs.filter(a => a.date === todayDateString);
  const todaySleep = sleepLogs.filter(s => s.date === todayDateString);

  // --- HANDLERS: WEIGHT ---
  const handleLogWeight = () => {
    const val = parseFloat(weightInput);
    if (isNaN(val)) return;

    const newLog = {
      id: Date.now().toString(),
      date: new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit' }),
      value: val.toFixed(1)
    };
    const updated = [newLog, ...weightLogs];
    setWeightLogs(updated);
    saveToLocal('icelog_weight_history', updated);
  };

  const handleDeleteWeight = (id) => {
    const updated = weightLogs.filter(w => w.id !== id);
    setWeightLogs(updated);
    saveToLocal('icelog_weight_history', updated);
  };

  // --- HANDLERS: ACTIVITY ---
  const handleAddActivity = () => {
    if (!activityName) return;
    const newLog = {
      id: Date.now().toString(),
      date: todayDateString,
      name: activityName,
      duration: parseInt(activityDuration) || 0
    };
    const updated = [...activityLogs, newLog];
    setActivityLogs(updated);
    saveToLocal('icelog_activity_history', updated);
    setIsAddingActivity(false);
    setActivityName('');
    setActivityDuration(15);
  };

  const handleDeleteActivity = (id) => {
    const updated = activityLogs.filter(a => a.id !== id);
    setActivityLogs(updated);
    saveToLocal('icelog_activity_history', updated);
  };

  // --- HANDLERS: SLEEP ---
  const calculateSleepDuration = (start, end) => {
    const [startH, startM] = start.split(':').map(Number);
    const [endH, endM] = end.split(':').map(Number);
    
    let startMin = startH * 60 + startM;
    let endMin = endH * 60 + endM;
    
    if (endMin <= startMin) endMin += 24 * 60; // Crossed midnight
    
    return ((endMin - startMin) / 60).toFixed(1);
  };

  const handleAddSleep = () => {
    const duration = calculateSleepDuration(sleepStart, sleepEnd);
    const newLog = {
      id: Date.now().toString(),
      date: todayDateString,
      start: sleepStart,
      end: sleepEnd,
      duration: duration
    };
    const updated = [...sleepLogs, newLog];
    setSleepLogs(updated);
    saveToLocal('icelog_sleep_history', updated);
    setIsAddingSleep(false);
  };

  const handleDeleteSleep = (id) => {
    const updated = sleepLogs.filter(s => s.id !== id);
    setSleepLogs(updated);
    saveToLocal('icelog_sleep_history', updated);
  };

  // --- RENDERERS ---

  const renderMenu = () => (
    <div className="flex flex-col gap-6 animate-fade-in">
      <div>
        <h2 className="text-3xl font-medium tracking-tight text-white mb-1">Metrics</h2>
        <p className="text-white/50 text-sm">Auxiliary data and recovery logs.</p>
      </div>

      <div className="flex flex-col gap-4">
        {/* Body Weight Card */}
        <div 
          onClick={() => setActiveView('weight')}
          className="p-6 rounded-[2rem] bg-cardBlack border border-white/5 shadow-lg flex justify-between items-center group cursor-pointer hover:border-neonBlue/30 transition-colors"
        >
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold text-neonBlue uppercase tracking-widest">Body Mass</span>
            <span className="font-medium text-white text-xl">Current Weight</span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="font-dot text-4xl text-white">{weightLogs.length > 0 ? weightLogs[0].value : '--'}</span>
            <span className="text-sm text-white/50 pl-1">kg</span>
          </div>
        </div>

        {/* Activity Card */}
        <div 
          onClick={() => setActiveView('activity')}
          className="p-6 rounded-[2rem] bg-cardBlack border border-white/5 shadow-lg flex justify-between items-center group cursor-pointer hover:border-neonPink/30 transition-colors"
        >
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold text-neonPink uppercase tracking-widest">Auxiliary Movement</span>
            <span className="font-medium text-white text-xl">Daily Logs</span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="font-dot text-4xl text-white">
              {todayActivities.reduce((sum, a) => sum + a.duration, 0)}
            </span>
            <span className="text-sm text-white/50 pl-1">min</span>
          </div>
        </div>

        {/* Sleep Card */}
        <div 
          onClick={() => setActiveView('sleep')}
          className="p-6 rounded-[2rem] bg-cardBlack border border-white/5 shadow-lg flex justify-between items-center group cursor-pointer hover:border-neonPurple/30 transition-colors"
        >
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold text-neonPurple uppercase tracking-widest">Recovery Cycle</span>
            <span className="font-medium text-white text-xl">Sleep Logs</span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="font-dot text-4xl text-white">
              {todaySleep.length > 0 ? todaySleep.reduce((sum, s) => sum + parseFloat(s.duration), 0).toFixed(1) : '--'}
            </span>
            <span className="text-sm text-white/50 pl-1">hrs</span>
          </div>
        </div>
      </div>
    </div>
  );

  const renderWeight = () => (
    <div className="flex flex-col gap-6 animate-fade-in">
      <div className="flex items-center gap-4">
        <button onClick={() => setActiveView('menu')} className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white hover:bg-white/10 transition-colors">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6"/></svg>
        </button>
        <h2 className="text-2xl font-medium tracking-tight text-white">Body Mass</h2>
      </div>

      <div className="p-6 rounded-[2rem] bg-cardBlack border border-white/5 shadow-lg flex flex-col gap-5">
        <h3 className="text-[10px] font-bold text-neonBlue uppercase tracking-widest">Update Metrics</h3>
        
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between bg-black/40 rounded-2xl p-2 border border-white/5">
            <button onClick={() => setWeightInput(w => parseFloat((Number(w) - 0.1).toFixed(1)))} className="w-12 h-12 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-white text-xl transition-colors">−</button>
            <div className="flex items-baseline gap-1">
              <input 
                type="number"
                step="0.1"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="font-dot text-4xl text-white bg-transparent outline-none text-center w-28 placeholder-white/30 appearance-none [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
              <span className="text-xs text-white/40 uppercase tracking-widest">kg</span>
            </div>
            <button onClick={() => setWeightInput(w => parseFloat((Number(w) + 0.1).toFixed(1)))} className="w-12 h-12 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-white text-xl transition-colors">+</button>
          </div>
          
          <button 
            onClick={handleLogWeight}
            className="w-full py-4 rounded-2xl bg-neonBlue/20 text-neonBlue font-bold hover:bg-neonBlue/30 transition-colors border border-neonBlue/30 shadow-[0_0_15px_rgba(30,58,138,0.2)]"
          >
            LOG WEIGHT
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="text-xs font-bold text-white/40 uppercase tracking-widest mb-2 px-2">History</h3>
        {weightLogs.length === 0 ? (
           <div className="text-center py-10 border border-dashed border-white/10 rounded-[2rem] text-white/30 text-sm">No historical data.</div>
        ) : (
          weightLogs.map(log => (
            <div key={log.id} className="p-4 rounded-2xl bg-cardBlack border border-white/5 flex justify-between items-center group">
              <span className="text-sm font-medium text-white/70">{log.date}</span>
              <div className="flex items-center gap-4">
                <div className="flex items-baseline gap-1">
                  <span className="font-dot text-2xl text-neonBlue">{log.value}</span>
                  <span className="text-[10px] text-white/30 uppercase tracking-widest">kg</span>
                </div>
                <button onClick={() => handleDeleteWeight(log.id)} className="text-white/20 hover:text-neonRed transition-colors">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );

  const renderActivity = () => (
    <div className="flex flex-col gap-6 animate-fade-in">
      <div className="flex justify-between items-end px-2">
        <div className="flex items-center gap-4">
          <button onClick={() => setActiveView('menu')} className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white hover:bg-white/10 transition-colors">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6"/></svg>
          </button>
          <h2 className="text-2xl font-medium tracking-tight text-white">Movement</h2>
        </div>
        <div className="flex bg-cardBlack border border-white/10 rounded-xl overflow-hidden p-1">
          <button onClick={() => setActivityTab('today')} className={`px-4 py-1.5 text-xs font-bold uppercase tracking-widest rounded-lg transition-colors ${activityTab === 'today' ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white/60'}`}>Today</button>
          <button onClick={() => setActivityTab('history')} className={`px-4 py-1.5 text-xs font-bold uppercase tracking-widest rounded-lg transition-colors ${activityTab === 'history' ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white/60'}`}>History</button>
        </div>
      </div>

      {activityTab === 'today' ? (
        <div className="flex flex-col gap-4">
          {todayActivities.length === 0 && !isAddingActivity && (
            <div className="text-center py-10 border border-dashed border-white/10 rounded-[2rem] text-white/30 text-sm">
              No movement logged today.
            </div>
          )}

          {todayActivities.map(activity => (
            <div key={activity.id} className="p-4 rounded-2xl bg-cardBlack border border-white/5 flex justify-between items-center group">
              <span className="text-white font-medium">{activity.name}</span>
              <div className="flex items-center gap-4">
                <span className="text-neonPink font-dot text-2xl">{activity.duration} <span className="text-[10px] text-white/40 uppercase tracking-widest font-sans">min</span></span>
                <button onClick={() => handleDeleteActivity(activity.id)} className="text-white/20 hover:text-neonRed transition-colors">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
                </button>
              </div>
            </div>
          ))}

          {isAddingActivity ? (
            <div className="p-5 rounded-2xl bg-black/80 border border-neonPink/30 flex flex-col gap-5 mt-2">
              <input 
                type="text" placeholder="Activity (e.g. Yoga, Basketball)" value={activityName} onChange={(e) => setActivityName(e.target.value)}
                className="w-full bg-transparent border-b border-white/10 pb-2 text-white placeholder-white/30 outline-none focus:border-neonPink transition-colors font-bold"
              />
              <div className="flex flex-col gap-2">
                <label className="text-[10px] text-white/40 uppercase tracking-wider text-center">Duration (Minutes)</label>
                <div className="flex items-center justify-between bg-black/40 rounded-xl p-1 border border-white/5">
                  <button onClick={() => setActivityDuration(d => Math.max(1, Number(d) - 5))} className="w-12 h-12 rounded-lg bg-white/5 hover:bg-white/10 text-white transition-colors">−</button>
                  <input 
                    type="number"
                    value={activityDuration}
                    onChange={(e) => setActivityDuration(e.target.value)}
                    className="font-dot text-3xl text-neonPink bg-transparent outline-none text-center w-20 appearance-none [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <button onClick={() => setActivityDuration(d => Number(d) + 5)} className="w-12 h-12 rounded-lg bg-white/5 hover:bg-white/10 text-white transition-colors">+</button>
                </div>
              </div>
              <div className="flex gap-2 mt-2">
                <button onClick={() => setIsAddingActivity(false)} className="flex-1 py-3 rounded-xl border border-white/10 text-white/50 text-sm font-bold">Cancel</button>
                <button onClick={handleAddActivity} className="flex-1 py-3 rounded-xl bg-neonPink text-white text-sm font-bold shadow-lg">Save Log</button>
              </div>
            </div>
          ) : (
            <button onClick={() => setIsAddingActivity(true)} className="mt-2 py-5 rounded-[2rem] border border-dashed border-white/20 text-white/50 font-bold hover:border-white/40 hover:text-white transition-all text-sm uppercase tracking-widest">
              + Add Movement
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {activityLogs.length === 0 ? (
            <div className="text-center py-10 border border-dashed border-white/10 rounded-[2rem] text-white/30 text-sm">No historical data.</div>
          ) : (
            [...new Set(activityLogs.map(m => m.date))].sort((a, b) => new Date(b) - new Date(a)).map(dateStr => {
              const dateLogs = activityLogs.filter(m => m.date === dateStr);
              return (
                <div key={dateStr} className="flex flex-col gap-3">
                  <h3 className="text-xs font-bold text-white/40 uppercase tracking-widest sticky top-0 bg-[#111] py-2 z-10">
                    {new Date(dateStr).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
                  </h3>
                  {dateLogs.map(log => (
                    <div key={log.id} className="p-4 rounded-2xl bg-cardBlack border border-white/5 flex justify-between items-center">
                      <span className="text-white/90 text-sm font-medium">{log.name}</span>
                      <span className="text-neonPink font-dot text-lg">{log.duration} <span className="text-[10px] text-white/40 uppercase tracking-widest font-sans">min</span></span>
                    </div>
                  ))}
                </div>
              )
            })
          )}
        </div>
      )}
    </div>
  );

  const renderSleep = () => (
    <div className="flex flex-col gap-6 animate-fade-in">
      <div className="flex justify-between items-end px-2">
        <div className="flex items-center gap-4">
          <button onClick={() => setActiveView('menu')} className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white hover:bg-white/10 transition-colors">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6"/></svg>
          </button>
          <h2 className="text-2xl font-medium tracking-tight text-white">Recovery</h2>
        </div>
        <div className="flex bg-cardBlack border border-white/10 rounded-xl overflow-hidden p-1">
          <button onClick={() => setSleepTab('today')} className={`px-4 py-1.5 text-xs font-bold uppercase tracking-widest rounded-lg transition-colors ${sleepTab === 'today' ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white/60'}`}>Today</button>
          <button onClick={() => setSleepTab('history')} className={`px-4 py-1.5 text-xs font-bold uppercase tracking-widest rounded-lg transition-colors ${sleepTab === 'history' ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white/60'}`}>History</button>
        </div>
      </div>

      {sleepTab === 'today' ? (
        <div className="flex flex-col gap-4">
          {todaySleep.length === 0 && !isAddingSleep && (
            <div className="text-center py-10 border border-dashed border-white/10 rounded-[2rem] text-white/30 text-sm">
              No sleep logged today.
            </div>
          )}

          {todaySleep.map(log => (
            <div key={log.id} className="p-5 rounded-[1.5rem] bg-cardBlack border border-white/5 flex flex-col gap-2 relative group">
              <div className="flex justify-between items-start">
                <span className="text-[10px] font-bold text-neonPurple uppercase tracking-widest">Sleep Cycle</span>
                <button onClick={() => handleDeleteSleep(log.id)} className="text-white/20 hover:text-neonRed transition-colors">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
                </button>
              </div>
              <div className="flex items-center gap-4 mt-2">
                <span className="text-white/80 font-dot text-xl">{log.start}</span>
                <span className="text-white/30">→</span>
                <span className="text-white/80 font-dot text-xl">{log.end}</span>
                <span className="ml-auto text-neonPurple font-dot text-3xl">{log.duration}<span className="text-xs uppercase font-sans tracking-widest opacity-50 ml-1">hrs</span></span>
              </div>
            </div>
          ))}

          {isAddingSleep ? (
            <div className="p-5 rounded-[2rem] bg-black/80 border border-neonPurple/30 flex flex-col gap-5 mt-2">
              <div className="flex gap-4">
                <div className="flex-1 flex flex-col gap-1">
                  <label className="text-[10px] text-neonPurple uppercase tracking-wider">Fell Asleep</label>
                  <input type="time" value={sleepStart} onChange={(e) => setSleepStart(e.target.value)}
                    className="bg-cardBlack border border-white/5 rounded-xl px-3 py-3 text-white outline-none focus:border-neonPurple font-dot text-xl text-center" />
                </div>
                <div className="flex-1 flex flex-col gap-1">
                  <label className="text-[10px] text-neonPurple uppercase tracking-wider">Woke Up</label>
                  <input type="time" value={sleepEnd} onChange={(e) => setSleepEnd(e.target.value)}
                    className="bg-cardBlack border border-white/5 rounded-xl px-3 py-3 text-white outline-none focus:border-neonPurple font-dot text-xl text-center" />
                </div>
              </div>
              <div className="flex gap-2 mt-2">
                <button onClick={() => setIsAddingSleep(false)} className="flex-1 py-3 rounded-xl border border-white/10 text-white/50 text-sm font-bold">Cancel</button>
                <button onClick={handleAddSleep} className="flex-1 py-3 rounded-xl bg-neonPurple text-white text-sm font-bold shadow-lg">Save Log</button>
              </div>
            </div>
          ) : (
            <button onClick={() => setIsAddingSleep(true)} className="mt-2 py-5 rounded-[2rem] border border-dashed border-white/20 text-white/50 font-bold hover:border-white/40 hover:text-white transition-all text-sm uppercase tracking-widest">
              + Log Sleep
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {sleepLogs.length === 0 ? (
            <div className="text-center py-10 border border-dashed border-white/10 rounded-[2rem] text-white/30 text-sm">No historical data.</div>
          ) : (
            [...new Set(sleepLogs.map(m => m.date))].sort((a, b) => new Date(b) - new Date(a)).map(dateStr => {
              const dateLogs = sleepLogs.filter(m => m.date === dateStr);
              return (
                <div key={dateStr} className="flex flex-col gap-3">
                  <h3 className="text-xs font-bold text-white/40 uppercase tracking-widest sticky top-0 bg-[#111] py-2 z-10">
                    {new Date(dateStr).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
                  </h3>
                  {dateLogs.map(log => (
                    <div key={log.id} className="p-4 rounded-2xl bg-cardBlack border border-white/5 flex justify-between items-center">
                      <div className="flex items-center gap-2 text-white/70 font-dot text-sm">
                        {log.start} <span className="text-white/30">→</span> {log.end}
                      </div>
                      <span className="text-neonPurple font-dot text-xl">{log.duration} <span className="text-[10px] text-white/40 uppercase tracking-widest font-sans">hrs</span></span>
                    </div>
                  ))}
                </div>
              )
            })
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="flex flex-col h-full px-4 py-6 overflow-y-auto no-scrollbar pb-32">
      {activeView === 'menu' && renderMenu()}
      {activeView === 'weight' && renderWeight()}
      {activeView === 'activity' && renderActivity()}
      {activeView === 'sleep' && renderSleep()}
    </div>
  );
}