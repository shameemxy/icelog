import { useState, useRef, useEffect } from 'react';
import { GoogleGenerativeAI } from '@google/generative-ai';

export default function IntelligenceHub() {
  const [messages, setMessages] = useState([
    { role: 'ai', text: 'System Online. Real-time telemetry linked. State your objective.' }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const chatEndRef = useRef(null);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // --- DATA COMPILATION FOR GEMINI CONTEXT ---
  const compileUserContext = () => {
    const diet = localStorage.getItem('icelog_diet_history') || '[]';
    const workouts = localStorage.getItem('icelog_exercises') || '[]';
    const weight = localStorage.getItem('icelog_weight_history') || '[]';
    const sleep = localStorage.getItem('icelog_sleep_history') || '[]';
    
    return `
      System Context: You are the icelog AI, a relentless, highly tactical fitness intelligence agent. 
      The user's live data is as follows:
      Diet Logs: ${diet}
      Workout Protocols: ${workouts}
      Weight Logs: ${weight}
      Sleep Logs: ${sleep}
      
      Instructions: Provide brief, sharp, highly optimized advice based on the provided live data. Do not use markdown formatting like asterisks or hashtags. Keep it tactical.
    `;
  };

  const handleSend = async () => {
    if (!input.trim()) return;
    
    const userMessage = { role: 'user', text: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    try {
      const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
      if (!apiKey) throw new Error("Gemini API key is missing.");

      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
      
      const context = compileUserContext();
      const prompt = `${context}\n\nUser Query: ${userMessage.text}`;
      
      const result = await model.generateContent(prompt);
      const aiText = result.response.text();
      
      setMessages(prev => [...prev, { role: 'ai', text: aiText }]);
    } catch (error) {
      console.error("AI Error:", error);
      setMessages(prev => [...prev, { role: 'ai', text: 'CONNECTION ERROR: Check API Key Configuration.' }]);
    }
    
    setIsTyping(false);
  };

  // --- EXPORT LOGIC ---
  const filterDataByDate = (dataArray, daysBack) => {
    const limitDate = new Date();
    limitDate.setDate(limitDate.getDate() - daysBack);
    return dataArray.filter(item => new Date(item.date) >= limitDate);
  };

  const executeExport = (rangeType) => {
    let daysBack = 36500; // All Time default
    if (rangeType === 'week') daysBack = 7;
    if (rangeType === 'month') daysBack = 30;

    const diet = JSON.parse(localStorage.getItem('icelog_diet_history') || '[]');
    const weight = JSON.parse(localStorage.getItem('icelog_weight_history') || '[]');
    const sleep = JSON.parse(localStorage.getItem('icelog_sleep_history') || '[]');
    const activity = JSON.parse(localStorage.getItem('icelog_activity_history') || '[]');

    const exportData = {
      diet: filterDataByDate(diet, daysBack),
      weight: filterDataByDate(weight, daysBack),
      sleep: filterDataByDate(sleep, daysBack),
      activity: filterDataByDate(activity, daysBack),
      generatedAt: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `icelog_telemetry_${rangeType}.json`;
    a.click();
    setShowExportMenu(false);
  };

  return (
    <div className="flex flex-col h-full px-4 py-6 relative pb-32">
      
      {/* Header & Export Options */}
      <div className="flex justify-between items-center mb-6 px-2 relative">
        <h2 className="text-3xl font-medium tracking-tight text-white">Intelligence</h2>
        <div className="relative">
          <button 
            onClick={() => setShowExportMenu(!showExportMenu)}
            className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition-colors flex items-center gap-2 uppercase tracking-widest"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
            Export
          </button>
          
          {showExportMenu && (
            <div className="absolute top-10 right-0 w-48 bg-cardBlack border border-white/20 rounded-xl shadow-2xl z-50 overflow-hidden flex flex-col">
              <button onClick={() => executeExport('week')} className="px-4 py-3 text-left text-xs font-bold text-white/80 hover:bg-white/10 hover:text-white transition-colors border-b border-white/10 uppercase tracking-widest">Last 7 Days</button>
              <button onClick={() => executeExport('month')} className="px-4 py-3 text-left text-xs font-bold text-white/80 hover:bg-white/10 hover:text-white transition-colors border-b border-white/10 uppercase tracking-widest">Last 30 Days</button>
              <button onClick={() => executeExport('all')} className="px-4 py-3 text-left text-xs font-bold text-neonBlue hover:bg-neonBlue/10 transition-colors uppercase tracking-widest">All Time</button>
            </div>
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto no-scrollbar flex flex-col gap-4 px-2">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`p-4 rounded-[1.5rem] max-w-[85%] text-sm leading-relaxed ${
              msg.role === 'user' 
                ? 'bg-white text-black font-medium rounded-br-sm shadow-lg' 
                : 'bg-cardBlack border border-white/10 text-white/90 rounded-bl-sm'
            }`}>
              {msg.text}
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
            <div className="p-4 rounded-[1.5rem] bg-cardBlack border border-white/10 text-neonPurple/70 font-dot text-sm uppercase tracking-widest rounded-bl-sm animate-pulse">
              ANALYZING TELEMETRY...
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Input Area */}
      <div className="mt-4 flex gap-2 shrink-0 z-10 px-2">
        <input 
          type="text" 
          placeholder="Query AI..." 
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          className="flex-1 bg-black/60 border border-white/10 rounded-2xl px-5 py-4 text-white placeholder-white/30 outline-none focus:border-white transition-colors shadow-lg"
        />
        <button 
          onClick={handleSend}
          disabled={!input.trim() || isTyping}
          className="w-14 bg-white text-black rounded-2xl flex items-center justify-center hover:bg-white/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg>
        </button>
      </div>
    </div>
  );
}