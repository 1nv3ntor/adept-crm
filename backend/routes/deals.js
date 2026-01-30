const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

const DEAL_STAGES = ['Lead', 'Discovery', 'Demo Scheduled', 'Demo Complete', 'Proposal Sent', 'Negotiation', 'Closed Won', 'Closed Lost'];

// Get all deals with filtering
router.get('/', (req, res) => {
  try {
    const { 
      account_id, deal_stage, product, 
      expected_close_from, expected_close_to,
      sort_by = 'created_at', sort_order = 'DESC'
    } = req.query;

    let query = `
      SELECT d.*, a.company_name as account_name, c.name as contact_name
      FROM deals d
      LEFT JOIN accounts a ON d.account_id = a.id
      LEFT JOIN contacts c ON d.primary_contact_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (account_id) {
      query += ' AND d.account_id = ?';
      params.push(account_id);
    }
    if (deal_stage) {
      query += ' AND d.deal_stage = ?';
      params.push(deal_stage);
    }
    if (product) {
      query += ' AND d.products LIKE ?';
      params.push(`%${product}%`);
    }
    if (expected_close_from) {
      query += ' AND d.expected_close_date >= ?';
      params.push(expected_close_from);
    }
    if (expected_close_to) {
      query += ' AND d.expected_close_date <= ?';
      params.push(expected_close_to);
    }

    const allowedSorts = ['deal_name', 'estimated_acv', 'expected_close_date', 'created_at', 'probability'];
    const sortCol = allowedSorts.includes(sort_by) ? sort_by : 'created_at';
    const sortDir = sort_order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    query += ` ORDER BY d.${sortCol} ${sortDir}`;

    const deals = db.prepare(query).all(...params);
    res.json(deals);
  } catch (error) {
    console.error('Get deals error:', error);
    res.status(500).json({ error: 'Failed to get deals' });
  }
});

// Get pipeline view (deals grouped by stage)
router.get('/pipeline/view', (req, res) => {
  try {
    const pipeline = {};
    
    DEAL_STAGES.forEach(stage => {
      const deals = db.prepare(`
        SELECT d.*, a.company_name as account_name, c.name as contact_name
        FROM deals d
        LEFT JOIN accounts a ON d.account_id = a.id
        LEFT JOIN contacts c ON d.primary_contact_id = c.id
        WHERE d.deal_stage = ?
        ORDER BY d.expected_close_date ASC NULLS LAST
      `).all(stage);

      pipeline[stage] = {
        deals,
        count: deals.length,
        totalValue: deals.reduce((sum, d) => sum + (d.estimated_acv || 0), 0)
      };
    });

    res.json(pipeline);
  } catch (error) {
    console.error('Get pipeline error:', error);
    res.status(500).json({ error: 'Failed to get pipeline' });
  }
});

// Get deal stats (for dashboard)
router.get('/stats/summary', (req, res) => {
  try {
    const byStage = db.prepare(`
      SELECT deal_stage, COUNT(*) as count, SUM(estimated_acv) as total_value
      FROM deals
      GROUP BY deal_stage
    `).all();

    const totalPipeline = db.prepare(`
      SELECT SUM(estimated_acv) as total 
      FROM deals 
      WHERE deal_stage NOT IN ('Closed Won', 'Closed Lost')
    `).get();

    const closingThisMonth = db.prepare(`
      SELECT COUNT(*) as count, SUM(estimated_acv) as total_value
      FROM deals
      WHERE expected_close_date >= date('now', 'start of month')
      AND expected_close_date < date('now', 'start of month', '+1 month')
      AND deal_stage NOT IN ('Closed Won', 'Closed Lost')
    `).get();

    const demosThisMonth = db.prepare(`
      SELECT COUNT(*) as count
      FROM deals
      WHERE deal_stage IN ('Demo Scheduled', 'Demo Complete')
      AND updated_at >= date('now', 'start of month')
    `).get();

    const wonThisMonth = db.prepare(`
      SELECT COUNT(*) as count, SUM(estimated_acv) as total_value
      FROM deals
      WHERE deal_stage = 'Closed Won'
      AND updated_at >= date('now', 'start of month')
    `).get();

    res.json({
      byStage,
      totalPipeline: totalPipeline.total || 0,
      closingThisMonth: {
        count: closingThisMonth.count,
        value: closingThisMonth.total_value || 0
      },
      demosThisMonth: demosThisMonth.count,
      wonThisMonth: {
        count: wonThisMonth.count,
        value: wonThisMonth.total_value || 0
      }
    });
  } catch (error) {
    console.error('Get deal stats error:', error);
    res.status(500).json({ error: 'Failed to get deal stats' });
  }
});

// Get single deal
router.get('/:id', (req, res) => {
  try {
    const deal = db.prepare(`
      SELECT d.*, a.company_name as account_name, c.name as contact_name, c.email as contact_email
      FROM deals d
      LEFT JOIN accounts a ON d.account_id = a.id
      LEFT JOIN contacts c ON d.primary_contact_id = c.id
      WHERE d.id = ?
    `).get(req.params.id);

    if (!deal) {
      return res.status(404).json({ error: 'Deal not found' });
    }

    // Get activities for this deal
    const activities = db.prepare(`
      SELECT * FROM activities WHERE deal_id = ? ORDER BY activity_date DESC
    `).all(req.params.id);

    // Get tasks for this deal
    const tasks = db.prepare(`
      SELECT * FROM tasks WHERE deal_id = ? ORDER BY due_date
    `).all(req.params.id);

    res.json({ ...deal, activities, tasks });
  } catch (error) {
    console.error('Get deal error:', error);
    res.status(500).json({ error: 'Failed to get deal' });
  }
});

// Create deal
router.post('/', (req, res) => {
  try {
    const {
      deal_name, account_id, primary_contact_id, products,
      deal_stage, num_machines_in_scope, estimated_acv,
      expected_close_date, probability, lost_reason,
      competition, notes
    } = req.body;

    if (!deal_name) {
      return res.status(400).json({ error: 'Deal name is required' });
    }

    const id = uuidv4();
    const productsJson = Array.isArray(products) ? JSON.stringify(products) : products;

    db.prepare(`
      INSERT INTO deals (
        id, deal_name, account_id, primary_contact_id, products,
        deal_stage, num_machines_in_scope, estimated_acv,
        expected_close_date, probability, lost_reason,
        competition, notes, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, deal_name, account_id || null, primary_contact_id || null, productsJson || null,
      deal_stage || 'Lead', num_machines_in_scope || 0, estimated_acv || null,
      expected_close_date || null, probability || 0, lost_reason || null,
      competition || null, notes || null, req.user.id
    );

    const deal = db.prepare(`
      SELECT d.*, a.company_name as account_name
      FROM deals d
      LEFT JOIN accounts a ON d.account_id = a.id
      WHERE d.id = ?
    `).get(id);

    res.status(201).json(deal);
  } catch (error) {
    console.error('Create deal error:', error);
    res.status(500).json({ error: 'Failed to create deal' });
  }
});

// Update deal
router.put('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT id FROM deals WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Deal not found' });
    }

    const {
      deal_name, account_id, primary_contact_id, products,
      deal_stage, num_machines_in_scope, estimated_acv,
      expected_close_date, probability, lost_reason,
      competition, notes
    } = req.body;

    const productsJson = Array.isArray(products) ? JSON.stringify(products) : products;

    db.prepare(`
      UPDATE deals SET
        deal_name = COALESCE(?, deal_name),
        account_id = ?,
        primary_contact_id = ?,
        products = ?,
        deal_stage = COALESCE(?, deal_stage),
        num_machines_in_scope = COALESCE(?, num_machines_in_scope),
        estimated_acv = ?,
        expected_close_date = ?,
        probability = COALESCE(?, probability),
        lost_reason = ?,
        competition = ?,
        notes = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      deal_name, account_id, primary_contact_id, productsJson,
      deal_stage, num_machines_in_scope, estimated_acv,
      expected_close_date, probability, lost_reason,
      competition, notes, req.params.id
    );

    const deal = db.prepare(`
      SELECT d.*, a.company_name as account_name
      FROM deals d
      LEFT JOIN accounts a ON d.account_id = a.id
      WHERE d.id = ?
    `).get(req.params.id);

    res.json(deal);
  } catch (error) {
    console.error('Update deal error:', error);
    res.status(500).json({ error: 'Failed to update deal' });
  }
});

// Update deal stage (for drag-and-drop)
router.patch('/:id/stage', (req, res) => {
  try {
    const { deal_stage } = req.body;

    if (!DEAL_STAGES.includes(deal_stage)) {
      return res.status(400).json({ error: 'Invalid deal stage' });
    }

    db.prepare(`
      UPDATE deals SET deal_stage = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `).run(deal_stage, req.params.id);

    const deal = db.prepare('SELECT * FROM deals WHERE id = ?').get(req.params.id);
    
    if (!deal) {
      return res.status(404).json({ error: 'Deal not found' });
    }

    res.json(deal);
  } catch (error) {
    console.error('Update deal stage error:', error);
    res.status(500).json({ error: 'Failed to update deal stage' });
  }
});

// Delete deal
router.delete('/:id', (req, res) => {
  try {
    const result = db.prepare('DELETE FROM deals WHERE id = ?').run(req.params.id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Deal not found' });
    }

    res.json({ message: 'Deal deleted' });
  } catch (error) {
    console.error('Delete deal error:', error);
    res.status(500).json({ error: 'Failed to delete deal' });
  }
});

module.exports = router;
