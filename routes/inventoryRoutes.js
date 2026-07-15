const express = require('express');
const router = express.Router();
const db = require('../db');

// GET all inventory
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT i.*, p.product_name, p.price, p.stock_quantity AS product_stock
      FROM inventory i
      LEFT JOIN products p ON i.product_id = p.product_id
      ORDER BY i.last_updated DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET single inventory record
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT i.*, p.product_name
      FROM inventory i
      LEFT JOIN products p ON i.product_id = p.product_id
      WHERE i.inventory_id = ?`, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Inventory record not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create inventory record
router.post('/', async (req, res) => {
  const { product_id, warehouse_location, quantity, last_updated } = req.body;
  try {
    const [result] = await db.query(
      'INSERT INTO inventory (product_id, warehouse_location, quantity, last_updated) VALUES (?, ?, ?, ?)',
      [product_id, warehouse_location, quantity, last_updated || new Date()]
    );
    res.status(201).json({ message: 'Inventory record created', inventory_id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update inventory
router.put('/:id', async (req, res) => {
  const { product_id, warehouse_location, quantity } = req.body;
  try {
    const [result] = await db.query(
      'UPDATE inventory SET product_id=?, warehouse_location=?, quantity=?, last_updated=NOW() WHERE inventory_id=?',
      [product_id, warehouse_location, quantity, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Inventory record not found' });
    res.json({ message: 'Inventory updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE inventory record
router.delete('/:id', async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM inventory WHERE inventory_id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Inventory record not found' });
    res.json({ message: 'Inventory record deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
