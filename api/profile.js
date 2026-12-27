import { requireUser } from '../server/auth.js';
import { query } from '../server/db.js';
import { HttpError, json, readJson, route } from '../server/http.js';
import { parseProfile, parseWeightLog } from '../server/profile-input.js';
import { assertHuman } from '../server/turnstile.js';

const COLUMNS = 'full_name, age, height_cm, health_dna, body_weight_log';

export default {
  fetch: route(async (request) => {
    const user = await requireUser(request);
    await assertHuman(user.id);

    if (request.method === 'GET') {
      const { rows } = await query(`SELECT ${COLUMNS} FROM user_profiles WHERE user_id = $1`, [user.id]);
      return json(200, { profile: rows[0] ?? null });
    }

    if (request.method === 'PUT') {
      const body = await readJson(request);
      const profile = parseProfile(body);
      const { rows } = await query(
        `INSERT INTO user_profiles (user_id, full_name, age, height_cm, health_dna, body_weight_log)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (user_id) DO UPDATE SET
           full_name = EXCLUDED.full_name, age = EXCLUDED.age, height_cm = EXCLUDED.height_cm,
           health_dna = EXCLUDED.health_dna, body_weight_log = EXCLUDED.body_weight_log,
           updated_at = now()
         RETURNING ${COLUMNS}`,
        [user.id, profile.full_name, profile.age, profile.height_cm,
          JSON.stringify(profile.health_dna), JSON.stringify(parseWeightLog(body.body_weight_log))],
      );
      return json(200, { profile: rows[0] });
    }

    if (request.method === 'PATCH') {
      const profile = parseProfile(await readJson(request));
      // Merge so that answers this form does not edit (experience level) are kept.
      const { rows } = await query(
        `UPDATE user_profiles SET full_name = $2, age = $3, height_cm = $4,
           health_dna = health_dna || $5::jsonb, updated_at = now()
         WHERE user_id = $1
         RETURNING ${COLUMNS}`,
        [user.id, profile.full_name, profile.age, profile.height_cm, JSON.stringify(profile.health_dna)],
      );
      if (!rows.length) throw new HttpError(404, 'Profile not found.');
      return json(200, { profile: rows[0] });
    }

    throw new HttpError(405, 'Method not allowed.');
  }),
};
