const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET /api/products — Retrieve all products with supplier name and threshold
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT p.*, s.supplier_name, COALESCE(p.low_stock_threshold, 10) AS low_stock_threshold
      FROM products p
      LEFT JOIN suppliers s ON p.supplier_id = s.supplier_id
      ORDER BY p.created_at DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error('Error fetching products:', err.message);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// POST /api/products — Create a new product
router.post('/', async (req, res) => {
  const { product_name, sku, description, price, purchase_price, quantity_in_stock, supplier_id, low_stock_threshold } = req.body;

  if (!product_name || price == null) {
    return res.status(400).json({ error: 'product_name and price are required' });
  }

  try {
    const [result] = await db.query(
      `INSERT INTO products (product_name, sku, description, price, purchase_price, quantity_in_stock, supplier_id, low_stock_threshold)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [product_name, sku || null, description || null, price, purchase_price ?? 0, quantity_in_stock ?? 0, supplier_id || null, low_stock_threshold ?? 10]
    );
    const [newProduct] = await db.query(
      'SELECT p.*, s.supplier_name FROM products p LEFT JOIN suppliers s ON p.supplier_id = s.supplier_id WHERE p.product_id = ?',
      [result.insertId]
    );
    res.status(201).json(newProduct[0]);
  } catch (err) {
    console.error('Error creating product:', err.message);
    res.status(500).json({ error: 'Failed to create product' });
  }
});

// PUT /api/products/:id/add-stock — Increment quantity_in_stock and log history
router.put('/:id/add-stock', async (req, res) => {
  const { id } = req.params;
  const { quantity, reason, purchase_price } = req.body;

  if (quantity == null || quantity < 1) {
    return res.status(400).json({ error: 'quantity (min 1) is required' });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    // Fetch current stock
    const [products] = await connection.query(
      'SELECT product_id, quantity_in_stock, purchase_price FROM products WHERE product_id = ? FOR UPDATE',
      [id]
    );

    if (products.length === 0) {
      await connection.rollback();
      connection.release();
      return res.status(404).json({ error: 'Product not found' });
    }

    const previousStock = products[0].quantity_in_stock;
    const newStock = previousStock + quantity;

    // Update stock (and purchase_price if provided)
    if (purchase_price != null && purchase_price >= 0) {
      await connection.query(
        'UPDATE products SET quantity_in_stock = ?, purchase_price = ? WHERE product_id = ?',
        [newStock, purchase_price, id]
      );
    } else {
      await connection.query(
        'UPDATE products SET quantity_in_stock = ? WHERE product_id = ?',
        [newStock, id]
      );
    }

    // Log to stock_history
    await connection.query(
      `INSERT INTO stock_history (product_id, quantity_change, previous_stock, new_stock, change_type, reason)
       VALUES (?, ?, ?, ?, 'add', ?)`,
      [id, quantity, previousStock, newStock, reason || 'Manual stock addition']
    );

    await connection.commit();
    connection.release();

    const [updatedProduct] = await db.query(
      'SELECT p.*, s.supplier_name FROM products p LEFT JOIN suppliers s ON p.supplier_id = s.supplier_id WHERE p.product_id = ?',
      [id]
    );

    res.json({ ...updatedProduct[0], stock_change: quantity, change_type: 'add' });
  } catch (err) {
    await connection.rollback();
    connection.release();
    console.error('Error adding stock:', err.message);
    res.status(500).json({ error: 'Failed to add stock' });
  }
});

// PUT /api/products/:id/remove-stock — Decrement quantity_in_stock and log history
router.put('/:id/remove-stock', async (req, res) => {
  const { id } = req.params;
  const { quantity, reason } = req.body;

  if (quantity == null || quantity < 1) {
    return res.status(400).json({ error: 'quantity (min 1) is required' });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    // Fetch current stock with lock
    const [products] = await connection.query(
      'SELECT product_id, quantity_in_stock FROM products WHERE product_id = ? FOR UPDATE',
      [id]
    );

    if (products.length === 0) {
      await connection.rollback();
      connection.release();
      return res.status(404).json({ error: 'Product not found' });
    }

    const previousStock = products[0].quantity_in_stock;
    const newStock = previousStock - quantity;

    if (newStock < 0) {
      await connection.rollback();
      connection.release();
      return res.status(400).json({
        error: `Insufficient stock. Available: ${previousStock}, tried to remove: ${quantity}`,
      });
    }

    // Update stock
    await connection.query(
      'UPDATE products SET quantity_in_stock = ? WHERE product_id = ?',
      [newStock, id]
    );

    // Log to stock_history (store quantity as positive in the log)
    await connection.query(
      `INSERT INTO stock_history (product_id, quantity_change, previous_stock, new_stock, change_type, reason)
       VALUES (?, ?, ?, ?, 'remove', ?)`,
      [id, quantity, previousStock, newStock, reason || 'Manual stock removal']
    );

    await connection.commit();
    connection.release();

    const [updatedProduct] = await db.query(
      'SELECT p.*, s.supplier_name FROM products p LEFT JOIN suppliers s ON p.supplier_id = s.supplier_id WHERE p.product_id = ?',
      [id]
    );

    res.json({ ...updatedProduct[0], stock_change: -quantity, change_type: 'remove' });
  } catch (err) {
    await connection.rollback();
    connection.release();
    console.error('Error removing stock:', err.message);
    res.status(500).json({ error: 'Failed to remove stock' });
  }
});

// GET /api/products/stock-history — Retrieve recent stock history
router.get('/stock-history', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT sh.*, p.product_name, p.sku
      FROM stock_history sh
      JOIN products p ON sh.product_id = p.product_id
      ORDER BY sh.created_at DESC
      LIMIT 100
    `);
    res.json(rows);
  } catch (err) {
    console.error('Error fetching stock history:', err.message);
    res.status(500).json({ error: 'Failed to fetch stock history' });
  }
});

// PATCH /api/products/:id — Update product fields (used for threshold changes)
router.patch('/:id', async (req, res) => {
  const { id } = req.params;
  const { low_stock_threshold } = req.body;

  if (low_stock_threshold == null || low_stock_threshold < 1) {
    return res.status(400).json({ error: 'low_stock_threshold (min 1) is required' });
  }

  try {
    const [result] = await db.query(
      'UPDATE products SET low_stock_threshold = ? WHERE product_id = ?',
      [low_stock_threshold, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const [updatedProduct] = await db.query(
      'SELECT p.*, s.supplier_name FROM products p LEFT JOIN suppliers s ON p.supplier_id = s.supplier_id WHERE p.product_id = ?',
      [id]
    );

    res.json(updatedProduct[0]);
  } catch (err) {
    console.error('Error updating product:', err.message);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

module.exports = router;
