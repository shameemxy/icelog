import { useState, useEffect } from 'react';

export default function Workouts() {
  // Mocking the data structure from your spec
  const exercise = {
    name: "Push-up Cluster",
    targetSets: [15, 12, 10, 8],
    restTime: 45 // seconds
  };

  const [activeSet, setActiveSet] = useState(0);
  const [actualReps, setActualReps] = useState([...exercise.targetSets]);
  const [completedSets, setCompletedSets] = useState([]);
  
  // Timer State
  const [isResting, setIsResting] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);

  // The Timer Countdown Logic
  useEffect(() => {
    let interval;
    if (isResting && timeLeft > 0) {
      interval = setInterval(() => setTimeLeft((t) => t - 1), 1000);
    } else if (isResting && timeLeft === 0) {
      setIsResting(false);
      // Here we would trigger the notification sound
    }
    return () => clearInterval(interval);
  }, [isResting, timeLeft]);

  const handleCompleteSet = (index) => {
    if (!completedSets.includes(index)) {
      setCompletedSets([...completedSets, index]);
      
      // If it's not the last set, trigger the rest timer
      if (index < exercise.targetSets.length - 1) {
        setIsResting(true);
        setTimeLeft(exercise.restTime);
        setActiveSet(index + 1);
      }
    }
  };

  const updateReps = (index, value) => {
    const newReps = [...actualReps];
    newReps[index] = value;
    setActualReps(newReps);
  };

  // Format time for the clock (e.g., 45 -> 00:45)
  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="mx-6 pb-8 h-full flex flex-col gap-6">
      
      {/* Header Info */}
      <div className="flex flex-col items-center mt-4">
        <span className="text-neonPink text-xs font-bold uppercase tracking-widest mb-1">Current Exercise</span>
        <h2 className="text-2xl font-semibold tracking-tight text-white">{exercise.name}</h2>
      </div>

      {/* The Dynamic Timer Display */}
      <div className={`rounded-[2.5rem] p-8 flex flex-col items-center justify-center transition-all duration-500 shadow-lg relative overflow-hidden ${
        isResting 
          ? 'bg-gradient-to-br from-neonOrange to-neonRed shadow-[0_0_40px_rgba(234,88,12,0.3)]' 
          : 'bg-cardBlack border border-white/10'
      }`}>
        <div className="arcs-bg absolute inset-0 opacity-30"></div>
        <span className="text-sm font-medium z-10 text-white/80 uppercase tracking-wider">
          {isResting ? "Rest Period" : "Ready"}
        </span>
        <div className="font-dot text-6xl tracking-widest mt-2 z-10">
          {isResting ? formatTime(timeLeft) : "--:--"}
        </div>
        {isResting && (
          <button 
            onClick={() => setIsResting(false)}
            className="mt-4 px-6 py-2 rounded-full bg-white/20 hover:bg-white/30 text-white text-sm font-semibold z-10 backdrop-blur-md transition-colors"
          >
            Skip Rest
          </button>
        )}
      </div>

      {/* Set Tracker List */}
      <div className="flex flex-col gap-3">
        {exercise.targetSets.map((target, index) => {
          const isCompleted = completedSets.includes(index);
          const isActive = activeSet === index && !isCompleted;

          return (
            <div 
              key={index}
              className={`rounded-3xl p-4 flex items-center justify-between transition-all duration-300 ${
                isCompleted ? 'bg-white/5 opacity-50' : 
                isActive ? 'bg-neonBlue shadow-[0_0_20px_rgba(30,58,138,0.4)]' : 'bg-cardBlack border border-white/5'
              }`}
            >
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-white/90">Set {index + 1}</span>
                <span className="text-xs text-white/50">Target: {target}</span>
              </div>

              <div className="flex items-center gap-4">
                {/* Input for Actual Reps */}
                <input 
                  type="number" 
                  value={actualReps[index]}
                  onChange={(e) => updateReps(index, parseInt(e.target.value) || 0)}
                  disabled={isCompleted}
                  className="w-16 bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-center font-dot text-xl text-white outline-none focus:border-white/50 disabled:opacity-50"
                />

                {/* Complete Set Button */}
                <button 
                  onClick={() => handleCompleteSet(index)}
                  disabled={isCompleted}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                    isCompleted ? 'bg-green-500 text-white' : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {isCompleted ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M20 6L9 17l-5-5"/></svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M12 5v14"/></svg>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
}