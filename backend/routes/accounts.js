const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

// Get all accounts with filtering
router.get('/', (req, res) => {
  try {
    const { 
      search, company_type, account_tier, account_status, 
      current_cms, oasis_customer, state_province,
      sort_by = 'company_name', sort_order = 'ASC',
      limit = 100, offset = 0
    } = req.query;

    let query = 'SELECT * FROM accounts WHERE 1=1';
    const params = [];

    if (search) {
      query += ' AND (company_name LIKE ? OR notes LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    if (company_type) {
      query += ' AND company_type = ?';
      params.push(company_type);
    }
    if (account_tier) {
      query += ' AND account_tier = ?';
      params.push(account_tier);
    }
    if (account_status) {
      query += ' AND account_status = ?';
      params.push(account_status);
    }
    if (current_cms) {
      query += ' AND current_cms = ?';
      params.push(current_cms);
    }
    if (oasis_customer) {
      query += ' AND oasis_customer = ?';
      params.push(oasis_customer);
    }
    if (state_province) {
      query += ' AND state_province = ?';
      params.push(state_province);
    }

    // Validate sort column to prevent SQL injection
    const allowedSorts = ['company_name', 'company_type', 'account_tier', 'account_status', 'total_slot_machines', 'estimated_acv_potential', 'created_at'];
    const sortCol = allowedSorts.includes(sort_by) ? sort_by : 'company_name';
    const sortDir = sort_order.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    query += ` ORDER BY ${sortCol} ${sortDir} LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), parseInt(offset));

    const accounts = db.prepare(query).all(...params);

    // Get total count for pagination
    let countQuery = 'SELECT COUNT(*) as total FROM accounts WHERE 1=1';
    const countParams = params.slice(0, -2); // Remove limit and offset
    const total = db.prepare(countQuery.replace('SELECT *', 'SELECT COUNT(*) as total').replace(` ORDER BY ${sortCol} ${sortDir} LIMIT ? OFFSET ?`, '')).get(...countParams);

    res.json({ accounts, total: total?.total || accounts.length });
  } catch (error) {
    console.error('Get accounts error:', error);
    res.status(500).json({ error: 'Failed to get accounts' });
  }
});

// Get single account with related data
router.get('/:id', (req, res) => {
  try {
    const account = db.prepare('SELECT * FROM accounts WHERE id = ?').get(req.params.id);
    
    if (!account) {
      return res.status(404).json({ error: 'Account not found' });
    }

    // Get related data
    const properties = db.prepare('SELECT * FROM properties WHERE account_id = ? ORDER BY property_name').all(req.params.id);
    const contacts = db.prepare('SELECT * FROM contacts WHERE account_id = ? ORDER BY is_primary_contact DESC, name').all(req.params.id);
    const deals = db.prepare('SELECT * FROM deals WHERE account_id = ? ORDER BY created_at DESC').all(req.params.id);
    const activities = db.prepare('SELECT * FROM activities WHERE account_id = ? ORDER BY activity_date DESC LIMIT 50').all(req.params.id);
    const tasks = db.prepare('SELECT * FROM tasks WHERE account_id = ? AND status != ? ORDER BY due_date').all(req.params.id, 'Done');

    res.json({
      ...account,
      properties,
      contacts,
      deals,
      activities,
      tasks
    });
  } catch (error) {
    console.error('Get account error:', error);
    res.status(500).json({ error: 'Failed to get account' });
  }
});

// Create account
router.post('/', (req, res) => {
  try {
    const {
      company_name, company_type, num_properties, total_slot_machines,
      current_cms, current_dispatch, oasis_customer, state_province,
      gaming_jurisdiction, estimated_revenue, estimated_acv_potential,
      account_tier, account_status, website, notes
    } = req.body;

    if (!company_name) {
      return res.status(400).json({ error: 'Company name is required' });
    }

    const id = uuidv4();

    db.prepare(`
      INSERT INTO accounts (
        id, company_name, company_type, num_properties, total_slot_machines,
        current_cms, current_dispatch, oasis_customer, state_province,
        gaming_jurisdiction, estimated_revenue, estimated_acv_potential,
        account_tier, account_status, website, notes, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, company_name, company_type || null, num_properties || 0, total_slot_machines || 0,
      current_cms || null, current_dispatch || null, oasis_customer || 'Unknown', state_province || null,
      gaming_jurisdiction || null, estimated_revenue || null, estimated_acv_potential || null,
      account_tier || null, account_status || 'Prospect', website || null, notes || null, req.user.id
    );

    const account = db.prepare('SELECT * FROM accounts WHERE id = ?').get(id);
    res.status(201).json(account);
  } catch (error) {
    console.error('Create account error:', error);
    res.status(500).json({ error: 'Failed to create account' });
  }
});

// Update account
router.put('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT id FROM accounts WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Account not found' });
    }

    const {
      company_name, company_type, num_properties, total_slot_machines,
      current_cms, current_dispatch, oasis_customer, state_province,
      gaming_jurisdiction, estimated_revenue, estimated_acv_potential,
      account_tier, account_status, website, notes
    } = req.body;

    db.prepare(`
      UPDATE accounts SET
        company_name = COALESCE(?, company_name),
        company_type = ?,
        num_properties = COALESCE(?, num_properties),
        total_slot_machines = COALESCE(?, total_slot_machines),
        current_cms = ?,
        current_dispatch = ?,
        oasis_customer = COALESCE(?, oasis_customer),
        state_province = ?,
        gaming_jurisdiction = ?,
        estimated_revenue = ?,
        estimated_acv_potential = ?,
        account_tier = ?,
        account_status = COALESCE(?, account_status),
        website = ?,
        notes = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      company_name, company_type, num_properties, total_slot_machines,
      current_cms, current_dispatch, oasis_customer, state_province,
      gaming_jurisdiction, estimated_revenue, estimated_acv_potential,
      account_tier, account_status, website, notes, req.params.id
    );

    const account = db.prepare('SELECT * FROM accounts WHERE id = ?').get(req.params.id);
    res.json(account);
  } catch (error) {
    console.error('Update account error:', error);
    res.status(500).json({ error: 'Failed to update account' });
  }
});

// Delete account
router.delete('/:id', (req, res) => {
  try {
    const result = db.prepare('DELETE FROM accounts WHERE id = ?').run(req.params.id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Account not found' });
    }

    res.json({ message: 'Account deleted' });
  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({ error: 'Failed to delete account' });
  }
});

// Get account stats (for dashboard)
router.get('/stats/summary', (req, res) => {
  try {
    const byStatus = db.prepare(`
      SELECT account_status, COUNT(*) as count 
      FROM accounts 
      GROUP BY account_status
    `).all();

    const byTier = db.prepare(`
      SELECT account_tier, COUNT(*) as count 
      FROM accounts 
      WHERE account_tier IS NOT NULL
      GROUP BY account_tier
    `).all();

    const byOasis = db.prepare(`
      SELECT oasis_customer, COUNT(*) as count 
      FROM accounts 
      GROUP BY oasis_customer
    `).all();

    const totalAccounts = db.prepare('SELECT COUNT(*) as count FROM accounts').get();
    const totalSlotMachines = db.prepare('SELECT SUM(total_slot_machines) as total FROM accounts').get();

    res.json({
      totalAccounts: totalAccounts.count,
      totalSlotMachines: totalSlotMachines.total || 0,
      byStatus,
      byTier,
      byOasis
    });
  } catch (error) {
    console.error('Get account stats error:', error);
    res.status(500).json({ error: 'Failed to get account stats' });
  }
});

module.exports = router;
