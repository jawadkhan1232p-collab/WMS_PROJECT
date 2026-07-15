const express = require('express');
const router = express.Router();
const db = require('../db');

// GET all products
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT p.*, c.category_name, s.supplier_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.category_id
      LEFT JOIN suppliers  s ON p.supplier_id  = s.supplier_id
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET single product
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT p.*, c.category_name, s.supplier_name
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.category_id
       LEFT JOIN suppliers  s ON p.supplier_id  = s.supplier_id
       WHERE p.product_id = ?`,
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Product not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create product
router.post('/', async (req, res) => {
  const { product_name, category_id, supplier_id, price, stock_quantity, expiry_date } = req.body;
  try {
    const [result] = await db.query(
      `INSERT INTO products (product_name, category_id, supplier_id, price, stock_quantity, expiry_date)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [product_name, category_id, supplier_id, price, stock_quantity, expiry_date]
    );
    res.status(201).json({ message: 'Product created', product_id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update product
router.put('/:id', async (req, res) => {
  const { product_name, category_id, supplier_id, price, stock_quantity, expiry_date } = req.body;
  try {
    const [result] = await db.query(
      `UPDATE products SET product_name=?, category_id=?, supplier_id=?, price=?, stock_quantity=?, expiry_date=?
       WHERE product_id=?`,
      [product_name, category_id, supplier_id, price, stock_quantity, expiry_date, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Product not found' });
    res.json({ message: 'Product updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE product
router.delete('/:id', async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM products WHERE product_id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Product not found' });
    res.json({ message: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
