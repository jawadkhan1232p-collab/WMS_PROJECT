const express = require('express');
const router = express.Router();
const db = require('../db');

// GET all shipments
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT s.*, o.total_amount, o.status AS order_status, c.customer_name
      FROM shipments s
      LEFT JOIN orders o ON s.order_id = o.order_id
      LEFT JOIN customers c ON o.customer_id = c.customer_id
      ORDER BY s.shipment_date DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET single shipment
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT s.*, o.total_amount, o.status AS order_status, c.customer_name
      FROM shipments s
      LEFT JOIN orders o ON s.order_id = o.order_id
      LEFT JOIN customers c ON o.customer_id = c.customer_id
      WHERE s.shipment_id = ?`, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Shipment not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create shipment
router.post('/', async (req, res) => {
  const { order_id, shipment_date, delivery_date, shipment_status } = req.body;
  try {
    const [result] = await db.query(
      'INSERT INTO shipments (order_id, shipment_date, delivery_date, shipment_status) VALUES (?, ?, ?, ?)',
      [order_id, shipment_date, delivery_date, shipment_status]
    );
    res.status(201).json({ message: 'Shipment created', shipment_id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update shipment
router.put('/:id', async (req, res) => {
  const { order_id, shipment_date, delivery_date, shipment_status } = req.body;
  try {
    const [result] = await db.query(
      'UPDATE shipments SET order_id=?, shipment_date=?, delivery_date=?, shipment_status=? WHERE shipment_id=?',
      [order_id, shipment_date, delivery_date, shipment_status, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Shipment not found' });
    res.json({ message: 'Shipment updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE shipment
router.delete('/:id', async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM shipments WHERE shipment_id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Shipment not found' });
    res.json({ message: 'Shipment deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
