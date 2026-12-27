import { useState } from 'react';
import { authClient } from '../auth';
import Turnstile from '../components/Turnstile';

const SITE_KEY = import.meta.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

export default function Auth({ onSignedIn }) {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileRound, setTurnstileRound] = useState(0);

  const handleAuth = async (type) => {
    if (type === 'signup' && SITE_KEY && !turnstileToken) {
      setErrorMsg('Please complete the human check first.');
      return;
    }
    setLoading(true);
    setErrorMsg('');

    try {
      const { data, error } = type === 'signup'
        ? await authClient.signUp.email({ email, password, name: email.split('@')[0], turnstileToken })
        : await authClient.signIn.email({ email, password });

      if (error) throw new Error(error.message || 'Request failed. Please try again.');
      if (type === 'signup' && !data?.token) {
        setErrorMsg('Account created. Verify your email, then log in.');
      } else {
        await onSignedIn();
        return;
      }
    } catch (error) {
      setErrorMsg(error.message);
    }

    // A human-check token works once, so ask for a new one.
    if (type === 'signup') {
      setTurnstileToken('');
      setTurnstileRound((round) => round + 1);
    }
    setLoading(false);
  };

  return (
    <div className="flex flex-col h-full justify-center px-8 relative">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-64 h-64 bg-neonPink/20 rounded-full blur-[80px] -z-10"></div>

      <div className="text-center mb-10">
        <h1 className="text-5xl font-extrabold text-white tracking-tighter mb-2">icelog</h1>
        <p className="text-white/50 text-sm font-medium">Fitness Intelligence System</p>
      </div>

      <div className="flex flex-col gap-4">
        <input 
          type="email" 
          placeholder="Email address" 
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full bg-cardBlack border border-white/10 rounded-2xl px-5 py-4 text-white placeholder-white/30 outline-none focus:border-neonPink transition-colors shadow-lg"
        />
        
        <div className="relative w-full">
          <input 
            type={showPassword ? "text" : "password"} 
            placeholder="Password" 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-cardBlack border border-white/10 rounded-2xl px-5 py-4 pr-12 text-white placeholder-white/30 outline-none focus:border-neonPurple transition-colors shadow-lg"
          />
          <button 
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors"
          >
            {showPassword ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24M1 1l22 22"/></svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            )}
          </button>
        </div>
        
        {errorMsg && <p className="text-neonOrange text-sm text-center mt-2 font-medium">{errorMsg}</p>}

        {SITE_KEY && <Turnstile key={turnstileRound} siteKey={SITE_KEY} onToken={setTurnstileToken} />}

        <div className="flex gap-4 mt-4">
          <button onClick={() => handleAuth('login')} disabled={loading} className="flex-1 bg-white/10 hover:bg-white/20 text-white font-semibold py-4 rounded-2xl transition-colors">
            {loading ? '...' : 'Log In'}
          </button>
          <button onClick={() => handleAuth('signup')} disabled={loading} className="flex-1 bg-gradient-to-r from-neonPink to-neonPurple text-white font-semibold py-4 rounded-2xl shadow-[0_0_20px_rgba(217,70,239,0.3)] hover:shadow-[0_0_30px_rgba(217,70,239,0.5)] transition-all">
            {loading ? '...' : 'Sign Up'}
          </button>
        </div>
      </div>
    </div>
  );
}