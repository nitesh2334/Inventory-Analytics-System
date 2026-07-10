const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET /api/analytics — Main analytics endpoint with per-product thresholds
router.get('/', async (req, res) => {
  try {
    // Use COALESCE so existing products without a threshold default to 10
    const [totals] = await db.query(`
      SELECT
        COUNT(*) AS total_products,
        COALESCE(SUM(p.price * p.quantity_in_stock), 0) AS total_inventory_value,
        COALESCE(SUM(CASE WHEN p.quantity_in_stock < COALESCE(p.low_stock_threshold, 10) THEN 1 ELSE 0 END), 0) AS low_stock_count
      FROM products p
    `);

    // Total net profit — recalculate from base fields using product's purchase_price
    const [[profitRow]] = await db.query(`
      SELECT
        COALESCE(SUM((s.unit_price - COALESCE(p.purchase_price, 0)) * s.quantity_sold), 0) AS total_profit,
        COALESCE(SUM(s.total_amount), 0) AS total_revenue
      FROM sales s
      LEFT JOIN products p ON s.product_id = p.product_id
    `);

    const [supplierDistribution] = await db.query(`
      SELECT
        s.supplier_id,
        s.supplier_name,
        COUNT(p.product_id) AS total_products,
        COALESCE(SUM(p.price * p.quantity_in_stock), 0) AS total_value
      FROM suppliers s
      LEFT JOIN products p ON s.supplier_id = p.supplier_id
      GROUP BY s.supplier_id, s.supplier_name
      ORDER BY total_value DESC
    `);

    const [stockLevels] = await db.query(`
      SELECT
        p.product_id,
        p.product_name,
        p.quantity_in_stock,
        p.price,
        COALESCE(p.low_stock_threshold, 10) AS low_stock_threshold
      FROM products p
      ORDER BY p.quantity_in_stock DESC
    `);

    res.json({
      total_products: totals[0].total_products,
      total_inventory_value: Number(totals[0].total_inventory_value),
      total_profit: Number(profitRow.total_profit),
      total_revenue: Number(profitRow.total_revenue),
      low_stock_count: totals[0].low_stock_count,
      supplier_distribution: supplierDistribution,
      stock_levels: stockLevels,
    });
  } catch (err) {
    console.error('CRITICAL ANALYTICS SQL ERROR:', err);
    res.json({
      total_products: 0,
      total_inventory_value: 0,
      total_profit: 0,
      total_revenue: 0,
      low_stock_count: 0,
      supplier_distribution: [],
      stock_levels: [],
    });
  }
});

// GET /api/analytics/sales-trend — Daily sales revenue & profit with configurable range
router.get('/sales-trend', async (req, res) => {
  const days = parseInt(req.query.days) || 30;
  try {
    const [rows] = await db.query(`
      SELECT
        DATE(s.sale_date) AS date,
        COUNT(*) AS transaction_count,
        COALESCE(SUM(s.total_amount), 0) AS revenue,
        COALESCE(SUM((s.unit_price - COALESCE(p.purchase_price, 0)) * s.quantity_sold), 0) AS profit
      FROM sales s
      LEFT JOIN products p ON s.product_id = p.product_id
      WHERE s.sale_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
      GROUP BY DATE(s.sale_date)
      ORDER BY DATE(s.sale_date) ASC
    `, [days]);

    // Normalize date formats for consistent JSON serialization
    const normalized = rows.map(r => ({
      date: typeof r.date === 'object' && r.date !== null
        ? r.date.toISOString().slice(0, 10)
        : String(r.date).slice(0, 10),
      transaction_count: r.transaction_count,
      revenue: Number(r.revenue),
      profit: Number(r.profit),
    }));

    res.json(normalized);
  } catch (err) {
    console.error('CRITICAL ANALYTICS SQL ERROR:', err);
    res.json([]);
  }
});

module.exports = router;
