const express = require('express');
const router = express.Router();
const db = require('../db');

// GET all suppliers
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM suppliers');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET single supplier
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM suppliers WHERE supplier_id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Supplier not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create supplier
router.post('/', async (req, res) => {
  const { supplier_name, phone, email, address } = req.body;
  try {
    const [result] = await db.query(
      'INSERT INTO suppliers (supplier_name, phone, email, address) VALUES (?, ?, ?, ?)',
      [supplier_name, phone, email, address]
    );
    res.status(201).json({ message: 'Supplier created', supplier_id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update supplier
router.put('/:id', async (req, res) => {
  const { supplier_name, phone, email, address } = req.body;
  try {
    const [result] = await db.query(
      'UPDATE suppliers SET supplier_name=?, phone=?, email=?, address=? WHERE supplier_id=?',
      [supplier_name, phone, email, address, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Supplier not found' });
    res.json({ message: 'Supplier updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE supplier
router.delete('/:id', async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM suppliers WHERE supplier_id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Supplier not found' });
    res.json({ message: 'Supplier deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
