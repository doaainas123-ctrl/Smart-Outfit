/**
 * Create the tables and the demo community feed.
 * Run once:  npm run db:init   (safe to re-run — every statement is IF NOT EXISTS)
 */
import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { pool } from './db.js';

const sql = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
await pool.query(sql);
console.log('Database ready.');
await pool.end();
