const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

// Get all tasks with filtering
router.get('/', (req, res) => {
  try {
    const { 
      account_id, contact_id, deal_id, status, priority,
      due_from, due_to, overdue, limit = 100, offset = 0
    } = req.query;

    let query = `
      SELECT t.*, 
        a.company_name as account_name, 
        c.name as contact_name,
        d.deal_name
      FROM tasks t
      LEFT JOIN accounts a ON t.account_id = a.id
      LEFT JOIN contacts c ON t.contact_id = c.id
      LEFT JOIN deals d ON t.deal_id = d.id
      WHERE 1=1
    `;
    const params = [];

    if (account_id) {
      query += ' AND t.account_id = ?';
      params.push(account_id);
    }
    if (contact_id) {
      query += ' AND t.contact_id = ?';
      params.push(contact_id);
    }
    if (deal_id) {
      query += ' AND t.deal_id = ?';
      params.push(deal_id);
    }
    if (status) {
      query += ' AND t.status = ?';
      params.push(status);
    }
    if (priority) {
      query += ' AND t.priority = ?';
      params.push(priority);
    }
    if (due_from) {
      query += ' AND t.due_date >= ?';
      params.push(due_from);
    }
    if (due_to) {
      query += ' AND t.due_date <= ?';
      params.push(due_to);
    }
    if (overdue === 'true') {
      query += ' AND t.due_date < date("now") AND t.status != "Done"';
    }

    query += ` ORDER BY 
      CASE t.status WHEN 'To Do' THEN 1 WHEN 'In Progress' THEN 2 ELSE 3 END,
      CASE t.priority WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END,
      t.due_date ASC NULLS LAST
      LIMIT ? OFFSET ?
    `;
    params.push(parseInt(limit), parseInt(offset));

    const tasks = db.prepare(query).all(...params);
    res.json(tasks);
  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({ error: 'Failed to get tasks' });
  }
});

// Get overdue tasks (for dashboard)
router.get('/overdue', (req, res) => {
  try {
    const tasks = db.prepare(`
      SELECT t.*, 
        a.company_name as account_name, 
        c.name as contact_name,
        d.deal_name
      FROM tasks t
      LEFT JOIN accounts a ON t.account_id = a.id
      LEFT JOIN contacts c ON t.contact_id = c.id
      LEFT JOIN deals d ON t.deal_id = d.id
      WHERE t.due_date < date('now') AND t.status != 'Done'
      ORDER BY t.due_date ASC
    `).all();

    res.json(tasks);
  } catch (error) {
    console.error('Get overdue tasks error:', error);
    res.status(500).json({ error: 'Failed to get overdue tasks' });
  }
});

// Get task stats (for dashboard)
router.get('/stats/summary', (req, res) => {
  try {
    const byStatus = db.prepare(`
      SELECT status, COUNT(*) as count 
      FROM tasks 
      GROUP BY status
    `).all();

    const overdue = db.prepare(`
      SELECT COUNT(*) as count 
      FROM tasks 
      WHERE due_date < date('now') AND status != 'Done'
    `).get();

    const dueToday = db.prepare(`
      SELECT COUNT(*) as count 
      FROM tasks 
      WHERE due_date = date('now') AND status != 'Done'
    `).get();

    const dueThisWeek = db.prepare(`
      SELECT COUNT(*) as count 
      FROM tasks 
      WHERE due_date >= date('now') 
      AND due_date <= date('now', '+7 days') 
      AND status != 'Done'
    `).get();

    res.json({
      byStatus,
      overdue: overdue.count,
      dueToday: dueToday.count,
      dueThisWeek: dueThisWeek.count
    });
  } catch (error) {
    console.error('Get task stats error:', error);
    res.status(500).json({ error: 'Failed to get task stats' });
  }
});

// Get single task
router.get('/:id', (req, res) => {
  try {
    const task = db.prepare(`
      SELECT t.*, 
        a.company_name as account_name, 
        c.name as contact_name,
        d.deal_name
      FROM tasks t
      LEFT JOIN accounts a ON t.account_id = a.id
      LEFT JOIN contacts c ON t.contact_id = c.id
      LEFT JOIN deals d ON t.deal_id = d.id
      WHERE t.id = ?
    `).get(req.params.id);

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    res.json(task);
  } catch (error) {
    console.error('Get task error:', error);
    res.status(500).json({ error: 'Failed to get task' });
  }
});

// Create task
router.post('/', (req, res) => {
  try {
    const {
      title, due_date, priority, status,
      account_id, contact_id, deal_id, notes, assigned_to
    } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Title is required' });
    }

    const id = uuidv4();

    db.prepare(`
      INSERT INTO tasks (
        id, title, due_date, priority, status,
        account_id, contact_id, deal_id, notes, assigned_to, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, title, due_date || null, priority || 'Medium', status || 'To Do',
      account_id || null, contact_id || null, deal_id || null,
      notes || null, assigned_to || null, req.user.id
    );

    const task = db.prepare(`
      SELECT t.*, a.company_name as account_name, c.name as contact_name
      FROM tasks t
      LEFT JOIN accounts a ON t.account_id = a.id
      LEFT JOIN contacts c ON t.contact_id = c.id
      WHERE t.id = ?
    `).get(id);

    res.status(201).json(task);
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

// Update task
router.put('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT id FROM tasks WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const {
      title, due_date, priority, status,
      account_id, contact_id, deal_id, notes, assigned_to
    } = req.body;

    db.prepare(`
      UPDATE tasks SET
        title = COALESCE(?, title),
        due_date = ?,
        priority = COALESCE(?, priority),
        status = COALESCE(?, status),
        account_id = ?,
        contact_id = ?,
        deal_id = ?,
        notes = ?,
        assigned_to = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      title, due_date, priority, status,
      account_id, contact_id, deal_id, notes, assigned_to, req.params.id
    );

    const task = db.prepare(`
      SELECT t.*, a.company_name as account_name, c.name as contact_name
      FROM tasks t
      LEFT JOIN accounts a ON t.account_id = a.id
      LEFT JOIN contacts c ON t.contact_id = c.id
      WHERE t.id = ?
    `).get(req.params.id);

    res.json(task);
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({ error: 'Failed to update task' });
  }
});

// Quick update task status
router.patch('/:id/status', (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['To Do', 'In Progress', 'Done'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    db.prepare(`
      UPDATE tasks SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `).run(status, req.params.id);

    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
    
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    res.json(task);
  } catch (error) {
    console.error('Update task status error:', error);
    res.status(500).json({ error: 'Failed to update task status' });
  }
});

// Delete task
router.delete('/:id', (req, res) => {
  try {
    const result = db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    res.json({ message: 'Task deleted' });
  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

module.exports = router;
