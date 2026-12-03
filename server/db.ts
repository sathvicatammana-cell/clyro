import fs from 'fs';
import path from 'path';
import initSqlJs from 'sql.js';

let dbInstance: any = null;
const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'clyro.sqlite');

export async function getDb() {
  if (dbInstance) return dbInstance;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const SQL = await initSqlJs();
  let db: any;
  if (fs.existsSync(DB_FILE)) {
    const fileBuffer = fs.readFileSync(DB_FILE);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  // Run initial migrations
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      username TEXT UNIQUE NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      location TEXT NOT NULL DEFAULT 'India',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_services (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      service_id TEXT NOT NULL,
      service_name TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cost_records (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      service_id TEXT NOT NULL,
      date TEXT NOT NULL,
      cost REAL NOT NULL,
      usage_units REAL NOT NULL,
      region TEXT NOT NULL,
      team TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS anomalies (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      service_id TEXT NOT NULL,
      service_name TEXT NOT NULL,
      detected_at TEXT NOT NULL,
      previous_cost REAL NOT NULL,
      current_cost REAL NOT NULL,
      increase REAL NOT NULL,
      change_pct REAL NOT NULL,
      z_score REAL NOT NULL,
      severity TEXT NOT NULL,
      probable_cause TEXT NOT NULL,
      contributors_json TEXT NOT NULL,
      region TEXT NOT NULL,
      team TEXT NOT NULL,
      usage_increase TEXT NOT NULL,
      deployment_event TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS aws_prices (
      id TEXT PRIMARY KEY,
      service_id TEXT NOT NULL,
      service_name TEXT NOT NULL,
      region TEXT NOT NULL,
      pricing_model TEXT NOT NULL,
      previous_price REAL NOT NULL,
      current_price REAL NOT NULL,
      change_pct REAL NOT NULL,
      last_checked TEXT NOT NULL,
      status TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS alerts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      severity TEXT NOT NULL,
      alert_type TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
  `);

  dbInstance = db;
  saveDb();
  return dbInstance;
}

export function saveDb() {
  if (!dbInstance) return;
  const data = dbInstance.export();
  fs.writeFileSync(DB_FILE, Buffer.from(data));
}
