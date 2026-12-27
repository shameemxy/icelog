import { useState } from 'react';
import { authClient } from '../auth';
import Turnstile from '../components/Turnstile';
import { Dial, Icon, Note, Pill } from '../ui';

const SITE_KEY = import.meta.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

export default function Auth({ onSignedIn }) {
  const [mode, setMode] = useState('login');
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileRound, setTurnstileRound] = useState(0);
  const isSignup = mode === 'signup';

  const handleAuth = async (event) => {
    event.preventDefault();
    if (isSignup && SITE_KEY && !turnstileToken) {
      setErrorMsg('Please complete the human check first.');
      return;
    }
    setLoading(true);
    setErrorMsg('');

    try {
      const { data, error } = isSignup
        ? await authClient.signUp.email({ email, password, name: email.split('@')[0], turnstileToken })
        : await authClient.signIn.email({ email, password });

      if (error) throw new Error(error.message || 'Request failed. Please try again.');
      if (isSignup && !data?.token) {
        setErrorMsg('Account created. Verify your email, then log in.');
      } else {
        await onSignedIn();
        return;
      }
    } catch (error) {
      setErrorMsg(error.message);
    }

    // A human-check token works once, so ask for a new one.
    if (isSignup) {
      setTurnstileToken('');
      setTurnstileRound((round) => round + 1);
    }
    setLoading(false);
  };

  return (
    <main className="ambient grid min-h-dvh items-center gap-10 p-3 sm:p-8 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:p-14">
      <section className="hidden max-w-xl justify-self-end lg:block">
        <h1 className="text-[76px] leading-[0.95] font-normal tracking-[-0.055em] text-[#0b0b0c]">What you eat, drink and lift, on one dial.</h1>
        <p className="mt-8 max-w-md text-lg leading-relaxed text-[#111]">Type a meal in your own words and get its calories and protein. Icelog adds it to the day, next to your water, sleep and training.</p>
      </section>

      <section className="w-full max-w-[460px] justify-self-center overflow-hidden rounded-[52px] bg-black p-2 lg:justify-self-start">
        <div className="glow glow-dial rounded-[46px]! px-8 pt-8 pb-7 text-center">
          <Dial size={236} share={0.64} label="Icelog dial">
            <span className="text-[44px] font-medium tracking-[-0.05em]">icelog</span>
          </Dial>
          <p className="mt-6 text-[17px] text-white lg:hidden">Food, water, sleep and training on one dial.</p>
        </div>

        <form onSubmit={handleAuth} className="flex flex-col gap-3 px-5 pt-6 pb-5">
          <div role="group" aria-label="Log in or sign up" className="mb-2 flex rounded-full bg-key p-1">
            {[['login', 'Log in'], ['signup', 'Sign up']].map(([key, name]) => (
              <button key={key} type="button" aria-pressed={mode === key} onClick={() => { setMode(key); setErrorMsg(''); }}
                className={`press min-h-11 flex-1 rounded-full text-[15px] ${mode === key ? 'bg-white text-black' : 'text-mute hover:text-white'}`}>{name}</button>
            ))}
          </div>
          <input type="email" required autoComplete="email" aria-label="Email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="field" />
          <div className="relative">
            <input type={showPassword ? 'text' : 'password'} required autoComplete={isSignup ? 'new-password' : 'current-password'} aria-label="Password" placeholder="Password"
              value={password} onChange={(e) => setPassword(e.target.value)} className="field pr-14!" />
            <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}
              className="press absolute top-1/2 right-2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-mute hover:text-white">
              <Icon name="eye" size={20} />
            </button>
          </div>

          <Note className="px-2">{errorMsg}</Note>
          {isSignup && SITE_KEY && <Turnstile key={turnstileRound} siteKey={SITE_KEY} onToken={setTurnstileToken} />}

          <Pill type="submit" tone="ink" icon="right" busy={loading} className="mt-2 w-full">
            {loading ? 'One moment' : isSignup ? 'Create account' : 'Open my log'}
          </Pill>
        </form>
      </section>
    </main>
  );
}
