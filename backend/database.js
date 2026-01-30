const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const dbPath = process.env.DB_PATH || path.join(__dirname, 'data', 'crm.db');

// Ensure data directory exists
const fs = require('fs');
const dataDir = path.dirname(dbPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Initialize database schema
function initializeDatabase() {
  // Users table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      email TEXT,
      role TEXT DEFAULT 'user',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Accounts table
  db.exec(`
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      company_name TEXT NOT NULL,
      company_type TEXT CHECK(company_type IN ('Tribal', 'Commercial', 'Cruise Line', 'Racetrack')),
      num_properties INTEGER DEFAULT 0,
      total_slot_machines INTEGER DEFAULT 0,
      current_cms TEXT CHECK(current_cms IN ('Aristocrat Oasis', 'IGT Advantage', 'Konami Synkros', 'Scientific Games', 'Other', 'None')),
      current_dispatch TEXT CHECK(current_dispatch IN ('Manual/Radio', 'Homegrown', 'Competitor XYZ', 'None')),
      oasis_customer TEXT CHECK(oasis_customer IN ('Yes', 'No', 'Unknown')) DEFAULT 'Unknown',
      state_province TEXT,
      gaming_jurisdiction TEXT,
      estimated_revenue REAL,
      estimated_acv_potential REAL,
      account_tier TEXT CHECK(account_tier IN ('Tier 1 Enterprise', 'Tier 2 Strategic', 'Tier 3 Opportunistic')),
      account_status TEXT CHECK(account_status IN ('Prospect', 'Contacted', 'Qualified', 'Negotiating', 'Customer', 'Churned')) DEFAULT 'Prospect',
      website TEXT,
      notes TEXT,
      created_by TEXT REFERENCES users(id),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Properties table
  db.exec(`
    CREATE TABLE IF NOT EXISTS properties (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      property_name TEXT NOT NULL,
      address TEXT,
      num_slot_machines INTEGER DEFAULT 0,
      num_table_games INTEGER DEFAULT 0,
      property_type TEXT CHECK(property_type IN ('Casino Floor', 'Hotel Casino', 'Resort', 'Card Room')),
      local_cms TEXT,
      local_dispatch TEXT,
      go_live_date DATE,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Contacts table
  db.exec(`
    CREATE TABLE IF NOT EXISTS contacts (
      id TEXT PRIMARY KEY,
      account_id TEXT REFERENCES accounts(id) ON DELETE SET NULL,
      property_id TEXT REFERENCES properties(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      title TEXT,
      role_type TEXT CHECK(role_type IN ('Slot Director', 'VP Operations', 'IT Director', 'CIO', 'GM', 'Other')),
      email TEXT,
      phone TEXT,
      linkedin_url TEXT,
      is_decision_maker INTEGER DEFAULT 0,
      is_primary_contact INTEGER DEFAULT 0,
      notes TEXT,
      last_contacted_date DATE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Deals table
  db.exec(`
    CREATE TABLE IF NOT EXISTS deals (
      id TEXT PRIMARY KEY,
      deal_name TEXT NOT NULL,
      account_id TEXT REFERENCES accounts(id) ON DELETE SET NULL,
      primary_contact_id TEXT REFERENCES contacts(id) ON DELETE SET NULL,
      products TEXT,
      deal_stage TEXT CHECK(deal_stage IN ('Lead', 'Discovery', 'Demo Scheduled', 'Demo Complete', 'Proposal Sent', 'Negotiation', 'Closed Won', 'Closed Lost')) DEFAULT 'Lead',
      num_machines_in_scope INTEGER DEFAULT 0,
      estimated_acv REAL,
      expected_close_date DATE,
      probability INTEGER DEFAULT 0,
      lost_reason TEXT,
      competition TEXT,
      notes TEXT,
      created_by TEXT REFERENCES users(id),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Activities table
  db.exec(`
    CREATE TABLE IF NOT EXISTS activities (
      id TEXT PRIMARY KEY,
      activity_type TEXT CHECK(activity_type IN ('Call', 'Email', 'Meeting', 'Demo', 'Conference', 'LinkedIn', 'Other')) NOT NULL,
      activity_date DATETIME NOT NULL,
      account_id TEXT REFERENCES accounts(id) ON DELETE SET NULL,
      contact_id TEXT REFERENCES contacts(id) ON DELETE SET NULL,
      deal_id TEXT REFERENCES deals(id) ON DELETE SET NULL,
      subject TEXT,
      notes TEXT,
      follow_up_date DATE,
      follow_up_task_created INTEGER DEFAULT 0,
      created_by TEXT REFERENCES users(id),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Tasks table
  db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      due_date DATE,
      priority TEXT CHECK(priority IN ('High', 'Medium', 'Low')) DEFAULT 'Medium',
      status TEXT CHECK(status IN ('To Do', 'In Progress', 'Done')) DEFAULT 'To Do',
      account_id TEXT REFERENCES accounts(id) ON DELETE SET NULL,
      contact_id TEXT REFERENCES contacts(id) ON DELETE SET NULL,
      deal_id TEXT REFERENCES deals(id) ON DELETE SET NULL,
      notes TEXT,
      assigned_to TEXT REFERENCES users(id),
      created_by TEXT REFERENCES users(id),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create indexes for performance
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_accounts_status ON accounts(account_status);
    CREATE INDEX IF NOT EXISTS idx_accounts_tier ON accounts(account_tier);
    CREATE INDEX IF NOT EXISTS idx_accounts_oasis ON accounts(oasis_customer);
    CREATE INDEX IF NOT EXISTS idx_properties_account ON properties(account_id);
    CREATE INDEX IF NOT EXISTS idx_contacts_account ON contacts(account_id);
    CREATE INDEX IF NOT EXISTS idx_deals_account ON deals(account_id);
    CREATE INDEX IF NOT EXISTS idx_deals_stage ON deals(deal_stage);
    CREATE INDEX IF NOT EXISTS idx_activities_account ON activities(account_id);
    CREATE INDEX IF NOT EXISTS idx_activities_date ON activities(activity_date);
    CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
    CREATE INDEX IF NOT EXISTS idx_tasks_due ON tasks(due_date);
  `);

  // Create default admin user if none exists
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get();
  if (userCount.count === 0) {
    const hashedPassword = bcrypt.hashSync('admin123', 10);
    db.prepare(`
      INSERT INTO users (id, username, password_hash, name, email, role)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(uuidv4(), 'admin', hashedPassword, 'Administrator', 'admin@adept4gaming.com', 'admin');
    console.log('Default admin user created (username: admin, password: admin123)');
  }
}

// Initialize on module load
initializeDatabase();

module.exports = db;
