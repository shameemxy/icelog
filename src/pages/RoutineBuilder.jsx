import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

export default function RoutineBuilder() {
  const [loading, setLoading] = useState(true);
  const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  
  // --- DATABASE & PERSISTENCE STATES ---
  const [restDays, setRestDays] = useState([]);
  const [overriddenRestDays, setOverriddenRestDays] = useState([]);
  
  const [customDayNames, setCustomDayNames] = useState({});
  const [exercises, setExercises] = useState([]);
  const [activeDay, setActiveDay] = useState('Mon');
  
  // --- LIVE TRAINING STATES ---
  const [isTrainingLive, setIsTrainingLive] = useState(false);
  const [expandedExerciseId, setExpandedExerciseId] = useState(null);
  const [activeRest, setActiveRest] = useState(null); 

  // --- FORM STATES ---
  const [isAdding, setIsAdding] = useState(false);
  const [newExName, setNewExName] = useState('');
  const [newExSets, setNewExSets] = useState(3);
  const [newExReps, setNewExReps] = useState(12);
  const [newExRest, setNewExRest] = useState(60);

  // --- CUSTOM MODAL STATES ---
  const [showRestModal, setShowRestModal] = useState(false);
  const [showTimerModal, setShowTimerModal] = useState(false);
  const [hideRestWarning, setHideRestWarning] = useState(false); // Checkbox state
  const [hideTimerWarning, setHideTimerWarning] = useState(false); // Checkbox state

  // --- INITIALIZATION & PERSISTENCE ---
  useEffect(() => {
    const loadSystemData = async () => {
      // 1. Fetch Rest Days from Supabase
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data } = await supabase.from('users').select('health_dna').eq('id', session.user.id).single();
        if (data?.health_dna?.rest_days) setRestDays(data.health_dna.rest_days);
      }

      // 2. Load Routine Data from Local Storage (Survives Refresh)
      const savedExercises = localStorage.getItem('icelog_exercises');
      const savedNames = localStorage.getItem('icelog_day_names');
      if (savedExercises) setExercises(JSON.parse(savedExercises));
      if (savedNames) setCustomDayNames(JSON.parse(savedNames));

      setLoading(false);
    };
    loadSystemData();
  }, []);

  // Save exercises & names whenever they change
  useEffect(() => {
    if (!loading) {
      localStorage.setItem('icelog_exercises', JSON.stringify(exercises));
      localStorage.setItem('icelog_day_names', JSON.stringify(customDayNames));
    }
  }, [exercises, customDayNames, loading]);

  const activeExercises = exercises.filter(ex => ex.day === activeDay);
  const isCurrentDayRestDay = restDays.includes(activeDay) && !overriddenRestDays.includes(activeDay);

  // --- TIMER LOGIC ---
  useEffect(() => {
    let interval;
    if (activeRest && activeRest.isRunning && activeRest.time > 0) {
      interval = setInterval(() => setActiveRest(prev => ({ ...prev, time: prev.time - 1 })), 1000);
    } else if (activeRest && activeRest.time === 0) {
      setActiveRest(null);
    }
    return () => clearInterval(interval);
  }, [activeRest]);

  // --- STRICT MODAL HANDLERS ---
  const triggerSkipTimer = () => {
    const isMuted = localStorage.getItem('icelog_mute_timer_warning') === 'true';
    if (isMuted) {
      setActiveRest(null);
    } else {
      setShowTimerModal(true);
    }
  };

  const confirmSkipTimer = () => {
    if (hideTimerWarning) localStorage.setItem('icelog_mute_timer_warning', 'true');
    setActiveRest(null);
    setShowTimerModal(false);
  };

  const triggerOverrideRest = () => {
    const isMuted = localStorage.getItem('icelog_mute_rest_warning') === 'true';
    if (isMuted) {
      setOverriddenRestDays([...overriddenRestDays, activeDay]);
    } else {
      setShowRestModal(true);
    }
  };

  const confirmOverrideRest = () => {
    if (hideRestWarning) localStorage.setItem('icelog_mute_rest_warning', 'true');
    setOverriddenRestDays([...overriddenRestDays, activeDay]);
    setShowRestModal(false);
  };

  // --- WORKOUT LOGIC ---
  const handleCompleteSet = (exerciseId, setIndex, restTime) => {
    if (!isTrainingLive || activeRest?.isRunning) return; 

    const updatedExercises = exercises.map(ex => {
      if (ex.id === exerciseId) {
        const newCompleted = [...(ex.completedSets || [])];
        newCompleted[setIndex] = true;
        return { ...ex, completedSets: newCompleted };
      }
      return ex;
    });
    setExercises(updatedExercises);
    setActiveRest({ time: restTime, isRunning: true });
  };

  const handleDayRename = (day, newName) => {
    setCustomDayNames(prev => ({ ...prev, [day]: newName }));
  };

  const handleAddExercise = () => {
    if (!newExName) return;
    const targetRepsArray = Array(parseInt(newExSets)).fill(parseInt(newExReps));
    const newExercise = {
      id: Date.now().toString(),
      day: activeDay,
      name: newExName,
      sets: parseInt(newExSets),
      targetReps: targetRepsArray,
      rest: parseInt(newExRest),
      completedSets: Array(parseInt(newExSets)).fill(false)
    };
    setExercises([...exercises, newExercise]);
    setNewExName('');
    setIsAdding(false);
  };

  const handleDelete = (id) => {
    if (isTrainingLive) return;
    setExercises(exercises.filter(ex => ex.id !== id));
  };

  const toggleTrainingMode = () => {
    if (isCurrentDayRestDay) return; 
    if (isTrainingLive) {
      // Reset sets if turning off live mode
      const resetExercises = exercises.map(ex => ({ ...ex, completedSets: Array(ex.sets).fill(false) }));
      setExercises(resetExercises);
      setActiveRest(null);
    }
    setIsTrainingLive(!isTrainingLive);
    setExpandedExerciseId(null);
    setIsAdding(false);
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  if (loading) return <div className="h-full flex items-center justify-center text-white/50">ACCESSING PROTOCOLS...</div>;

  return (
    <div className="flex flex-col h-full px-4 py-6 overflow-y-auto no-scrollbar gap-6 pb-24 relative">
      
      {/* 1. TIMER WARNING MODAL */}
      {showTimerModal && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6 animate-fade-in">
          <div className="bg-cardBlack border border-neonOrange/50 rounded-[2rem] p-6 flex flex-col gap-6 w-full shadow-[0_0_30px_rgba(234,88,12,0.2)]">
            <div>
              <h3 className="text-xl font-bold text-neonOrange tracking-tight mb-2">Protocol Warning</h3>
              <p className="text-white/70 text-sm leading-relaxed">Skipping rest disrupts ATP replenishment and compromises hypertrophic recovery. Are you sure you want to override the timer?</p>
            </div>
            
            <label className="flex items-center gap-3 cursor-pointer group">
              <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${hideTimerWarning ? 'bg-neonOrange border-neonOrange' : 'border-white/30 group-hover:border-white/60'}`}>
                {hideTimerWarning && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="text-black"><path d="M20 6L9 17l-5-5"/></svg>}
              </div>
              <span className="text-xs font-bold uppercase tracking-widest text-white/50 group-hover:text-white/80 transition-colors">Do not show again</span>
            </label>
            
            <div className="flex gap-3 mt-2">
              <button onClick={() => setShowTimerModal(false)} className="flex-1 py-3 rounded-xl border border-white/10 text-white text-sm font-semibold hover:bg-white/5 transition-colors">Cancel</button>
              <button onClick={confirmSkipTimer} className="flex-1 py-3 rounded-xl bg-neonOrange text-white text-sm font-semibold hover:bg-neonOrange/80 transition-colors shadow-lg">Skip Timer</button>
            </div>
          </div>
        </div>
      )}

      {/* 2. REST DAY WARNING MODAL */}
      {showRestModal && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6 animate-fade-in">
          <div className="bg-cardBlack border border-neonRed/50 rounded-[2rem] p-6 flex flex-col gap-6 w-full shadow-[0_0_30px_rgba(153,27,27,0.3)]">
            <div>
              <h3 className="text-xl font-bold text-neonRed tracking-tight mb-2">Overtraining Alert</h3>
              <p className="text-white/70 text-sm leading-relaxed">Muscles grow during rest, not in the gym. Bypassing your designated recovery day increases injury risk. Override schedule?</p>
            </div>
            
            <label className="flex items-center gap-3 cursor-pointer group">
              <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${hideRestWarning ? 'bg-neonRed border-neonRed' : 'border-white/30 group-hover:border-white/60'}`}>
                {hideRestWarning && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="text-white"><path d="M20 6L9 17l-5-5"/></svg>}
              </div>
              <span className="text-xs font-bold uppercase tracking-widest text-white/50 group-hover:text-white/80 transition-colors">Do not show again</span>
            </label>
            
            <div className="flex gap-3 mt-2">
              <button onClick={() => setShowRestModal(false)} className="flex-1 py-3 rounded-xl border border-white/10 text-white text-sm font-semibold hover:bg-white/5 transition-colors">Maintain Rest</button>
              <button onClick={confirmOverrideRest} className="flex-1 py-3 rounded-xl bg-neonRed text-white text-sm font-semibold hover:bg-neonRed/80 transition-colors shadow-lg">Skip Rest Day</button>
            </div>
          </div>
        </div>
      )}

      {/* Global Rest Timer Overlay */}
      {activeRest && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-neonOrange text-white px-6 py-3 rounded-full shadow-[0_0_30px_rgba(234,88,12,0.5)] flex items-center gap-4 font-dot text-2xl">
          REST: {formatTime(activeRest.time)}
          <button onClick={triggerSkipTimer} className="text-sm font-sans font-bold bg-black/20 px-3 py-1 rounded-full hover:bg-black/40 transition-colors">SKIP</button>
        </div>
      )}

      {/* Header & Day Selector */}
      <div className="flex flex-col gap-4">
        <h2 className="text-3xl font-medium tracking-tight text-white px-2">Protocol</h2>
        
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2 shrink-0 px-2">
          {daysOfWeek.map(day => {
            const hasExercises = exercises.some(ex => ex.day === day);
            const isRest = restDays.includes(day) && !overriddenRestDays.includes(day);
            return (
              <button 
                key={day}
                onClick={() => !isTrainingLive && setActiveDay(day)}
                className={`px-5 py-3 rounded-2xl text-xs font-bold uppercase tracking-widest shrink-0 transition-all ${
                  activeDay === day 
                    ? 'bg-white text-black shadow-[0_0_15px_rgba(255,255,255,0.4)]' 
                    : isRest
                      ? 'bg-black/50 border border-neonRed/30 text-neonRed/70'
                      : hasExercises 
                        ? 'bg-cardBlack border border-neonBlue/30 text-white/80' 
                        : 'bg-cardBlack border border-white/5 text-white/40'
                } ${isTrainingLive && activeDay !== day ? 'opacity-20 pointer-events-none' : ''}`}
              >
                {day}
              </button>
            )
          })}
        </div>
      </div>

      {/* STRICT REST DAY LOCK SCREEN */}
      {isCurrentDayRestDay ? (
        <div className="mt-6 px-6 py-12 rounded-[2.5rem] bg-gradient-to-b from-neonRed/10 to-transparent border border-neonRed/20 flex flex-col items-center justify-center text-center gap-6 shadow-[0_0_40px_rgba(153,27,27,0.1)]">
          <div className="w-20 h-20 rounded-full bg-neonRed/10 flex items-center justify-center border border-neonRed/30">
             <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-neonRed"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
          </div>
          <div>
            <h3 className="text-2xl font-bold text-white mb-2 tracking-tight">Recovery Phase Locked</h3>
            <p className="text-white/50 text-sm max-w-[260px] mx-auto leading-relaxed">Central nervous system recovery is mandated by your settings. Protocol editing is disabled.</p>
          </div>
          <button onClick={triggerOverrideRest} className="mt-4 px-8 py-4 rounded-xl bg-neonRed/10 border border-neonRed/50 text-neonRed text-xs font-bold uppercase tracking-widest hover:bg-neonRed hover:text-white transition-all shadow-lg">
            SKIP REST DAY
          </button>
        </div>
      ) : (
        <>
          {/* Active Day Custom Name Input (Persisted) */}
          <div className="px-2">
            <input 
              type="text" 
              placeholder={`${activeDay} (e.g. Chest Day)`}
              value={customDayNames[activeDay] || ''}
              onChange={(e) => handleDayRename(activeDay, e.target.value)}
              disabled={isTrainingLive}
              className="w-full bg-transparent border-b border-white/10 pb-2 text-white/90 text-xl font-bold outline-none focus:border-neonBlue transition-colors disabled:opacity-50 placeholder-white/20"
            />
          </div>

          {/* Active Training Guard Toggle */}
          <div className="mx-2 flex items-center justify-between p-5 rounded-[2rem] bg-cardBlack border border-white/5 shadow-lg">
            <div className="flex flex-col">
              <span className="text-sm font-bold text-white/90">{isTrainingLive ? 'LIVE TRACKING ACTIVE' : 'EDIT MODE'}</span>
              <span className="text-[10px] text-white/40 uppercase tracking-widest">{isTrainingLive ? 'Editing disabled' : 'Toggle to start workout'}</span>
            </div>
            <div 
              onClick={toggleTrainingMode}
              className={`w-14 h-8 rounded-full p-1 flex cursor-pointer transition-all ${isTrainingLive ? 'bg-neonBlue justify-end shadow-[0_0_20px_rgba(30,58,138,0.4)]' : 'bg-white/10 justify-start'}`}
            >
              <div className="w-6 h-6 rounded-full shadow-sm bg-white"></div>
            </div>
          </div>

          {/* Exercise List */}
          <div className="flex flex-col gap-3 px-2">
            {activeExercises.length === 0 && !isAdding ? (
              <div className="text-center py-10 border border-dashed border-white/10 rounded-[2rem] text-white/30 text-sm">
                No targets set for {customDayNames[activeDay] || activeDay}.
              </div>
            ) : (
              activeExercises.map((ex, index) => {
                const isExpanded = expandedExerciseId === ex.id;
                const allCompleted = ex.completedSets?.every(v => v === true);

                return (
                  <div key={ex.id} className={`p-5 rounded-[1.5rem] border flex flex-col gap-4 transition-all ${allCompleted ? 'bg-white/5 border-white/5 opacity-50' : 'bg-cardBlack border-white/10'} ${isExpanded ? 'border-neonBlue/50 shadow-lg' : ''}`}>
                    <div 
                      className="flex justify-between items-start cursor-pointer"
                      onClick={() => setExpandedExerciseId(isExpanded ? null : ex.id)}
                    >
                      <div className="flex gap-3 items-center">
                        <span className={`font-dot text-lg ${isTrainingLive ? 'text-neonBlue' : 'text-white/30'}`}>0{index + 1}</span>
                        <div className="flex flex-col">
                          <h4 className="text-white font-medium text-lg leading-tight">{ex.name}</h4>
                          <span className="text-[10px] text-white/40 uppercase tracking-widest mt-1">
                            {ex.sets} Sets • {ex.targetReps[0]} Reps • {ex.rest}s Rest
                          </span>
                        </div>
                      </div>
                      {!isTrainingLive && (
                        <button onClick={(e) => { e.stopPropagation(); handleDelete(ex.id); }} className="text-white/20 hover:text-neonRed transition-colors p-2 -mr-2">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
                        </button>
                      )}
                    </div>

                    {isExpanded && (
                      <div className="flex flex-col gap-2 mt-2 pt-4 border-t border-white/10">
                        {Array.from({ length: ex.sets }).map((_, setIdx) => {
                          const isSetCompleted = ex.completedSets?.[setIdx];
                          // STRICT GUARD: Button is disabled if a timer is actively running
                          const isButtonLocked = !isTrainingLive || isSetCompleted || activeRest?.isRunning;

                          return (
                            <div key={setIdx} className={`flex items-center justify-between p-3 rounded-xl border ${isSetCompleted ? 'bg-neonBlue/10 border-neonBlue/30 text-neonBlue' : 'bg-black/50 border-white/5 text-white/70'}`}>
                              <span className="text-sm font-bold uppercase tracking-widest">Set {setIdx + 1}</span>
                              <div className="flex items-center gap-4">
                                <span className="font-dot text-xl">{ex.targetReps[setIdx]} <span className="text-xs uppercase font-sans tracking-widest opacity-50">Reps</span></span>
                                
                                <button 
                                  onClick={() => handleCompleteSet(ex.id, setIdx, ex.rest)}
                                  disabled={isButtonLocked}
                                  className={`w-8 h-8 rounded-md flex items-center justify-center transition-all ${
                                    isButtonLocked && !isSetCompleted ? 'opacity-20 cursor-not-allowed border border-white/20' : 
                                    isSetCompleted ? 'bg-neonBlue text-white shadow-[0_0_10px_rgba(30,58,138,0.5)]' : 'bg-white/10 hover:bg-white/20 border border-white/10'
                                  }`}
                                >
                                  {isSetCompleted ? (
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M20 6L9 17l-5-5"/></svg>
                                  ) : (
                                    <div className="w-2 h-2 rounded-full bg-white/50"></div>
                                  )}
                                </button>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })
            )}

            {!isTrainingLive && (
              isAdding ? (
                <div className="p-5 rounded-[2rem] bg-black/80 border border-white/20 flex flex-col gap-4 mt-2">
                  <input 
                    type="text" 
                    placeholder="Exercise Name" 
                    value={newExName}
                    onChange={(e) => setNewExName(e.target.value)}
                    className="w-full bg-transparent border-b border-white/10 pb-2 text-white placeholder-white/30 outline-none focus:border-white transition-colors font-bold"
                  />
                  <div className="grid grid-cols-3 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-white/40 uppercase tracking-wider">Sets</label>
                      <input type="number" value={newExSets} onChange={(e) => setNewExSets(e.target.value)} className="bg-cardBlack border border-white/5 rounded-xl px-3 py-2 text-white outline-none font-dot text-lg text-center" />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-white/40 uppercase tracking-wider">Reps</label>
                      <input type="number" value={newExReps} onChange={(e) => setNewExReps(e.target.value)} className="bg-cardBlack border border-white/5 rounded-xl px-3 py-2 text-white outline-none font-dot text-lg text-center" />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-white/40 uppercase tracking-wider">Rest (s)</label>
                      <input type="number" step="15" value={newExRest} onChange={(e) => setNewExRest(e.target.value)} className="bg-cardBlack border border-white/5 rounded-xl px-3 py-2 text-neonOrange outline-none font-dot text-lg text-center" />
                    </div>
                  </div>
                  <div className="flex gap-2 mt-2">
                    <button onClick={() => setIsAdding(false)} className="flex-1 py-3 rounded-xl border border-white/10 text-white/50 text-sm font-bold">Cancel</button>
                    <button onClick={handleAddExercise} className="flex-1 py-3 rounded-xl bg-white text-black text-sm font-bold shadow-lg">Add Target</button>
                  </div>
                </div>
              ) : (
                <button 
                  onClick={() => setIsAdding(true)}
                  className="mt-2 py-5 rounded-[2rem] border border-dashed border-white/20 text-white/50 font-bold hover:border-white/40 hover:text-white transition-all flex items-center justify-center gap-2 text-sm"
                >
                  + ADD EXERCISE
                </button>
              )
            )}
          </div>
        </>
      )}

    </div>
  );
}