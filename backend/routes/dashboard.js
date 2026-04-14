const express = require('express');
const Product = require('../models/Product');
const Sale = require('../models/Sale');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// @route GET /api/dashboard/stats
router.get('/stats', async (req, res) => {
  try {
    const userId = req.user._id;
    const today = new Date();
    const startOfDay = new Date(today.setHours(0, 0, 0, 0));
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const [
      totalProducts,
      lowStockProducts,
      todaySales,
      monthSales,
      totalInventoryValue,
    ] = await Promise.all([
      Product.countDocuments({ user: userId, isActive: true }),
      Product.countDocuments({
        user: userId,
        isActive: true,
        $expr: { $lte: ['$quantity', '$lowStockThreshold'] },
      }),
      Sale.aggregate([
        { $match: { user: userId, saleDate: { $gte: startOfDay }, status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$totalAmount' }, count: { $sum: 1 }, profit: { $sum: '$profit' } } },
      ]),
      Sale.aggregate([
        { $match: { user: userId, saleDate: { $gte: startOfMonth }, status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$totalAmount' }, count: { $sum: 1 }, profit: { $sum: '$profit' } } },
      ]),
      Product.aggregate([
        { $match: { user: userId, isActive: true } },
        { $group: { _id: null, value: { $sum: { $multiply: ['$quantity', '$costPrice'] } } } },
      ]),
    ]);

    res.json({
      success: true,
      data: {
        totalProducts,
        lowStockProducts,
        todayRevenue: todaySales[0]?.total || 0,
        todaySalesCount: todaySales[0]?.count || 0,
        todayProfit: todaySales[0]?.profit || 0,
        monthRevenue: monthSales[0]?.total || 0,
        monthSalesCount: monthSales[0]?.count || 0,
        monthProfit: monthSales[0]?.profit || 0,
        totalInventoryValue: totalInventoryValue[0]?.value || 0,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/dashboard/recent-sales
router.get('/recent-sales', async (req, res) => {
  try {
    const sales = await Sale.find({ user: req.user._id })
      .sort({ saleDate: -1 })
      .limit(5);
    res.json({ success: true, data: sales });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
