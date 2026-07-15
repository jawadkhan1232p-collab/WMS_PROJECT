const express = require('express');
const path    = require('path');
const app     = express();
const PORT    = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

const authenticate = require('./middleware/auth');

// Public — no login needed
const authRoutes = require('./routes/authRoutes');
app.use('/api/auth', authRoutes);

// Protected — login required
const productRoutes   = require('./routes/productRoutes');
const categoryRoutes  = require('./routes/categoryRoutes');
const supplierRoutes  = require('./routes/supplierRoutes');
const customerRoutes  = require('./routes/customerRoutes');
const employeeRoutes  = require('./routes/employeeRoutes');
const orderRoutes     = require('./routes/orderRoutes');
const shipmentRoutes  = require('./routes/shipmentRoutes');
const inventoryRoutes = require('./routes/inventoryRoutes');

app.use('/api/products',   authenticate, productRoutes);
app.use('/api/categories', authenticate, categoryRoutes);
app.use('/api/suppliers',  authenticate, supplierRoutes);
app.use('/api/customers',  authenticate, customerRoutes);
app.use('/api/employees',  authenticate, employeeRoutes);
app.use('/api/orders',     authenticate, orderRoutes);
app.use('/api/shipments',  authenticate, shipmentRoutes);
app.use('/api/inventory',  authenticate, inventoryRoutes);

app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`✅ Warehouse Management Server running at http://localhost:${PORT}`);
});