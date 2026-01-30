const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

// Get all activities with filtering
router.get('/', (req, res) => {
  try {
    const { 
      account_id, contact_id, deal_id, activity_type,
      date_from, date_to, limit = 100, offset = 0
    } = req.query;

    let query = `
      SELECT act.*, 
        a.company_name as account_name, 
        c.name as contact_name,
        d.deal_name
      FROM activities act
      LEFT JOIN accounts a ON act.account_id = a.id
      LEFT JOIN contacts c ON act.contact_id = c.id
      LEFT JOIN deals d ON act.deal_id = d.id
      WHERE 1=1
    `;
    const params = [];

    if (account_id) {
      query += ' AND act.account_id = ?';
      params.push(account_id);
    }
    if (contact_id) {
      query += ' AND act.contact_id = ?';
      params.push(contact_id);
    }
    if (deal_id) {
      query += ' AND act.deal_id = ?';
      params.push(deal_id);
    }
    if (activity_type) {
      query += ' AND act.activity_type = ?';
      params.push(activity_type);
    }
    if (date_from) {
      query += ' AND act.activity_date >= ?';
      params.push(date_from);
    }
    if (date_to) {
      query += ' AND act.activity_date <= ?';
      params.push(date_to);
    }

    query += ' ORDER BY act.activity_date DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const activities = db.prepare(query).all(...params);
    res.json(activities);
  } catch (error) {
    console.error('Get activities error:', error);
    res.status(500).json({ error: 'Failed to get activities' });
  }
});

// Get recent activities (for dashboard)
router.get('/recent', (req, res) => {
  try {
    const { limit = 10 } = req.query;

    const activities = db.prepare(`
      SELECT act.*, 
        a.company_name as account_name, 
        c.name as contact_name,
        d.deal_name
      FROM activities act
      LEFT JOIN accounts a ON act.account_id = a.id
      LEFT JOIN contacts c ON act.contact_id = c.id
      LEFT JOIN deals d ON act.deal_id = d.id
      ORDER BY act.activity_date DESC
      LIMIT ?
    `).all(parseInt(limit));

    res.json(activities);
  } catch (error) {
    console.error('Get recent activities error:', error);
    res.status(500).json({ error: 'Failed to get recent activities' });
  }
});

// Get single activity
router.get('/:id', (req, res) => {
  try {
    const activity = db.prepare(`
      SELECT act.*, 
        a.company_name as account_name, 
        c.name as contact_name,
        d.deal_name
      FROM activities act
      LEFT JOIN accounts a ON act.account_id = a.id
      LEFT JOIN contacts c ON act.contact_id = c.id
      LEFT JOIN deals d ON act.deal_id = d.id
      WHERE act.id = ?
    `).get(req.params.id);

    if (!activity) {
      return res.status(404).json({ error: 'Activity not found' });
    }

    res.json(activity);
  } catch (error) {
    console.error('Get activity error:', error);
    res.status(500).json({ error: 'Failed to get activity' });
  }
});

// Create activity
router.post('/', (req, res) => {
  try {
    const {
      activity_type, activity_date, account_id, contact_id,
      deal_id, subject, notes, follow_up_date, follow_up_task_created
    } = req.body;

    if (!activity_type || !activity_date) {
      return res.status(400).json({ error: 'Activity type and date are required' });
    }

    const id = uuidv4();

    db.prepare(`
      INSERT INTO activities (
        id, activity_type, activity_date, account_id, contact_id,
        deal_id, subject, notes, follow_up_date, follow_up_task_created, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, activity_type, activity_date, account_id || null, contact_id || null,
      deal_id || null, subject || null, notes || null, follow_up_date || null,
      follow_up_task_created ? 1 : 0, req.user.id
    );

    // Update contact's last contacted date if contact is linked
    if (contact_id) {
      db.prepare(`
        UPDATE contacts SET last_contacted_date = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND (last_contacted_date IS NULL OR last_contacted_date < ?)
      `).run(activity_date, contact_id, activity_date);
    }

    // Create follow-up task if requested
    if (follow_up_date && follow_up_task_created) {
      const taskId = uuidv4();
      db.prepare(`
        INSERT INTO tasks (
          id, title, due_date, priority, status,
          account_id, contact_id, deal_id, notes, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        taskId, `Follow up: ${subject || activity_type}`, follow_up_date, 'Medium', 'To Do',
        account_id || null, contact_id || null, deal_id || null,
        `Follow up from ${activity_type} on ${activity_date}`, req.user.id
      );
    }

    const activity = db.prepare(`
      SELECT act.*, a.company_name as account_name, c.name as contact_name
      FROM activities act
      LEFT JOIN accounts a ON act.account_id = a.id
      LEFT JOIN contacts c ON act.contact_id = c.id
      WHERE act.id = ?
    `).get(id);

    res.status(201).json(activity);
  } catch (error) {
    console.error('Create activity error:', error);
    res.status(500).json({ error: 'Failed to create activity' });
  }
});

// Update activity
router.put('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT id FROM activities WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Activity not found' });
    }

    const {
      activity_type, activity_date, account_id, contact_id,
      deal_id, subject, notes, follow_up_date, follow_up_task_created
    } = req.body;

    db.prepare(`
      UPDATE activities SET
        activity_type = COALESCE(?, activity_type),
        activity_date = COALESCE(?, activity_date),
        account_id = ?,
        contact_id = ?,
        deal_id = ?,
        subject = ?,
        notes = ?,
        follow_up_date = ?,
        follow_up_task_created = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      activity_type, activity_date, account_id, contact_id,
      deal_id, subject, notes, follow_up_date,
      follow_up_task_created ? 1 : 0, req.params.id
    );

    const activity = db.prepare(`
      SELECT act.*, a.company_name as account_name, c.name as contact_name
      FROM activities act
      LEFT JOIN accounts a ON act.account_id = a.id
      LEFT JOIN contacts c ON act.contact_id = c.id
      WHERE act.id = ?
    `).get(req.params.id);

    res.json(activity);
  } catch (error) {
    console.error('Update activity error:', error);
    res.status(500).json({ error: 'Failed to update activity' });
  }
});

// Delete activity
router.delete('/:id', (req, res) => {
  try {
    const result = db.prepare('DELETE FROM activities WHERE id = ?').run(req.params.id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Activity not found' });
    }

    res.json({ message: 'Activity deleted' });
  } catch (error) {
    console.error('Delete activity error:', error);
    res.status(500).json({ error: 'Failed to delete activity' });
  }
});

module.exports = router;
