const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

// Get all contacts with filtering
router.get('/', (req, res) => {
  try {
    const { 
      search, account_id, role_type, is_decision_maker,
      limit = 100, offset = 0
    } = req.query;

    let query = `
      SELECT c.*, a.company_name as account_name, p.property_name
      FROM contacts c
      LEFT JOIN accounts a ON c.account_id = a.id
      LEFT JOIN properties p ON c.property_id = p.id
      WHERE 1=1
    `;
    const params = [];

    if (search) {
      query += ' AND (c.name LIKE ? OR c.email LIKE ? OR c.title LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (account_id) {
      query += ' AND c.account_id = ?';
      params.push(account_id);
    }
    if (role_type) {
      query += ' AND c.role_type = ?';
      params.push(role_type);
    }
    if (is_decision_maker !== undefined) {
      query += ' AND c.is_decision_maker = ?';
      params.push(is_decision_maker === 'true' || is_decision_maker === '1' ? 1 : 0);
    }

    query += ' ORDER BY c.name LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const contacts = db.prepare(query).all(...params);
    res.json(contacts);
  } catch (error) {
    console.error('Get contacts error:', error);
    res.status(500).json({ error: 'Failed to get contacts' });
  }
});

// Get single contact
router.get('/:id', (req, res) => {
  try {
    const contact = db.prepare(`
      SELECT c.*, a.company_name as account_name, p.property_name
      FROM contacts c
      LEFT JOIN accounts a ON c.account_id = a.id
      LEFT JOIN properties p ON c.property_id = p.id
      WHERE c.id = ?
    `).get(req.params.id);

    if (!contact) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    // Get activities with this contact
    const activities = db.prepare(`
      SELECT * FROM activities WHERE contact_id = ? ORDER BY activity_date DESC LIMIT 20
    `).all(req.params.id);

    // Get deals with this contact
    const deals = db.prepare(`
      SELECT * FROM deals WHERE primary_contact_id = ? ORDER BY created_at DESC
    `).all(req.params.id);

    res.json({ ...contact, activities, deals });
  } catch (error) {
    console.error('Get contact error:', error);
    res.status(500).json({ error: 'Failed to get contact' });
  }
});

// Create contact
router.post('/', (req, res) => {
  try {
    const {
      account_id, property_id, name, title, role_type,
      email, phone, linkedin_url, is_decision_maker,
      is_primary_contact, notes, last_contacted_date
    } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }

    const id = uuidv4();

    db.prepare(`
      INSERT INTO contacts (
        id, account_id, property_id, name, title, role_type,
        email, phone, linkedin_url, is_decision_maker,
        is_primary_contact, notes, last_contacted_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, account_id || null, property_id || null, name, title || null, role_type || null,
      email || null, phone || null, linkedin_url || null, is_decision_maker ? 1 : 0,
      is_primary_contact ? 1 : 0, notes || null, last_contacted_date || null
    );

    const contact = db.prepare(`
      SELECT c.*, a.company_name as account_name
      FROM contacts c
      LEFT JOIN accounts a ON c.account_id = a.id
      WHERE c.id = ?
    `).get(id);

    res.status(201).json(contact);
  } catch (error) {
    console.error('Create contact error:', error);
    res.status(500).json({ error: 'Failed to create contact' });
  }
});

// Update contact
router.put('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT id FROM contacts WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    const {
      account_id, property_id, name, title, role_type,
      email, phone, linkedin_url, is_decision_maker,
      is_primary_contact, notes, last_contacted_date
    } = req.body;

    db.prepare(`
      UPDATE contacts SET
        account_id = ?,
        property_id = ?,
        name = COALESCE(?, name),
        title = ?,
        role_type = ?,
        email = ?,
        phone = ?,
        linkedin_url = ?,
        is_decision_maker = ?,
        is_primary_contact = ?,
        notes = ?,
        last_contacted_date = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      account_id, property_id, name, title, role_type,
      email, phone, linkedin_url, is_decision_maker ? 1 : 0,
      is_primary_contact ? 1 : 0, notes, last_contacted_date, req.params.id
    );

    const contact = db.prepare(`
      SELECT c.*, a.company_name as account_name
      FROM contacts c
      LEFT JOIN accounts a ON c.account_id = a.id
      WHERE c.id = ?
    `).get(req.params.id);

    res.json(contact);
  } catch (error) {
    console.error('Update contact error:', error);
    res.status(500).json({ error: 'Failed to update contact' });
  }
});

// Delete contact
router.delete('/:id', (req, res) => {
  try {
    const result = db.prepare('DELETE FROM contacts WHERE id = ?').run(req.params.id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    res.json({ message: 'Contact deleted' });
  } catch (error) {
    console.error('Delete contact error:', error);
    res.status(500).json({ error: 'Failed to delete contact' });
  }
});

module.exports = router;
