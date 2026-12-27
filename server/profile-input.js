import { HttpError } from './http.js';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const fail = (field) => {
  throw new HttpError(400, `Invalid value for ${field}.`);
};

const text = (value, field, max) =>
  typeof value === 'string' && value.length <= max ? value.trim() : fail(field);

const number = (value, field, min, max) => {
  const n = Number(value);
  return Number.isFinite(n) && n >= min && n <= max ? n : fail(field);
};

const integer = (value, field, min, max) => {
  const n = number(value, field, min, max);
  return Number.isInteger(n) ? n : fail(field);
};

const list = (value, field, max, item) =>
  Array.isArray(value) && value.length <= max ? value.map(item) : fail(field);

function healthDna(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail('health_dna');
  const out = {};
  for (const key of ['primary_goal', 'experience_level', 'dietary_preference']) {
    if (key in value) out[key] = text(value[key], key, 60);
  }
  if ('medical_context' in value) {
    out.medical_context = list(value.medical_context, 'medical_context', 20, (v) =>
      text(v, 'medical_context', 100));
  }
  if ('rest_days' in value) {
    out.rest_days = list(value.rest_days, 'rest_days', 7, (v) => (DAYS.includes(v) ? v : fail('rest_days')));
  }
  return out;
}

export function parseProfile(body) {
  return {
    full_name: text(body.full_name, 'full_name', 100) || fail('full_name'),
    age: integer(body.age, 'age', 1, 130),
    height_cm: integer(body.height_cm, 'height_cm', 30, 300),
    health_dna: healthDna(body.health_dna),
  };
}

export const parseWeightLog = (value = []) =>
  list(value, 'body_weight_log', 1, (entry) => ({
    date: text(entry?.date, 'date', 40),
    weight: number(entry?.weight, 'weight', 1, 700),
  }));
