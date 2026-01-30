require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

// Initialize database (this also creates tables)
require('./database');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true
}));
app.use(express.json());

// Request logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
  next();
});

// API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/accounts', require('./routes/accounts'));
app.use('/api/properties', require('./routes/properties'));
app.use('/api/contacts', require('./routes/contacts'));
app.use('/api/deals', require('./routes/deals'));
app.use('/api/activities', require('./routes/activities'));
app.use('/api/tasks', require('./routes/tasks'));

// Dashboard endpoint (aggregated stats)
const { authenticateToken } = require('./middleware/auth');
const db = require('./database');

app.get('/api/dashboard', authenticateToken, (req, res) => {
  try {
    // Pipeline stats
    const pipelineByStage = db.prepare(`
      SELECT deal_stage, COUNT(*) as count, SUM(estimated_acv) as total_value
      FROM deals
      WHERE deal_stage NOT IN ('Closed Won', 'Closed Lost')
      GROUP BY deal_stage
    `).all();

    const totalPipeline = db.prepare(`
      SELECT SUM(estimated_acv) as total 
      FROM deals 
      WHERE deal_stage NOT IN ('Closed Won', 'Closed Lost')
    `).get();

    // Deals closing this month
    const closingThisMonth = db.prepare(`
      SELECT d.*, a.company_name as account_name
      FROM deals d
      LEFT JOIN accounts a ON d.account_id = a.id
      WHERE d.expected_close_date >= date('now', 'start of month')
      AND d.expected_close_date < date('now', 'start of month', '+1 month')
      AND d.deal_stage NOT IN ('Closed Won', 'Closed Lost')
      ORDER BY d.expected_close_date
    `).all();

    // Overdue tasks
    const overdueTasks = db.prepare(`
      SELECT t.*, a.company_name as account_name, c.name as contact_name
      FROM tasks t
      LEFT JOIN accounts a ON t.account_id = a.id
      LEFT JOIN contacts c ON t.contact_id = c.id
      WHERE t.due_date < date('now') AND t.status != 'Done'
      ORDER BY t.due_date
      LIMIT 10
    `).all();

    // Recent activities
    const recentActivities = db.prepare(`
      SELECT act.*, a.company_name as account_name, c.name as contact_name
      FROM activities act
      LEFT JOIN accounts a ON act.account_id = a.id
      LEFT JOIN contacts c ON act.contact_id = c.id
      ORDER BY act.activity_date DESC
      LIMIT 10
    `).all();

    // Key metrics
    const qualifiedLeads = db.prepare(`
      SELECT COUNT(*) as count FROM accounts WHERE account_status = 'Qualified'
    `).get();

    const demosThisMonth = db.prepare(`
      SELECT COUNT(*) as count FROM activities 
      WHERE activity_type = 'Demo' 
      AND activity_date >= date('now', 'start of month')
    `).get();

    const totalAccounts = db.prepare('SELECT COUNT(*) as count FROM accounts').get();
    const totalContacts = db.prepare('SELECT COUNT(*) as count FROM contacts').get();
    const openDeals = db.prepare(`
      SELECT COUNT(*) as count FROM deals WHERE deal_stage NOT IN ('Closed Won', 'Closed Lost')
    `).get();

    // Oasis customers (key strategic metric)
    const oasisCustomers = db.prepare(`
      SELECT COUNT(*) as count FROM accounts WHERE oasis_customer = 'Yes'
    `).get();

    res.json({
      pipeline: {
        byStage: pipelineByStage,
        total: totalPipeline.total || 0
      },
      closingThisMonth,
      overdueTasks,
      recentActivities,
      metrics: {
        totalAccounts: totalAccounts.count,
        totalContacts: totalContacts.count,
        openDeals: openDeals.count,
        qualifiedLeads: qualifiedLeads.count,
        demosThisMonth: demosThisMonth.count,
        oasisCustomers: oasisCustomers.count,
        totalPipeline: totalPipeline.total || 0
      }
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: 'Failed to load dashboard' });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Serve static frontend in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../frontend/dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
  });
}

// Error handling
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Adept CRM API running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;
