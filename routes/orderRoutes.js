const express = require('express');
const router = express.Router();
const db = require('../db');

// GET all orders
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT o.*, c.customer_name, e.employee_name
      FROM orders o
      LEFT JOIN customers c ON o.customer_id = c.customer_id
      LEFT JOIN employees e ON o.employee_id = e.employee_id
      ORDER BY o.order_date DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET single order with its details
router.get('/:id', async (req, res) => {
  try {
    const [order] = await db.query(`
      SELECT o.*, c.customer_name, e.employee_name
      FROM orders o
      LEFT JOIN customers c ON o.customer_id = c.customer_id
      LEFT JOIN employees e ON o.employee_id = e.employee_id
      WHERE o.order_id = ?`, [req.params.id]);

    if (order.length === 0) return res.status(404).json({ message: 'Order not found' });

    const [details] = await db.query(`
      SELECT od.*, p.product_name
      FROM order_details od
      LEFT JOIN products p ON od.product_id = p.product_id
      WHERE od.order_id = ?`, [req.params.id]);

    res.json({ ...order[0], details });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create order (with order_details)
router.post('/', async (req, res) => {
  const { customer_id, employee_id, order_date, total_amount, status, details } = req.body;
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [orderResult] = await conn.query(
      'INSERT INTO orders (customer_id, employee_id, order_date, total_amount, status) VALUES (?, ?, ?, ?, ?)',
      [customer_id, employee_id, order_date, total_amount, status]
    );
    const order_id = orderResult.insertId;

    // Insert each detail line
    if (details && details.length > 0) {
      const detailValues = details.map(d => [order_id, d.product_id, d.quantity, d.unit_price]);
      await conn.query(
        'INSERT INTO order_details (order_id, product_id, quantity, unit_price) VALUES ?',
        [detailValues]
      );
    }

    await conn.commit();
    res.status(201).json({ message: 'Order created', order_id });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// PUT update order status
router.put('/:id', async (req, res) => {
  const { customer_id, employee_id, order_date, total_amount, status } = req.body;
  try {
    const [result] = await db.query(
      'UPDATE orders SET customer_id=?, employee_id=?, order_date=?, total_amount=?, status=? WHERE order_id=?',
      [customer_id, employee_id, order_date, total_amount, status, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Order not found' });
    res.json({ message: 'Order updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE order (cascades to order_details if FK set)
router.delete('/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM order_details WHERE order_id = ?', [req.params.id]);
    const [result] = await db.query('DELETE FROM orders WHERE order_id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Order not found' });
    res.json({ message: 'Order deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- ORDER DETAILS sub-routes ---

// GET all details for an order
router.get('/:id/details', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT od.*, p.product_name FROM order_details od
       LEFT JOIN products p ON od.product_id = p.product_id
       WHERE od.order_id = ?`, [req.params.id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST add a detail line to an order
router.post('/:id/details', async (req, res) => {
  const { product_id, quantity, unit_price } = req.body;
  try {
    const [result] = await db.query(
      'INSERT INTO order_details (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
      [req.params.id, product_id, quantity, unit_price]
    );
    res.status(201).json({ message: 'Detail added', detail_id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE a detail line
router.delete('/:id/details/:detail_id', async (req, res) => {
  try {
    const [result] = await db.query(
      'DELETE FROM order_details WHERE detail_id = ? AND order_id = ?',
      [req.params.detail_id, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Detail not found' });
    res.json({ message: 'Detail deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
