import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';

export default function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState(null);

  // Form State
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [goal, setGoal] = useState('');
  const [experience, setExperience] = useState('');
  const [diet, setDiet] = useState('');
  const [selectedInjuries, setSelectedInjuries] = useState([]);

  const injuryOptions = ['None', 'Lower Back', 'Knees', 'Shoulders', 'Wrists', 'Asthma'];

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setUserId(session.user.id);
    });
  }, []);

  const toggleInjury = (injury) => {
    if (injury === 'None') {
      setSelectedInjuries(['None']);
      return;
    }
    let newInjuries = selectedInjuries.filter(i => i !== 'None');
    if (newInjuries.includes(injury)) {
      newInjuries = newInjuries.filter(i => i !== injury);
    } else {
      newInjuries.push(injury);
    }
    setSelectedInjuries(newInjuries);
  };

  const handleSaveProfile = async () => {
    if (!userId) return;
    setLoading(true);

    const healthDNA = {
      primary_goal: goal,
      experience_level: experience,
      dietary_preference: diet,
      medical_context: selectedInjuries
    };

    const initialWeightLog = weight ? [{ date: new Date().toISOString(), weight: parseFloat(weight) }] : [];

    const { error } = await supabase
      .from('users')
      .upsert({
        id: userId,
        full_name: fullName,
        age: parseInt(age),
        height_cm: parseInt(height),
        health_dna: healthDNA,
        body_weight_log: initialWeightLog
      });

    setLoading(false);

    if (error) {
      alert("Error saving profile: " + error.message);
    } else {
      navigate('/');
      window.location.reload(); 
    }
  };

  return (
    <div className="flex flex-col h-full px-8 py-10 relative">
      
      {/* Progress Indicator */}
      <div className="flex gap-2 mb-8">
        {[1, 2, 3].map(i => (
          <div key={i} className={`h-1.5 flex-1 rounded-full ${step >= i ? 'bg-white' : 'bg-white/10'}`} />
        ))}
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar pb-6">
        {step === 1 && (
          <div className="animate-fade-in flex flex-col gap-6">
            <h2 className="text-3xl font-medium tracking-tight text-white mb-2">Basic Identity</h2>
            
            <input type="text" placeholder="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)}
              className="w-full bg-transparent border-b border-white/20 py-3 text-xl text-white placeholder-white/30 outline-none focus:border-white transition-colors" />
            
            <div className="flex gap-4">
              <div className="flex-1">
                <label className="text-xs text-white/50 uppercase tracking-wider">Age</label>
                <input type="number" placeholder="20" value={age} onChange={(e) => setAge(e.target.value)}
                  className="w-full bg-cardBlack border border-white/10 rounded-2xl px-4 py-4 text-white outline-none focus:border-white/50 transition-colors mt-1" />
              </div>
              <div className="flex-1">
                <label className="text-xs text-white/50 uppercase tracking-wider">Height (cm)</label>
                <input type="number" placeholder="180" value={height} onChange={(e) => setHeight(e.target.value)}
                  className="w-full bg-cardBlack border border-white/10 rounded-2xl px-4 py-4 text-white outline-none focus:border-white/50 transition-colors mt-1" />
              </div>
            </div>

            <div>
              <label className="text-xs text-white/50 uppercase tracking-wider">Current Weight (kg)</label>
              <input type="number" placeholder="75" value={weight} onChange={(e) => setWeight(e.target.value)}
                className="w-full bg-cardBlack border border-white/10 rounded-2xl px-4 py-4 text-white outline-none focus:border-white/50 transition-colors mt-1" />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="animate-fade-in flex flex-col gap-6">
            <h2 className="text-3xl font-medium tracking-tight text-white mb-2">The Objective</h2>
            
            <div>
              <label className="text-xs text-white/50 uppercase tracking-wider mb-3 block">Primary Goal</label>
              <div className="flex flex-col gap-2">
                {['Build Muscle', 'Lose Fat', 'Body Recomposition'].map(g => (
                  <button key={g} onClick={() => setGoal(g)}
                    className={`p-4 rounded-2xl border text-left transition-all ${goal === g ? 'bg-white text-black border-white' : 'bg-transparent border-white/10 text-white hover:bg-white/5'}`}>
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs text-white/50 uppercase tracking-wider mb-3 block">Training Experience</label>
              <div className="grid grid-cols-3 gap-2">
                {['Beginner', 'Intermediate', 'Advanced'].map(lvl => (
                  <button key={lvl} onClick={() => setExperience(lvl)}
                    className={`py-3 rounded-xl border text-sm transition-all ${experience === lvl ? 'bg-white text-black border-white' : 'bg-transparent border-white/10 text-white hover:bg-white/5'}`}>
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="animate-fade-in flex flex-col gap-6">
            <h2 className="text-3xl font-medium tracking-tight text-white mb-2">Health Context</h2>
            
            <div>
              <label className="text-xs text-white/50 uppercase tracking-wider mb-3 block">Dietary Restrictions</label>
              <div className="grid grid-cols-2 gap-2">
                {['None', 'Vegetarian', 'Vegan', 'Keto'].map(d => (
                  <button key={d} onClick={() => setDiet(d)}
                    className={`py-3 rounded-xl border text-sm transition-all ${diet === d ? 'bg-white text-black border-white' : 'bg-transparent border-white/10 text-white hover:bg-white/5'}`}>
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs text-white/50 uppercase tracking-wider mb-3 block">Physical Limitations</label>
              <div className="flex flex-wrap gap-2">
                {injuryOptions.map(injury => {
                  const isSelected = selectedInjuries.includes(injury);
                  return (
                    <button key={injury} onClick={() => toggleInjury(injury)}
                      className={`px-4 py-2 rounded-full border text-sm transition-all ${isSelected ? 'bg-neonRed/20 text-neonRed border-neonRed' : 'bg-transparent border-white/10 text-white/60 hover:border-white/30'}`}>
                      {injury}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Navigation Footer */}
      <div className="pt-4 flex gap-3 mt-auto shrink-0">
        {step > 1 && (
          <button onClick={() => setStep(step - 1)} className="px-6 py-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-white font-medium transition-colors">
            Back
          </button>
        )}
        
        {step < 3 ? (
          <button 
            onClick={() => setStep(step + 1)} 
            disabled={(step===1 && (!fullName || !age || !height || !weight)) || (step===2 && (!goal || !experience))}
            className="flex-1 bg-white text-black font-semibold py-4 rounded-2xl disabled:opacity-50 transition-colors"
          >
            Continue
          </button>
        ) : (
          <button 
            onClick={handleSaveProfile} 
            disabled={loading || !diet || selectedInjuries.length === 0}
            className="flex-1 bg-white text-black font-semibold py-4 rounded-2xl disabled:opacity-50 shadow-[0_0_20px_rgba(255,255,255,0.2)] hover:shadow-[0_0_30px_rgba(255,255,255,0.4)] transition-all"
          >
            {loading ? 'Initializing...' : 'Complete Setup'}
          </button>
        )}
      </div>
    </div>
  );
}