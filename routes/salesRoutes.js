const express = require('express');
const router = express.Router();
const db = require('../config/db');

// POST /api/sales — Record a sale and decrement stock in a MySQL transaction
router.post('/', async (req, res) => {
  const { product_id, quantity_sold, sale_date, customer_name, customer_phone, customer_email } = req.body;

  if (!product_id || !quantity_sold || quantity_sold < 1) {
    return res.status(400).json({ error: 'product_id and quantity_sold (min 1) are required' });
  }

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Check current stock
    const [products] = await connection.query(
      'SELECT product_id, product_name, quantity_in_stock, price, purchase_price, sku FROM products WHERE product_id = ? FOR UPDATE',
      [product_id]
    );

    if (products.length === 0) {
      await connection.rollback();
      connection.release();
      return res.status(404).json({ error: 'Product not found' });
    }

    const product = products[0];

    if (product.quantity_in_stock < quantity_sold) {
      await connection.rollback();
      connection.release();
      return res.status(400).json({
        error: `Insufficient stock. Available: ${product.quantity_in_stock}, requested: ${quantity_sold}`,
      });
    }

    // Calculate total amount (profit is computed on-the-fly by analytics)
    const total_amount = product.price * quantity_sold;

    const [saleResult] = await connection.query(
      `INSERT INTO sales (product_id, quantity_sold, unit_price, total_amount, sale_date, customer_name, customer_phone, customer_email)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        product_id,
        quantity_sold,
        product.price,
        total_amount,
        sale_date || new Date(),
        customer_name || null,
        customer_phone || null,
        customer_email || null,
      ]
    );

    // 3. Decrement the product quantity_in_stock
    await connection.query(
      'UPDATE products SET quantity_in_stock = quantity_in_stock - ? WHERE product_id = ?',
      [quantity_sold, product_id]
    );

    // 4. Commit transaction
    await connection.commit();
    connection.release();

    // Fetch the created sale record with product name, SKU, and updated stock
    const [[saleRows], [productRows]] = await Promise.all([
      db.query(
        `SELECT sa.*, p.product_name, p.sku
         FROM sales sa
         JOIN products p ON sa.product_id = p.product_id
         WHERE sa.sale_id = ?`,
        [saleResult.insertId]
      ),
      db.query(
        'SELECT quantity_in_stock FROM products WHERE product_id = ?',
        [product_id]
      ),
    ]);

    const saleData = saleRows[0];
    const updatedStock = productRows[0]?.quantity_in_stock;

    res.status(201).json({
      ...saleData,
      updated_quantity_in_stock: updatedStock,
    });
  } catch (err) {
    await connection.rollback();
    connection.release();
    console.error('Error recording sale:', err.message);
    res.status(500).json({ error: 'Failed to record sale' });
  }
});

module.exports = router;
