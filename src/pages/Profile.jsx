import { useState, useEffect } from 'react';
import { authClient } from '../auth';
import { api } from '../api';

export default function Profile() {
  const [loading, setLoading] = useState(true);

  // Granular Edit States
  const [editSections, setEditSections] = useState({ identity: false, schedule: false, health: false, sleep: false, security: false });

  // Form State
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState(20);
  const [height, setHeight] = useState(175);
  const [goal, setGoal] = useState('');
  const [diet, setDiet] = useState('');
  
  // Schedule State
  const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const [restDays, setRestDays] = useState(['Sun']); // Default to Sunday
  
  // Health Context logic
  const [selectedInjuries, setSelectedInjuries] = useState([]);
  const [otherInjury, setOtherInjury] = useState('');
  const injuryOptions = ['None', 'Lower Back', 'Knees', 'Shoulders', 'Wrists', 'Asthma', 'Other'];

  // Sleep Cycle State
  const [sleepStart, setSleepStart] = useState('23:00');
  const [sleepEnd, setSleepEnd] = useState('07:00');

  // Security State
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    fetchUserProfile();
  }, []);

  const fetchUserProfile = async () => {
    try {
      const { data: session } = await authClient.getSession();
      setEmail(session?.user?.email || '');
      const { profile: data } = await api('/api/profile');
      if (data) {
        setFullName(data.full_name || '');
        setAge(data.age || 20);
        setHeight(data.height_cm || 175);
        setGoal(data.health_dna?.primary_goal || '');
        setDiet(data.health_dna?.dietary_preference || '');
        if (data.health_dna?.rest_days) setRestDays(data.health_dna.rest_days);
        
        const injuries = data.health_dna?.medical_context || [];
        const standardInjuries = injuries.filter(i => injuryOptions.includes(i) || i === 'Other');
        const customInjury = injuries.find(i => !injuryOptions.includes(i) && i !== 'None');
        
        if (customInjury) {
          standardInjuries.push('Other');
          setOtherInjury(customInjury);
        }
        setSelectedInjuries(standardInjuries);
      }
    } catch (error) {
      alert("Error loading profile: " + error.message);
    }
    setLoading(false);
  };

  const toggleEdit = (section) => {
    setEditSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const handleSaveSection = async (section) => {
    let finalInjuries = [...selectedInjuries];
    if (finalInjuries.includes('Other') && otherInjury) {
      finalInjuries = finalInjuries.filter(i => i !== 'Other');
      finalInjuries.push(otherInjury);
    }

    const healthDNA = { primary_goal: goal, dietary_preference: diet, medical_context: finalInjuries, rest_days: restDays };
    
    try {
      await api('/api/profile', { method: 'PATCH', body: { full_name: fullName, age, height_cm: height, health_dna: healthDNA } });
      toggleEdit(section);
    } catch (error) {
      alert("Error saving profile: " + error.message);
    }
  };

  const handleUpdateSecurity = async () => {
    if (!currentPassword || !newPassword) return alert("Enter your current password and a new one.");
    try {
      const { error } = await authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: true });
      if (error) throw new Error(error.message);
      alert("Password updated.");
      toggleEdit('security');
      setCurrentPassword('');
      setNewPassword('');
    } catch (error) {
      alert("Error updating password: " + error.message);
    }
  };

  const toggleRestDay = (day) => {
    if (restDays.includes(day)) setRestDays(restDays.filter(d => d !== day));
    else setRestDays([...restDays, day]);
  };

  const toggleInjury = (injury) => {
    if (injury === 'None') return setSelectedInjuries(['None']);
    let newInjuries = selectedInjuries.filter(i => i !== 'None');
    if (newInjuries.includes(injury)) newInjuries = newInjuries.filter(i => i !== injury);
    else newInjuries.push(injury);
    setSelectedInjuries(newInjuries);
  };

  const handleLogout = async () => {
    await authClient.signOut();
    window.location.href = '/'; 
  };

  if (loading) return <div className="h-full flex items-center justify-center text-white/50">ACCESSING DB...</div>;

  const EditMenuIcon = ({ onClick }) => (
    <button onClick={onClick} className="p-2 -mr-2 text-white/30 hover:text-white transition-colors">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg>
    </button>
  );

  return (
    <div className="flex flex-col h-full px-4 py-6 overflow-y-auto no-scrollbar gap-6 pb-24">
      
      <div className="px-2">
        <h2 className="text-3xl font-medium tracking-tight text-white mb-1">Parameters</h2>
      </div>

      {/* Identity Block */}
      <div className="p-5 rounded-[2rem] bg-cardBlack border border-white/5 shadow-lg relative">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xs font-bold text-white/50 uppercase tracking-widest">Identity</h3>
          <EditMenuIcon onClick={() => toggleEdit('identity')} />
        </div>
        <div className="flex flex-col gap-4">
          <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} disabled={!editSections.identity}
            className="w-full bg-transparent border-b border-white/10 pb-2 text-lg text-white outline-none focus:border-white transition-colors disabled:opacity-70 disabled:border-transparent" />
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="text-[10px] text-white/40 uppercase tracking-wider block mb-1">Age</label>
              <input type="number" value={age} onChange={(e) => setAge(e.target.value)} disabled={!editSections.identity}
                className="w-full bg-black/30 border border-white/5 rounded-xl px-3 py-2 text-white outline-none disabled:opacity-70" />
            </div>
            <div className="flex-1">
              <label className="text-[10px] text-white/40 uppercase tracking-wider block mb-1">Height (cm)</label>
              <input type="number" value={height} onChange={(e) => setHeight(e.target.value)} disabled={!editSections.identity}
                className="w-full bg-black/30 border border-white/5 rounded-xl px-3 py-2 text-white outline-none disabled:opacity-70" />
            </div>
          </div>
          {editSections.identity && <button onClick={() => handleSaveSection('identity')} className="mt-2 py-2 bg-white text-black rounded-xl text-sm font-bold">Save Identity</button>}
        </div>
      </div>

      {/* Training Schedule Block */}
      <div className="p-5 rounded-[2rem] bg-cardBlack border border-white/5 shadow-lg relative">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xs font-bold text-neonBlue uppercase tracking-widest">Recovery Schedule</h3>
          <EditMenuIcon onClick={() => toggleEdit('schedule')} />
        </div>
        <div className="flex flex-col gap-4">
          <label className="text-[10px] text-white/40 uppercase tracking-wider block">Assign Rest Days</label>
          <div className="flex flex-wrap gap-2">
            {daysOfWeek.map(day => {
              const isRest = restDays.includes(day);
              return (
                <button 
                  key={day} onClick={() => editSections.schedule && toggleRestDay(day)} disabled={!editSections.schedule}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${isRest ? 'bg-neonBlue/20 text-neonBlue border border-neonBlue/50' : 'bg-black/50 text-white/40 border border-white/5'} disabled:cursor-not-allowed`}
                >
                  {day}
                </button>
              )
            })}
          </div>
          {editSections.schedule && <button onClick={() => handleSaveSection('schedule')} className="mt-2 py-2 bg-neonBlue text-white rounded-xl text-sm font-bold shadow-[0_0_15px_rgba(30,58,138,0.3)]">Save Schedule</button>}
        </div>
      </div>

      {/* Sleep Cycle Block */}
      <div className="p-5 rounded-[2rem] bg-cardBlack border border-white/5 shadow-lg relative">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xs font-bold text-neonPurple uppercase tracking-widest">Sleep Cycle Log</h3>
          <EditMenuIcon onClick={() => toggleEdit('sleep')} />
        </div>
        <div className="flex items-center gap-4">
          <div className="flex-1 flex flex-col">
            <label className="text-[10px] text-white/40 uppercase tracking-wider block mb-1">Fell Asleep</label>
            <input type="time" value={sleepStart} onChange={(e) => setSleepStart(e.target.value)} disabled={!editSections.sleep}
              className="bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-neonPurple outline-none font-dot text-lg disabled:opacity-70" />
          </div>
          <div className="text-white/20 mt-4">→</div>
          <div className="flex-1 flex flex-col">
            <label className="text-[10px] text-white/40 uppercase tracking-wider block mb-1">Woke Up</label>
            <input type="time" value={sleepEnd} onChange={(e) => setSleepEnd(e.target.value)} disabled={!editSections.sleep}
              className="bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-neonPurple outline-none font-dot text-lg disabled:opacity-70" />
          </div>
        </div>
        {editSections.sleep && <button onClick={() => handleSaveSection('sleep')} className="mt-4 w-full py-2 bg-neonPurple text-white rounded-xl text-sm font-bold shadow-[0_0_15px_rgba(112,26,117,0.3)]">Save Log</button>}
      </div>

      {/* Health Context Block */}
      <div className="p-5 rounded-[2rem] bg-cardBlack border border-white/5 shadow-lg relative">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xs font-bold text-neonOrange uppercase tracking-widest">Medical Parameters</h3>
          <EditMenuIcon onClick={() => toggleEdit('health')} />
        </div>
        <div className="flex flex-col gap-6">
          <div>
            <label className="text-[10px] text-white/40 uppercase tracking-wider block mb-3">Limitations (Multi-Select)</label>
            <div className="flex flex-wrap gap-2">
              {injuryOptions.map(injury => {
                const isSelected = selectedInjuries.includes(injury);
                return (
                  <button key={injury} onClick={() => editSections.health && toggleInjury(injury)} disabled={!editSections.health}
                    className={`px-3 py-1.5 rounded-full border text-xs transition-all ${isSelected ? 'bg-neonOrange/20 text-neonOrange border-neonOrange' : 'bg-transparent border-white/10 text-white/40'} disabled:cursor-not-allowed`}>
                    {injury}
                  </button>
                )
              })}
            </div>
            {selectedInjuries.includes('Other') && (
              <input type="text" placeholder="Specify limitation..." value={otherInjury} onChange={(e) => setOtherInjury(e.target.value)} disabled={!editSections.health}
                className="mt-3 w-full bg-black/30 border border-neonOrange/30 rounded-xl px-3 py-2 text-sm text-neonOrange outline-none" />
            )}
          </div>
          {editSections.health && <button onClick={() => handleSaveSection('health')} className="py-2 bg-neonOrange text-white rounded-xl text-sm font-bold shadow-[0_0_15px_rgba(234,88,12,0.3)]">Save Parameters</button>}
        </div>
      </div>

      {/* Account Security Block */}
      <div className="p-5 rounded-[2rem] bg-cardBlack border border-white/5 shadow-lg relative">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xs font-bold text-neonRed uppercase tracking-widest">Account Security</h3>
          <EditMenuIcon onClick={() => toggleEdit('security')} />
        </div>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col">
            <label className="text-[10px] text-white/40 uppercase tracking-wider block mb-1">Email Address</label>
            <input type="email" value={email} disabled
              className="bg-black/30 border border-white/5 rounded-xl px-3 py-3 text-white outline-none disabled:opacity-70 text-sm" />
            {editSections.security && <span className="text-[10px] text-white/40 mt-1">Email cannot be changed.</span>}
          </div>
          {editSections.security && (
            <div className="flex flex-col">
              <label className="text-[10px] text-white/40 uppercase tracking-wider block mb-1">Current Password</label>
              <input type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)}
                className="bg-black/30 border border-white/5 rounded-xl px-3 py-3 text-white outline-none focus:border-neonRed transition-colors text-sm" />
            </div>
          )}
          {editSections.security && (
            <div className="flex flex-col">
              <label className="text-[10px] text-white/40 uppercase tracking-wider block mb-1">New Password</label>
              <input type="password" placeholder="At least 8 characters" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)}
                className="bg-black/30 border border-white/5 rounded-xl px-3 py-3 text-white outline-none focus:border-neonRed transition-colors text-sm placeholder-white/20" />
            </div>
          )}
          {editSections.security && <button onClick={handleUpdateSecurity} className="mt-2 w-full py-3 bg-neonRed/20 text-neonRed border border-neonRed/50 rounded-xl text-sm font-bold hover:bg-neonRed hover:text-white transition-colors">Update Password</button>}
        </div>
      </div>

      <button onClick={handleLogout} className="mt-4 mx-auto text-xs font-bold text-white/20 uppercase tracking-widest hover:text-neonRed transition-colors pb-8">
        Terminate Session
      </button>

    </div>
  );
}