import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { Choice, Labelled, Note, Pill, Plain, TickInput } from '../ui';

const INJURIES = ['None', 'Lower Back', 'Knees', 'Shoulders', 'Wrists', 'Asthma'];
const STEPS = ['About you', 'Your goal', 'Your body'];

export default function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [height, setHeight] = useState(170);
  const [weight, setWeight] = useState(70);
  const [goal, setGoal] = useState('');
  const [experience, setExperience] = useState('');
  const [diet, setDiet] = useState('');
  const [injuries, setInjuries] = useState([]);

  const toggleInjury = (injury) => {
    if (injury === 'None') return setInjuries(['None']);
    const rest = injuries.filter((i) => i !== 'None');
    setInjuries(rest.includes(injury) ? rest.filter((i) => i !== injury) : [...rest, injury]);
  };

  const handleSaveProfile = async () => {
    setLoading(true);
    setError('');
    try {
      await api('/api/profile', {
        method: 'PUT',
        body: {
          full_name: fullName,
          age: parseInt(age),
          height_cm: height,
          health_dna: { primary_goal: goal, experience_level: experience, dietary_preference: diet, medical_context: injuries },
          body_weight_log: [{ date: new Date().toISOString(), weight }],
        },
      });
      navigate('/');
      window.location.reload();
    } catch (failure) {
      setLoading(false);
      setError(`Your profile was not saved. ${failure.message}`);
    }
  };

  const ready = step === 1 ? fullName.trim() && Number(age) > 0 : step === 2 ? goal && experience : diet && injuries.length;

  return (
    <main className="mx-auto flex min-h-dvh max-w-[560px] flex-col px-4 py-8 sm:justify-center">
      <h1 className="px-2 text-[40px] leading-none tracking-[-0.045em]">{STEPS[step - 1]}</h1>
      <p className="mt-3 px-2 text-[15px] text-mute">Step {step} of 3</p>

      <section key={step} className="glow glow-coal pop-in mt-7 flex flex-col gap-7 p-6 sm:p-8">
        {step === 1 && (
          <>
            <Labelled label="Name"><input className="field" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} /></Labelled>
            <Labelled label="Age"><input className="field" type="number" inputMode="numeric" min="1" max="130" value={age} onChange={(e) => setAge(e.target.value)} /></Labelled>
            <div>
              <p className="flex items-baseline justify-between text-[15px] text-mute">Height <span className="text-ink"><span className="dots text-4xl">{height}</span> cm</span></p>
              <TickInput label="Height" unit="cm" min={120} max={220} value={height} onChange={setHeight} />
            </div>
            <div>
              <p className="flex items-baseline justify-between text-[15px] text-mute">Weight <span className="text-ink"><span className="dots text-4xl">{weight}</span> kg</span></p>
              <TickInput label="Weight" unit="kg" min={35} max={160} value={weight} onChange={setWeight} />
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <div><p className="mb-3 text-[15px] text-mute">What are you working towards?</p>
              <Choice label="Goal" options={['Build Muscle', 'Lose Fat', 'Body Recomposition']} value={goal} onChange={setGoal} /></div>
            <div><p className="mb-3 text-[15px] text-mute">How long have you trained?</p>
              <Choice label="Experience" options={['Beginner', 'Intermediate', 'Advanced']} value={experience} onChange={setExperience} /></div>
          </>
        )}
        {step === 3 && (
          <>
            <div><p className="mb-3 text-[15px] text-mute">How do you eat?</p>
              <Choice label="Diet" options={['None', 'Vegetarian', 'Vegan', 'Keto']} value={diet} onChange={setDiet} /></div>
            <div><p className="mb-3 text-[15px] text-mute">Anything the coach should be careful with?</p>
              <Choice label="Injuries" options={INJURIES} value={injuries} onChange={toggleInjury} /></div>
          </>
        )}
        <Note>{error}</Note>
      </section>

      <div className="mt-5 flex items-center justify-between gap-3">
        {step > 1 ? <Plain onClick={() => setStep(step - 1)}>Back</Plain> : <span />}
        {step < 3
          ? <Pill icon="right" tone="ink" disabled={!ready} onClick={() => setStep(step + 1)}>Next</Pill>
          : <Pill icon="check" tone="ink" busy={loading} disabled={!ready} onClick={handleSaveProfile}>{loading ? 'Saving' : 'Start logging'}</Pill>}
      </div>
    </main>
  );
}
