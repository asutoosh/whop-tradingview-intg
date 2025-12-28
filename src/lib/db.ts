import Database from 'better-sqlite3';
import path from 'path';

// Initialize database
const dbPath = path.join(process.cwd(), 'app.db');
const db = new Database(dbPath);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');

// Initialize tables
db.exec(`
  -- TradingView credential sets
  CREATE TABLE IF NOT EXISTS creds (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    session_id TEXT NOT NULL,
    session_secret TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Product to indicator mappings
  CREATE TABLE IF NOT EXISTS mappings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    whop_product_id TEXT UNIQUE NOT NULL,
    tv_pub_id TEXT NOT NULL,
    cred_set TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cred_set) REFERENCES creds(name)
  );

  -- Processed webhook events (for idempotency)
  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    whop_event_id TEXT UNIQUE NOT NULL,
    event_type TEXT NOT NULL,
    processed_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Access logs for auditing
  CREATE TABLE IF NOT EXISTS access_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    action TEXT NOT NULL,
    tv_username TEXT NOT NULL,
    tv_pub_id TEXT NOT NULL,
    cred_set TEXT NOT NULL,
    whop_event_id TEXT,
    success INTEGER NOT NULL,
    error_message TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Type definitions
export interface Credential {
  id: number;
  name: string;
  session_id: string;
  session_secret: string;
  created_at: string;
  updated_at: string;
}

export interface Mapping {
  id: number;
  whop_product_id: string;
  tv_pub_id: string;
  cred_set: string;
  created_at: string;
}

export interface ProcessedEvent {
  id: number;
  whop_event_id: string;
  event_type: string;
  processed_at: string;
}

export interface AccessLog {
  id: number;
  action: string;
  tv_username: string;
  tv_pub_id: string;
  cred_set: string;
  whop_event_id: string | null;
  success: number;
  error_message: string | null;
  created_at: string;
}

// Credential operations
export function getAllCreds(): Credential[] {
  return db.prepare('SELECT * FROM creds ORDER BY name').all() as Credential[];
}

export function getCredByName(name: string): Credential | undefined {
  return db.prepare('SELECT * FROM creds WHERE name = ?').get(name) as Credential | undefined;
}

export function upsertCred(name: string, sessionId: string, sessionSecret: string): void {
  db.prepare(`
    INSERT INTO creds (name, session_id, session_secret)
    VALUES (?, ?, ?)
    ON CONFLICT(name) DO UPDATE SET
      session_id = excluded.session_id,
      session_secret = excluded.session_secret,
      updated_at = CURRENT_TIMESTAMP
  `).run(name, sessionId, sessionSecret);
}

export function deleteCred(name: string): void {
  db.prepare('DELETE FROM creds WHERE name = ?').run(name);
}

// Mapping operations
export function getAllMappings(): Mapping[] {
  return db.prepare('SELECT * FROM mappings ORDER BY whop_product_id').all() as Mapping[];
}

export function getMappingByProductId(productId: string): Mapping | undefined {
  return db.prepare('SELECT * FROM mappings WHERE whop_product_id = ?').get(productId) as Mapping | undefined;
}

export function upsertMapping(whopProductId: string, tvPubId: string, credSet: string): void {
  db.prepare(`
    INSERT INTO mappings (whop_product_id, tv_pub_id, cred_set)
    VALUES (?, ?, ?)
    ON CONFLICT(whop_product_id) DO UPDATE SET
      tv_pub_id = excluded.tv_pub_id,
      cred_set = excluded.cred_set
  `).run(whopProductId, tvPubId, credSet);
}

export function deleteMapping(whopProductId: string): void {
  db.prepare('DELETE FROM mappings WHERE whop_product_id = ?').run(whopProductId);
}

// Event operations (idempotency)
export function isEventProcessed(eventId: string): boolean {
  const result = db.prepare('SELECT 1 FROM events WHERE whop_event_id = ?').get(eventId);
  return !!result;
}

export function markEventProcessed(eventId: string, eventType: string): void {
  db.prepare('INSERT INTO events (whop_event_id, event_type) VALUES (?, ?)').run(eventId, eventType);
}

// Access log operations
export function logAccess(
  action: 'grant' | 'revoke',
  tvUsername: string,
  tvPubId: string,
  credSet: string,
  success: boolean,
  whopEventId?: string,
  errorMessage?: string
): void {
  db.prepare(`
    INSERT INTO access_logs (action, tv_username, tv_pub_id, cred_set, whop_event_id, success, error_message)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(action, tvUsername, tvPubId, credSet, whopEventId || null, success ? 1 : 0, errorMessage || null);
}

export function getRecentLogs(limit: number = 50): AccessLog[] {
  return db.prepare('SELECT * FROM access_logs ORDER BY created_at DESC LIMIT ?').all(limit) as AccessLog[];
}

export default db;
