// modules/analytics/query.ts
// DB access helpers + schema capability detection (mysql2 pool from shared client).

import type { RowDataPacket } from 'mysql2';
import { getPool } from '../../db/client';

import { ATTRIBUTION_COLUMNS } from './sql';
import type { ColumnRow } from './types';

export async function one<T extends RowDataPacket>(sql: string): Promise<T | null> {
  const [rows] = await getPool().query<T[]>(sql);
  return rows[0] ?? null;
}

export async function many<T extends RowDataPacket>(sql: string): Promise<T[]> {
  const [rows] = await getPool().query<T[]>(sql);
  return rows;
}

let attributionColumnsCache: boolean | null = null;
let newsletterTableCache: boolean | null = null;

export async function hasAttributionColumns(): Promise<boolean> {
  if (attributionColumnsCache !== null) return attributionColumnsCache;
  const columnList = ATTRIBUTION_COLUMNS.map((c) => `'${c}'`).join(', ');
  const [rows] = await getPool().query<ColumnRow[]>(
    `SHOW COLUMNS FROM audit_request_logs WHERE Field IN (${columnList})`,
  );
  attributionColumnsCache = rows.length === ATTRIBUTION_COLUMNS.length;
  return attributionColumnsCache;
}

export async function hasNewsletterTable(): Promise<boolean> {
  if (newsletterTableCache !== null) return newsletterTableCache;
  const [rows] = await getPool().query<RowDataPacket[]>("SHOW TABLES LIKE 'newsletter_subscribers'");
  newsletterTableCache = rows.length > 0;
  return newsletterTableCache;
}
