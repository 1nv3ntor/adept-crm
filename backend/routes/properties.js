const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

// Get all properties (with optional account filter)
router.get('/', (req, res) => {
  try {
    const { account_id, search, property_type } = req.query;

    let query = `
      SELECT p.*, a.company_name as account_name 
      FROM properties p 
      LEFT JOIN accounts a ON p.account_id = a.id 
      WHERE 1=1
    `;
    const params = [];

    if (account_id) {
      query += ' AND p.account_id = ?';
      params.push(account_id);
    }
    if (search) {
      query += ' AND (p.property_name LIKE ? OR p.address LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    if (property_type) {
      query += ' AND p.property_type = ?';
      params.push(property_type);
    }

    query += ' ORDER BY p.property_name';

    const properties = db.prepare(query).all(...params);
    res.json(properties);
  } catch (error) {
    console.error('Get properties error:', error);
    res.status(500).json({ error: 'Failed to get properties' });
  }
});

// Get single property
router.get('/:id', (req, res) => {
  try {
    const property = db.prepare(`
      SELECT p.*, a.company_name as account_name 
      FROM properties p 
      LEFT JOIN accounts a ON p.account_id = a.id 
      WHERE p.id = ?
    `).get(req.params.id);

    if (!property) {
      return res.status(404).json({ error: 'Property not found' });
    }

    // Get contacts at this property
    const contacts = db.prepare('SELECT * FROM contacts WHERE property_id = ?').all(req.params.id);

    res.json({ ...property, contacts });
  } catch (error) {
    console.error('Get property error:', error);
    res.status(500).json({ error: 'Failed to get property' });
  }
});

// Create property
router.post('/', (req, res) => {
  try {
    const {
      account_id, property_name, address, num_slot_machines,
      num_table_games, property_type, local_cms, local_dispatch,
      go_live_date, notes
    } = req.body;

    if (!account_id || !property_name) {
      return res.status(400).json({ error: 'Account ID and property name are required' });
    }

    // Verify account exists
    const account = db.prepare('SELECT id FROM accounts WHERE id = ?').get(account_id);
    if (!account) {
      return res.status(400).json({ error: 'Account not found' });
    }

    const id = uuidv4();

    db.prepare(`
      INSERT INTO properties (
        id, account_id, property_name, address, num_slot_machines,
        num_table_games, property_type, local_cms, local_dispatch,
        go_live_date, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, account_id, property_name, address || null, num_slot_machines || 0,
      num_table_games || 0, property_type || null, local_cms || null,
      local_dispatch || null, go_live_date || null, notes || null
    );

    // Update account property count
    db.prepare(`
      UPDATE accounts SET 
        num_properties = (SELECT COUNT(*) FROM properties WHERE account_id = ?),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(account_id, account_id);

    const property = db.prepare('SELECT * FROM properties WHERE id = ?').get(id);
    res.status(201).json(property);
  } catch (error) {
    console.error('Create property error:', error);
    res.status(500).json({ error: 'Failed to create property' });
  }
});

// Update property
router.put('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM properties WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Property not found' });
    }

    const {
      property_name, address, num_slot_machines, num_table_games,
      property_type, local_cms, local_dispatch, go_live_date, notes
    } = req.body;

    db.prepare(`
      UPDATE properties SET
        property_name = COALESCE(?, property_name),
        address = ?,
        num_slot_machines = COALESCE(?, num_slot_machines),
        num_table_games = COALESCE(?, num_table_games),
        property_type = ?,
        local_cms = ?,
        local_dispatch = ?,
        go_live_date = ?,
        notes = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      property_name, address, num_slot_machines, num_table_games,
      property_type, local_cms, local_dispatch, go_live_date, notes, req.params.id
    );

    const property = db.prepare('SELECT * FROM properties WHERE id = ?').get(req.params.id);
    res.json(property);
  } catch (error) {
    console.error('Update property error:', error);
    res.status(500).json({ error: 'Failed to update property' });
  }
});

// Delete property
router.delete('/:id', (req, res) => {
  try {
    const property = db.prepare('SELECT account_id FROM properties WHERE id = ?').get(req.params.id);
    
    if (!property) {
      return res.status(404).json({ error: 'Property not found' });
    }

    db.prepare('DELETE FROM properties WHERE id = ?').run(req.params.id);

    // Update account property count
    if (property.account_id) {
      db.prepare(`
        UPDATE accounts SET 
          num_properties = (SELECT COUNT(*) FROM properties WHERE account_id = ?),
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(property.account_id, property.account_id);
    }

    res.json({ message: 'Property deleted' });
  } catch (error) {
    console.error('Delete property error:', error);
    res.status(500).json({ error: 'Failed to delete property' });
  }
});

module.exports = router;
