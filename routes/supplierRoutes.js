const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET /api/suppliers — Retrieve all suppliers
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM suppliers ORDER BY created_at DESC'
    );
    res.json(rows);
  } catch (err) {
    console.error('Error fetching suppliers:', err.message);
    res.status(500).json({ error: 'Failed to fetch suppliers' });
  }
});

// POST /api/suppliers — Create a new supplier
router.post('/', async (req, res) => {
  const { supplier_name, contact_name, contact_email, phone, address } = req.body;

  if (!supplier_name) {
    return res.status(400).json({ error: 'supplier_name is required' });
  }

  try {
    const [result] = await db.query(
      `INSERT INTO suppliers (supplier_name, contact_name, contact_email, phone, address)
       VALUES (?, ?, ?, ?, ?)`,
      [supplier_name, contact_name || null, contact_email || null, phone || null, address || null]
    );
    const [newSupplier] = await db.query(
      'SELECT * FROM suppliers WHERE supplier_id = ?',
      [result.insertId]
    );
    res.status(201).json(newSupplier[0]);
  } catch (err) {
    console.error('Error creating supplier:', err.message);
    res.status(500).json({ error: 'Failed to create supplier' });
  }
});

module.exports = router;
