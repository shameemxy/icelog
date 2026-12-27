import { useState } from 'react';

export { hoursBetween } from './hours.js';

// Meals, water, sleep, movement, weight and the routine live in this browser.
// Only the profile is stored on the server.
export const KEYS = {
  meals: 'icelog_diet_history',
  water: 'icelog_water_history',
  movement: 'icelog_activity_history',
  sleep: 'icelog_sleep_history',
  weight: 'icelog_weight_history',
  exercises: 'icelog_exercises',
  dayNames: 'icelog_day_names',
  calorieGoal: 'icelog_calorie_target',
  proteinGoal: 'icelog_protein_target',
  waterGoal: 'icelog_water_target',
  tiles: 'icelog_layout',
  motto: 'icelog_motivation_text',
  photos: 'icelog_motivation_images',
  muteSkip: 'icelog_mute_timer_warning',
  muteRest: 'icelog_mute_rest_warning',
};

export const GOALS = { calories: 2500, protein: 120, water: 3000, sleep: 8, movement: 45 };

// The showcase account keeps its log under its own prefix, so it never mixes
// with a log somebody already keeps in this browser.
let space = '';
export const setSpace = (name) => { space = name; };

export function read(key, fallback) {
  const raw = localStorage.getItem(space + key);
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

/** Returns false when the browser has no room left (photos can fill it). */
export function write(key, value) {
  try {
    localStorage.setItem(space + key, typeof value === 'string' ? value : JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function useStored(key, fallback) {
  const [value, setValue] = useState(() => read(key, fallback));
  const save = (next) => {
    const stored = write(key, next);
    if (stored) setValue(next);
    return stored;
  };
  return [value, save];
}

const two = (n) => String(n).padStart(2, '0');

export const dayKey = (date = new Date()) =>
  `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;

export const dayDate = (key) => new Date(`${key}T00:00`);

export const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const weekday = (date = new Date()) => WEEK[(date.getDay() + 6) % 7];

export const longDay = (key) =>
  dayDate(key).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

export const shortDay = (key) =>
  dayDate(key).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

/** The last `count` days, oldest first, ending today. */
export const lastDays = (count) =>
  Array.from({ length: count }, (_, i) => {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - (count - 1 - i));
    return dayKey(date);
  });

export const sum = (entries, field) =>
  entries.reduce((total, entry) => total + (Number(entry[field]) || 0), 0);

export const onDay = (entries, key) => entries.filter((entry) => entry.date === key);

export const mean = (values) => {
  const logged = values.filter((value) => value > 0);
  return logged.length ? logged.reduce((a, b) => a + b, 0) / logged.length : 0;
};

/** Ids are the time an entry was saved, so they also say when it happened. */
export const savedAt = (entry) => new Date(Number(entry.id));

export const clock = (date) =>
  date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

export const number = (value) => Math.round(value).toLocaleString('en-US');

/** Days in a row with at least one meal logged. Today may still be open. */
export function streak(meals) {
  const logged = new Set(meals.map((meal) => meal.date));
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  if (!logged.has(dayKey(date))) date.setDate(date.getDate() - 1);
  let days = 0;
  while (logged.has(dayKey(date))) {
    days += 1;
    date.setDate(date.getDate() - 1);
  }
  return days;
}

/** Ids are the moment of saving, see savedAt. */
export const newId = () => Date.now().toString();
