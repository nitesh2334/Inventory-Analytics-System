require('dotenv').config();
const express = require('express');
const productRoutes = require('./routes/productRoutes');
const supplierRoutes = require('./routes/supplierRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const salesRoutes = require('./routes/salesRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.use('/api/products', productRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/sales', salesRoutes);

app.get('/', (req, res) => {
  res.json({ message: 'Inventory Analytics API is running' });
});

app.listen(PORT, () => {
  console.log('Server running on http://localhost:' + PORT);
});
