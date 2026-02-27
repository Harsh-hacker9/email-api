import Database from 'better-sqlite3';

const db = new Database('app.db');

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Initialize schema
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    displayName TEXT,
    company TEXT,
    website TEXT,
    plan TEXT DEFAULT 'free',
    twoFactorEnabled BOOLEAN DEFAULT 0,
    twoFactorSecret TEXT,
    smtpHost TEXT,
    smtpPort INTEGER,
    smtpUser TEXT,
    smtpPass TEXT,
    smtpSecure BOOLEAN DEFAULT 1,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS templates (
    id TEXT PRIMARY KEY,
    userId TEXT NOT NULL,
    name TEXT NOT NULL,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    variables TEXT,
    category TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS email_logs (
    id TEXT PRIMARY KEY,
    userId TEXT,
    templateId TEXT,
    recipient TEXT NOT NULL,
    subject TEXT NOT NULL,
    status TEXT DEFAULT 'queued',
    provider TEXT,
    providerMessageId TEXT,
    metadata TEXT,
    openedAt DATETIME,
    clickedAt DATETIME,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (templateId) REFERENCES templates(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS subscribers (
    id TEXT PRIMARY KEY,
    userId TEXT NOT NULL,
    email TEXT NOT NULL,
    name TEXT,
    status TEXT DEFAULT 'active',
    customFields TEXT,
    subscribedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    unsubscribedAt DATETIME,
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS api_keys (
    id TEXT PRIMARY KEY,
    userId TEXT NOT NULL,
    apiKey TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    plan TEXT DEFAULT 'free',
    status TEXT DEFAULT 'active',
    permissions TEXT,
    lastUsed DATETIME,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
  );
  
  CREATE TABLE IF NOT EXISTS otps (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    code TEXT NOT NULL,
    expiresAt DATETIME NOT NULL,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS contact_submissions (
    id TEXT PRIMARY KEY,
    userId TEXT NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    message TEXT NOT NULL,
    ip TEXT,
    userAgent TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
  );
`);

// Migrations
try {
  db.exec("ALTER TABLE api_keys ADD COLUMN plan TEXT DEFAULT 'free'");
} catch (e) { /* Column likely exists */ }

try {
  db.exec("ALTER TABLE api_keys ADD COLUMN status TEXT DEFAULT 'active'");
} catch (e) { /* Column likely exists */ }

try {
  db.exec("ALTER TABLE users ADD COLUMN twoFactorEnabled BOOLEAN DEFAULT 0");
} catch (e) { /* Column likely exists */ }

try {
  db.exec("ALTER TABLE users ADD COLUMN twoFactorSecret TEXT");
} catch (e) { /* Column likely exists */ }

try {
  db.exec("ALTER TABLE users ADD COLUMN smtpHost TEXT");
} catch (e) { /* Column likely exists */ }

try {
  db.exec("ALTER TABLE users ADD COLUMN smtpPort INTEGER");
} catch (e) { /* Column likely exists */ }

try {
  db.exec("ALTER TABLE users ADD COLUMN smtpUser TEXT");
} catch (e) { /* Column likely exists */ }

try {
  db.exec("ALTER TABLE users ADD COLUMN smtpPass TEXT");
} catch (e) { /* Column likely exists */ }

try {
  db.exec("ALTER TABLE users ADD COLUMN smtpSecure BOOLEAN DEFAULT 1");
} catch (e) { /* Column likely exists */ }

try {
  db.exec("ALTER TABLE api_keys ADD COLUMN permissions TEXT");
} catch (e) { /* Column likely exists */ }

export default db;
