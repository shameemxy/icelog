import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  // --- WIDGET DATA STATE ---
  const [liveData, setLiveData] = useState({
    protocolName: '---',
    targetsPending: 0,
    hasExercises: false,
    calories: 0,
    velocity: 0,
    sleep: '--',
    weight: '--'
  });

  // --- UI & LAYOUT STATE ---
  const [isEditing, setIsEditing] = useState(false);
  const [customText, setCustomText] = useState('STAY RELENTLESS.');
  const [customImages, setCustomImages] = useState([]);
  const [currentImgIndex, setCurrentImgIndex] = useState(0);
  const [deferredPrompt, setDeferredPrompt] = useState(null);

  const PERMANENT_WIDGETS = ['protocol', 'fuel', 'streak'];
  const OPTIONAL_WIDGETS = ['motivation', 'sleep', 'weight'];
  
  const [layout, setLayout] = useState(['motivation', 'protocol', 'fuel', 'streak']);
  const availableWidgets = OPTIONAL_WIDGETS.filter(w => !layout.includes(w));

  const dragItem = useRef(null);
  const dragOverItem = useRef(null);

  // --- INITIALIZATION & DATA FETCHING ---
  useEffect(() => {
    // 1. Load Layout & Motivation Settings
    const savedLayout = localStorage.getItem('icelog_layout');
    const savedText = localStorage.getItem('icelog_motivation_text');
    const savedImages = localStorage.getItem('icelog_motivation_images');
    if (savedLayout) setLayout(JSON.parse(savedLayout));
    if (savedText) setCustomText(savedText);
    if (savedImages) setCustomImages(JSON.parse(savedImages));

    // PWA Event Listener setup
    const handleInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleInstallPrompt);

    // 2. Fetch Real-Time Live Data
    const todayDateString = new Date().toISOString().split('T')[0];
    const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const currentDay = daysOfWeek[new Date().getDay()];

    // Diet
    const dietHistory = JSON.parse(localStorage.getItem('icelog_diet_history') || '[]');
    const todayCalories = dietHistory.filter(m => m.date === todayDateString).reduce((sum, m) => sum + (m.calories || 0), 0);

    // Activity / Velocity
    const activityHistory = JSON.parse(localStorage.getItem('icelog_activity_history') || '[]');
    const todayVelocity = activityHistory.filter(a => a.date === todayDateString).reduce((sum, a) => sum + (a.duration || 0), 0);

    // Sleep
    const sleepHistory = JSON.parse(localStorage.getItem('icelog_sleep_history') || '[]');
    const todaySleep = sleepHistory.filter(s => s.date === todayDateString).reduce((sum, s) => sum + parseFloat(s.duration || 0), 0);

    // Weight
    const weightHistory = JSON.parse(localStorage.getItem('icelog_weight_history') || '[]');
    const latestWeight = weightHistory.length > 0 ? weightHistory[0].value : '--';

    // Protocol
    const exercises = JSON.parse(localStorage.getItem('icelog_exercises') || '[]');
    const dayNames = JSON.parse(localStorage.getItem('icelog_day_names') || '{}');
    const todayExercises = exercises.filter(ex => ex.day === currentDay);
    
    let pending = 0;
    todayExercises.forEach(ex => {
      pending += ex.completedSets?.filter(s => s === false).length ?? ex.sets;
    });

    setLiveData({
      protocolName: dayNames[currentDay] || currentDay,
      targetsPending: pending,
      hasExercises: todayExercises.length > 0,
      calories: todayCalories,
      velocity: todayVelocity,
      sleep: todaySleep > 0 ? todaySleep.toFixed(1) : '--',
      weight: latestWeight
    });

    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
    };
  }, []);

  // --- CAROUSEL LOGIC ---
  useEffect(() => {
    if (isEditing || customImages.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentImgIndex((prev) => (prev + 1) % customImages.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [customImages.length, isEditing]);

  // --- HANDLERS ---
  const handleImageUpload = (e) => {
    if (customImages.length >= 5) return alert("Maximum 5 images allowed.");
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const newImages = [...customImages, reader.result];
        setCustomImages(newImages);
        localStorage.setItem('icelog_motivation_images', JSON.stringify(newImages));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = (index) => {
    const newImages = customImages.filter((_, i) => i !== index);
    setCustomImages(newImages);
    localStorage.setItem('icelog_motivation_images', JSON.stringify(newImages));
    if (currentImgIndex >= newImages.length) setCurrentImgIndex(Math.max(0, newImages.length - 1));
  };

  const handleTextChange = (e) => {
    const text = e.target.value.toUpperCase();
    if (text.length <= 25) { 
      setCustomText(text);
      localStorage.setItem('icelog_motivation_text', text);
    }
  };

  const handleInstall = () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
    } else {
      alert("To install on iOS: Tap Share -> Add to Home Screen.");
    }
  };

  // --- DRAG & DROP LOGIC ---
  const handleDragStart = (e, position) => {
    if (!isEditing) return e.preventDefault();
    dragItem.current = position;
    e.target.style.opacity = '0.5';
  };

  const handleDragEnter = (e, position) => {
    if (!isEditing) return;
    dragOverItem.current = position;
  };

  const handleDragEnd = (e) => {
    e.target.style.opacity = '1';
    if (!isEditing || dragItem.current === null || dragOverItem.current === null) return;
    const newLayout = [...layout];
    const draggedItem = newLayout.splice(dragItem.current, 1)[0];
    newLayout.splice(dragOverItem.current, 0, draggedItem);
    setLayout(newLayout);
    localStorage.setItem('icelog_layout', JSON.stringify(newLayout));
    dragItem.current = null;
    dragOverItem.current = null;
  };

  const handleRemoveWidget = (widgetId) => {
    if (PERMANENT_WIDGETS.includes(widgetId)) return;
    const newLayout = layout.filter(id => id !== widgetId);
    setLayout(newLayout);
    localStorage.setItem('icelog_layout', JSON.stringify(newLayout));
  };

  const handleAddWidget = (widgetId) => {
    const newLayout = [...layout, widgetId];
    setLayout(newLayout);
    localStorage.setItem('icelog_layout', JSON.stringify(newLayout));
  };

  // --- WIDGET RENDERERS ---
  const renderWidget = (id) => {
    const isPermanent = PERMANENT_WIDGETS.includes(id);
    const wrapperClass = `relative isolate bg-cardBlack rounded-[2rem] border transition-all overflow-hidden ${
      isEditing ? 'border-white/20 scale-[0.98] animate-pulse-slow shadow-lg cursor-move' : 'border-white/5 shadow-md'
    } ${id === 'motivation' ? 'col-span-2 h-48' : 'col-span-1 min-h-[140px]'}`;

    const widgetContent = {
      motivation: (
        <div className="w-full h-full relative flex flex-col justify-end">
          {customImages.length > 0 ? (
            customImages.map((img, idx) => (
              <img key={idx} src={img} alt="Motivation" className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${idx === currentImgIndex || isEditing ? 'opacity-100' : 'opacity-0'} ${isEditing && idx !== 0 ? 'hidden' : ''}`} />
            ))
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50"><span className="text-white/20 font-dot tracking-widest text-sm">NO IMAGES</span></div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent pointer-events-none"></div>
          
          {!isEditing && (
            <div className="relative z-10 p-5 flex justify-between items-end w-full">
              <h2 className="text-white font-bold text-2xl tracking-tight">{customText}</h2>
              {customImages.length > 1 && (
                <div className="flex gap-1 mb-1">
                  {customImages.map((_, idx) => <div key={idx} className={`h-1 rounded-full transition-all ${idx === currentImgIndex ? 'w-4 bg-neonPink' : 'w-1.5 bg-white/30'}`}></div>)}
                </div>
              )}
            </div>
          )}

          {isEditing && (
            <div className="absolute inset-0 z-20 bg-black/80 backdrop-blur-md p-4 pt-10 flex flex-col justify-between rounded-[2rem]">
              <div>
                <label className="text-[10px] font-bold text-neonPink uppercase tracking-widest mb-2 block">Carousel ({customImages.length}/5)</label>
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
                  {customImages.map((img, idx) => (
                    <div key={idx} className="w-12 h-12 rounded-lg relative shrink-0 border border-white/20 overflow-hidden group">
                      <img src={img} className="w-full h-full object-cover" />
                      <button onClick={(e) => { e.stopPropagation(); handleRemoveImage(idx); }} className="absolute inset-0 bg-black/50 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M18 6L6 18M6 6l12 12"/></svg>
                      </button>
                    </div>
                  ))}
                  {customImages.length < 5 && (
                    <label className="w-12 h-12 rounded-lg border border-dashed border-white/30 flex items-center justify-center text-white/50 hover:text-white hover:border-white/60 cursor-pointer shrink-0 transition-colors">
                      +<input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                    </label>
                  )}
                </div>
              </div>
              <input type="text" value={customText} onChange={handleTextChange} placeholder="MOTIVATION TEXT..." className="w-full bg-transparent border-b border-white/30 pb-1 text-white text-lg font-bold outline-none focus:border-neonPink placeholder-white/30" />
            </div>
          )}
        </div>
      ),
      protocol: (
        <Link to="/workouts" className={`p-4 h-full flex flex-col justify-between ${isEditing ? 'pointer-events-none' : ''}`}>
          <span className="text-[10px] font-bold text-neonBlue uppercase tracking-widest">Protocol</span>
          <span className="font-medium text-white text-lg leading-tight truncate">{liveData.protocolName}</span>
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${
              !liveData.hasExercises ? 'bg-white/20' : 
              liveData.targetsPending > 0 ? 'bg-neonBlue animate-pulse' : 'bg-green-500'
            }`}></div>
            <span className="text-xs text-white/50">
              {!liveData.hasExercises ? 'Rest / No Targets' : 
               liveData.targetsPending > 0 ? `${liveData.targetsPending} Pending` : 'Completed'}
            </span>
          </div>
        </Link>
      ),
      fuel: (
        <Link to="/diet" className={`p-4 h-full flex flex-col justify-center items-center text-center ${isEditing ? 'pointer-events-none' : ''}`}>
          <span className="text-[10px] font-bold text-neonOrange uppercase tracking-widest mb-2">Fuel</span>
          <span className="font-dot text-4xl text-white">{liveData.calories}<span className="text-sm text-white/50 pl-1">kcal</span></span>
        </Link>
      ),
      streak: (
        <Link to="/activities" className={`p-4 h-full flex flex-col justify-center items-center text-center ${isEditing ? 'pointer-events-none' : ''}`}>
          <span className="text-[10px] font-bold text-neonPink uppercase tracking-widest mb-2">Velocity</span>
          <span className="font-dot text-4xl text-white">{liveData.velocity}<span className="text-sm text-white/50 pl-1">min</span></span>
        </Link>
      ),
      sleep: (
        <Link to="/activities" className={`p-4 h-full flex flex-col justify-center items-center text-center ${isEditing ? 'pointer-events-none' : ''}`}>
          <span className="text-[10px] font-bold text-neonPurple uppercase tracking-widest mb-2">Sleep Log</span>
          <span className="font-dot text-3xl text-white">{liveData.sleep}<span className="text-sm text-white/50 pl-1">hrs</span></span>
        </Link>
      ),
      weight: (
        <Link to="/activities" className={`p-4 h-full flex flex-col justify-center items-center text-center ${isEditing ? 'pointer-events-none' : ''}`}>
          <span className="text-[10px] font-bold text-white uppercase tracking-widest mb-2">Weight</span>
          <span className="font-dot text-3xl text-white">{liveData.weight}<span className="text-sm text-white/50 pl-1">kg</span></span>
        </Link>
      )
    };

    return (
      <div key={id} draggable={isEditing} onDragStart={(e) => handleDragStart(e, layout.indexOf(id))} onDragEnter={(e) => handleDragEnter(e, layout.indexOf(id))} onDragEnd={handleDragEnd} onDragOver={(e) => e.preventDefault()} className={wrapperClass}>
        {isEditing && !isPermanent && (
          <button onClick={(e) => { e.stopPropagation(); handleRemoveWidget(id); }} className="absolute top-3 left-3 z-30 text-white/70 hover:text-white drop-shadow-md p-2 -ml-2 -mt-2 transition-colors">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        )}
        {isEditing && isPermanent && (
          <div className="absolute top-4 right-4 z-30 text-white/20"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></div>
        )}
        {widgetContent[id]}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full px-4 py-6 overflow-y-auto no-scrollbar gap-6 pb-32 relative">
      <div className="flex justify-between items-center px-2">
        <h2 className="text-3xl font-medium tracking-tight text-white">Overview</h2>
        <div className="flex gap-3 items-center">
          {deferredPrompt && (
            <button onClick={handleInstall} className="text-neonBlue font-bold text-[10px] uppercase tracking-widest">INSTALL</button>
          )}
          <button onClick={() => setIsEditing(!isEditing)} className={`w-10 h-10 rounded-full flex items-center justify-center transition-all shadow-lg ${isEditing ? 'bg-neonBlue text-white scale-110 shadow-[0_0_15px_rgba(30,58,138,0.5)]' : 'bg-cardBlack border border-white/10 text-white/50 hover:text-white'}`}>
            {isEditing ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 6L9 17l-5-5"/></svg> : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 auto-rows-min">
        {layout.map(widgetId => renderWidget(widgetId))}
      </div>

      {isEditing && availableWidgets.length > 0 && (
        <div className="mt-4 p-5 rounded-[2rem] bg-black/60 border border-white/20 border-dashed animate-fade-in">
          <h3 className="text-[10px] font-bold text-white/50 uppercase tracking-widest mb-4 text-center">Available Widgets</h3>
          <div className="grid grid-cols-2 gap-3">
            {availableWidgets.map(id => (
              <button key={id} onClick={() => handleAddWidget(id)} className="py-3 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-bold uppercase tracking-widest hover:bg-white/10 transition-colors flex items-center justify-center gap-2">
                <span>+</span> {id}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}