import { useState, useEffect } from 'react';
import { GoogleGenerativeAI } from '@google/generative-ai';

export default function Diet() {
  // --- STATES ---
  const [activeTab, setActiveTab] = useState('today'); // 'today' | 'history'
  const [allMeals, setAllMeals] = useState([]);
  const [calorieTarget, setCalorieTarget] = useState(2500);
  const [isEditingTarget, setIsEditingTarget] = useState(false);

  // Form State
  const [isAdding, setIsAdding] = useState(false);
  const [mealType, setMealType] = useState('Lunch');
  const [details, setDetails] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  
  // AI State
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const mealTypes = ['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Pre-Workout', 'Post-Workout'];

  // --- INITIALIZATION ---
  useEffect(() => {
    const savedMeals = localStorage.getItem('icelog_diet_history');
    const savedTarget = localStorage.getItem('icelog_calorie_target');
    
    if (savedMeals) setAllMeals(JSON.parse(savedMeals));
    if (savedTarget) setCalorieTarget(parseInt(savedTarget));
  }, []);

  // --- DATE & FILTER LOGIC ---
  const todayDateString = new Date().toISOString().split('T')[0];
  const todayMeals = allMeals.filter(m => m.date === todayDateString);

  // Calculations for Today
  const totalCalories = todayMeals.reduce((sum, meal) => sum + (parseInt(meal.calories) || 0), 0);
  const totalProtein = todayMeals.reduce((sum, meal) => sum + (parseInt(meal.protein) || 0), 0);
  const progressPercent = Math.min((totalCalories / calorieTarget) * 100, 100);

  // --- HANDLERS ---
  const handleSaveTarget = (e) => {
    const val = parseInt(e.target.value);
    if (!isNaN(val)) {
      setCalorieTarget(val);
      localStorage.setItem('icelog_calorie_target', val.toString());
    }
  };

  const handleAddMeal = () => {
    if (!details) return;
    
    const newMeal = {
      id: Date.now().toString(),
      date: todayDateString,
      type: mealType,
      details,
      calories: parseInt(calories) || 0,
      protein: parseInt(protein) || 0
    };

    const updatedMeals = [...allMeals, newMeal];
    setAllMeals(updatedMeals);
    localStorage.setItem('icelog_diet_history', JSON.stringify(updatedMeals));
    
    setIsAdding(false);
    setDetails('');
    setCalories('');
    setProtein('');
  };

  const handleDelete = (id) => {
    const updatedMeals = allMeals.filter(m => m.id !== id);
    setAllMeals(updatedMeals);
    localStorage.setItem('icelog_diet_history', JSON.stringify(updatedMeals));
  };

  // --- GEMINI AI INTEGRATION ---
  const handleAIAnalysis = async () => {
    if (!details) return alert("Please enter food details first.");
    setIsAnalyzing(true);
    
    try {
      const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
      if (!apiKey) throw new Error("Gemini API key is missing from .env");

      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
      
      const prompt = `Analyze this food: "${details}". Estimate calories and protein in grams. Return ONLY a valid, raw JSON object exactly like this: {"calories": 400, "protein": 30}. Do not include markdown formatting, backticks, or any other text.`;
      
      const result = await model.generateContent(prompt);
      const responseText = result.response.text().replace(/```json/g, '').replace(/```/g, '').trim();
      
      const data = JSON.parse(responseText);
      
      if (data.calories !== undefined) setCalories(data.calories.toString());
      if (data.protein !== undefined) setProtein(data.protein.toString());
      
    } catch (error) {
      console.error("AI Analysis failed", error);
      alert("AI Analysis failed. Please check your API key or enter manually.");
    }
    
    setIsAnalyzing(false);
  };

  return (
    <div className="flex flex-col h-full px-4 py-6 overflow-y-auto no-scrollbar gap-6 pb-32">
      
      {/* Header & Tabs */}
      <div className="flex justify-between items-end px-2">
        <div>
          <h2 className="text-3xl font-medium tracking-tight text-white mb-1">Nutrition</h2>
          <p className="text-white/50 text-sm">Fueling the architecture.</p>
        </div>
        <div className="flex bg-cardBlack border border-white/10 rounded-xl overflow-hidden p-1">
          <button onClick={() => setActiveTab('today')} className={`px-4 py-1.5 text-xs font-bold uppercase tracking-widest rounded-lg transition-colors ${activeTab === 'today' ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white/60'}`}>Today</button>
          <button onClick={() => setActiveTab('history')} className={`px-4 py-1.5 text-xs font-bold uppercase tracking-widest rounded-lg transition-colors ${activeTab === 'history' ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white/60'}`}>History</button>
        </div>
      </div>

      {activeTab === 'today' ? (
        <>
          {/* Daily Macros Dashboard */}
          <div className="p-6 rounded-[2.5rem] bg-gradient-to-br from-neonOrange/20 to-neonRed/20 border border-neonOrange/30 shadow-[0_0_30px_rgba(234,88,12,0.15)] relative overflow-hidden mx-2">
            <div className="arcs-bg absolute inset-0 opacity-40 pointer-events-none"></div>
            
            <div className="relative z-10 flex flex-col gap-6">
              <div className="flex justify-between items-end">
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold text-neonOrange uppercase tracking-widest mb-1">Calories Intake</span>
                  <div className="flex items-baseline gap-1">
                    <span className="font-dot text-5xl text-white">{totalCalories}</span>
                    {isEditingTarget ? (
                      <input 
                        type="number" 
                        defaultValue={calorieTarget} 
                        onBlur={(e) => { handleSaveTarget(e); setIsEditingTarget(false); }}
                        autoFocus
                        className="w-16 bg-black/50 border border-neonOrange text-white font-dot text-sm text-center outline-none rounded"
                      />
                    ) : (
                      <span onClick={() => setIsEditingTarget(true)} className="text-sm text-white/50 font-medium cursor-pointer hover:text-white transition-colors">
                        / {calorieTarget} ✎
                      </span>
                    )}
                  </div>
                </div>
                
                <div className="flex flex-col items-end">
                  <span className="text-[10px] font-bold text-neonBlue uppercase tracking-widest mb-1">Total Protein</span>
                  <div className="flex items-baseline gap-1">
                    <span className="font-dot text-4xl text-white">{totalProtein}</span>
                    <span className="text-sm text-white/50 font-medium">g</span>
                  </div>
                </div>
              </div>

              {/* Calorie Progress Bar */}
              <div className="w-full h-1.5 bg-black/50 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-neonOrange to-neonRed rounded-full transition-all duration-1000"
                  style={{ width: `${progressPercent}%` }}
                ></div>
              </div>
            </div>
          </div>

          {/* Today's Log */}
          <div className="flex flex-col gap-3 px-2">
            <h3 className="text-xs font-bold text-white/40 uppercase tracking-widest mb-2">Today's Log</h3>
            
            {todayMeals.length === 0 && !isAdding && (
              <div className="text-center py-10 border border-dashed border-white/10 rounded-[2rem] text-white/30 text-sm">
                No fuel logged today.
              </div>
            )}

            {todayMeals.map((meal) => (
              <div key={meal.id} className="p-5 rounded-[1.5rem] bg-cardBlack border border-white/5 flex flex-col gap-3 relative group">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] font-bold text-neonBlue uppercase tracking-widest px-2 py-1 bg-neonBlue/10 rounded-md border border-neonBlue/20">
                    {meal.type}
                  </span>
                  <button onClick={() => handleDelete(meal.id)} className="text-white/20 hover:text-neonRed transition-colors">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
                  </button>
                </div>
                
                <h4 className="text-white text-lg font-medium leading-tight">{meal.details}</h4>
                
                <div className="flex gap-4 mt-1 border-t border-white/5 pt-3">
                  <div className="flex items-baseline gap-1 text-neonOrange">
                    <span className="font-dot text-xl">{meal.calories}</span>
                    <span className="text-[10px] uppercase tracking-widest opacity-60">Cal</span>
                  </div>
                  <div className="flex items-baseline gap-1 text-neonBlue ml-auto">
                    <span className="font-dot text-xl">{meal.protein}</span>
                    <span className="text-[10px] uppercase tracking-widest opacity-60">g Pro</span>
                  </div>
                </div>
              </div>
            ))}

            {/* Inline Add Meal Form */}
            {isAdding ? (
              <div className="p-5 rounded-[2rem] bg-black/80 border border-neonOrange/30 flex flex-col gap-5 shadow-[0_0_30px_rgba(234,88,12,0.1)] mt-2">
                
                <div>
                  <label className="text-[10px] text-white/40 uppercase tracking-wider block mb-3">Log Type</label>
                  <div className="flex flex-wrap gap-2">
                    {mealTypes.map(t => (
                      <button key={t} onClick={() => setMealType(t)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold transition-all ${mealType === t ? 'bg-neonOrange/20 text-neonOrange border border-neonOrange/50' : 'bg-cardBlack border border-white/5 text-white/60 hover:bg-white/10'}`}>
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-end mb-2">
                    <label className="text-[10px] text-white/40 uppercase tracking-wider">Fuel Details</label>
                    <button 
                      onClick={handleAIAnalysis} 
                      disabled={isAnalyzing || !details} 
                      className="px-3 py-1 bg-neonPurple/20 text-neonPurple border border-neonPurple/40 rounded-lg text-[10px] font-bold uppercase tracking-widest hover:bg-neonPurple/40 transition-colors disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      {isAnalyzing ? (
                        <>ANALYZING...</>
                      ) : (
                        <>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>
                          AI ESTIMATE
                        </>
                      )}
                    </button>
                  </div>
                  <input type="text" placeholder="e.g. 200g Chicken breast & rice" value={details} onChange={(e) => setDetails(e.target.value)}
                    className="w-full bg-transparent border-b border-white/10 pb-2 text-white placeholder-white/30 outline-none focus:border-neonOrange transition-colors" />
                </div>

                {/* Fixed Flex Overflow: Added min-w-0 to flex items and w-full to inputs */}
                <div className="flex gap-4">
                  <div className="flex-1 flex flex-col gap-1 min-w-0">
                    <label className="text-[10px] text-neonOrange uppercase tracking-wider truncate">Calories</label>
                    <input type="number" placeholder="0" value={calories} onChange={(e) => setCalories(e.target.value)}
                      className="w-full bg-cardBlack border border-white/5 rounded-xl px-3 py-2 text-neonOrange outline-none focus:border-neonOrange font-dot text-2xl text-center" />
                  </div>
                  <div className="flex-1 flex flex-col gap-1 min-w-0">
                    <label className="text-[10px] text-neonBlue uppercase tracking-wider truncate">Protein (g)</label>
                    <input type="number" placeholder="0" value={protein} onChange={(e) => setProtein(e.target.value)}
                      className="w-full bg-cardBlack border border-white/5 rounded-xl px-3 py-2 text-neonBlue outline-none focus:border-neonBlue font-dot text-2xl text-center" />
                  </div>
                </div>

                <div className="flex gap-2 mt-2">
                  <button onClick={() => setIsAdding(false)} className="flex-1 py-3 rounded-xl border border-white/10 text-white/50 text-sm font-semibold hover:bg-white/5 transition-colors">
                    Cancel
                  </button>
                  <button onClick={handleAddMeal} className="flex-1 py-3 rounded-xl bg-neonOrange text-white text-sm font-semibold hover:bg-neonOrange/80 transition-colors shadow-lg">
                    Save Fuel
                  </button>
                </div>
              </div>
            ) : (
              <button 
                onClick={() => setIsAdding(true)}
                className="mt-2 py-5 rounded-[2rem] border border-dashed border-white/20 text-white/50 font-bold hover:border-white/40 hover:text-white transition-all flex items-center justify-center gap-2 text-sm"
              >
                + LOG FUEL
              </button>
            )}
          </div>
        </>
      ) : (
        <div className="flex flex-col gap-4 px-2">
          {allMeals.length === 0 ? (
            <div className="text-center py-10 border border-dashed border-white/10 rounded-[2rem] text-white/30 text-sm">
              No historical data available.
            </div>
          ) : (
            [...new Set(allMeals.map(m => m.date))].sort((a, b) => new Date(b) - new Date(a)).map(dateStr => {
              const dateMeals = allMeals.filter(m => m.date === dateStr);
              return (
                <div key={dateStr} className="flex flex-col gap-3">
                  <h3 className="text-xs font-bold text-white/40 uppercase tracking-widest sticky top-0 bg-[#111] py-2 z-10">
                    {new Date(dateStr).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
                  </h3>
                  {dateMeals.map(meal => (
                    <div key={meal.id} className="p-4 rounded-[1.5rem] bg-cardBlack border border-white/5 flex flex-col gap-2">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-bold text-neonBlue uppercase tracking-widest">{meal.type}</span>
                        <div className="flex gap-3">
                           <span className="text-neonOrange font-dot text-sm">{meal.calories} <span className="text-[10px] uppercase font-sans tracking-widest">Cal</span></span>
                           <span className="text-neonBlue font-dot text-sm">{meal.protein} <span className="text-[10px] uppercase font-sans tracking-widest">g</span></span>
                        </div>
                      </div>
                      <h4 className="text-white/80 text-sm">{meal.details}</h4>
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
}