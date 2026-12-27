// Fills one demo account with fourteen days of meals, water, sleep, movement and weight.
//
//   node --env-file=.env scripts/seed-showcase.js
//
// Safe to run again: it only adds or refreshes the profile row of the showcase
// account and never deletes anything. The log is stored inside that profile as
// "3 days ago at 13:10", and the app turns it into dates that always end today.
// The first run creates the account through Neon Auth, which stores a hashed
// password, and needs SHOWCASE_PASSWORD to be set.
import process from 'node:process';
import { readFileSync } from 'node:fs';
import pg from 'pg';
import { hoursBetween } from '../src/lib/hours.js';

const EMAIL = process.env.SHOWCASE_EMAIL ?? 'showcase@icelog.local';
const NAME = 'Aditya Rao';
const { DATABASE_URL, NEON_AUTH_BASE_URL, SHOWCASE_PASSWORD } = process.env;
if (!DATABASE_URL || !NEON_AUTH_BASE_URL) throw new Error('DATABASE_URL and NEON_AUTH_BASE_URL must be set.');

const source = JSON.parse(readFileSync(new URL('./showcase-log.json', import.meta.url), 'utf8'));
const log = {
  ...source,
  days: source.days.map((day) => ({ ...day, sleep: [...day.sleep, hoursBetween(...day.sleep)] })),
  exercises: source.exercises.map(([day, name, sets, reps, rest], i) => ({
    id: `showcase-${i}`, day, name, sets, targetReps: Array(sets).fill(reps), rest, completedSets: Array(sets).fill(false),
  })),
};
const healthDna = {
  primary_goal: 'Body Recomposition',
  experience_level: 'Intermediate',
  dietary_preference: 'None',
  medical_context: ['Lower Back'],
  rest_days: [],
  showcase_log: log,
};

const db = new pg.Client({ connectionString: DATABASE_URL });
await db.connect();
try {
  const findUser = async () => (await db.query('SELECT id FROM neon_auth."user" WHERE email = $1', [EMAIL])).rows[0]?.id;
  let userId = await findUser();
  if (!userId) {
    if (!SHOWCASE_PASSWORD) throw new Error(`${EMAIL} does not exist yet. Set SHOWCASE_PASSWORD to create it.`);
    const response = await fetch(`${NEON_AUTH_BASE_URL.replace(/\/$/, '')}/sign-up/email`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'http://localhost:3012' },
      body: JSON.stringify({ email: EMAIL, password: SHOWCASE_PASSWORD, name: NAME }),
    });
    if (!response.ok) throw new Error(`Neon Auth refused the sign-up (HTTP ${response.status}).`);
    // The address has no inbox, so an emailed code could never be entered.
    await db.query('UPDATE neon_auth."user" SET "emailVerified" = true WHERE email = $1', [EMAIL]);
    userId = await findUser();
  }

  await db.query('INSERT INTO verified_signups (user_id) VALUES ($1) ON CONFLICT DO NOTHING', [userId]);
  await db.query(
    `INSERT INTO user_profiles (user_id, full_name, age, height_cm, health_dna, body_weight_log)
     VALUES ($1, $2, 27, 176, $3, $4)
     ON CONFLICT (user_id) DO UPDATE SET full_name = EXCLUDED.full_name, age = EXCLUDED.age, height_cm = EXCLUDED.height_cm,
       health_dna = EXCLUDED.health_dna, updated_at = now()`,
    [userId, NAME, JSON.stringify(healthDna), JSON.stringify([{ date: new Date().toISOString(), weight: source.days[0].weight }])],
  );
  const meals = source.days.reduce((n, day) => n + day.meals.length, 0);
  console.log(`${EMAIL} is ready: ${source.days.length} days, ${meals} meals, ${log.exercises.length} exercises.`);
} finally {
  await db.end();
}
