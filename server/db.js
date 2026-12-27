import pg from 'pg';
import { attachDatabasePool } from '@vercel/functions';

let pool;

export function query(text, params) {
  if (!pool) {
    // Pooled URL at runtime; the direct URL is only for migrations.
    pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
    pool.on('error', (error) => console.error('Database pool error:', error.message));
    attachDatabasePool(pool);
  }
  return pool.query(text, params);
}
