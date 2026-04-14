const express = require('express');
const Sale = require('../models/Sale');
const Product = require('../models/Product');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// Generate invoice number
const generateInvoice = () => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substr(2, 4).toUpperCase();
  return `INV-${timestamp}-${random}`;
};

// @route GET /api/sales
router.get('/', async (req, res) => {
  try {
    const { startDate, endDate, page = 1, limit = 20 } = req.query;
    const query = { user: req.user._id };

    if (startDate || endDate) {
      query.saleDate = {};
      if (startDate) query.saleDate.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.saleDate.$lte = end;
      }
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [sales, total] = await Promise.all([
      Sale.find(query).sort({ saleDate: -1 }).skip(skip).limit(parseInt(limit)),
      Sale.countDocuments(query),
    ]);

    res.json({ success: true, data: sales, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route POST /api/sales
router.post('/', async (req, res) => {
  try {
    const { items, customerName, paymentMethod, notes } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ success: false, message: 'No items in sale.' });
    }

    let totalAmount = 0;
    let totalCost = 0;
    const processedItems = [];

    // Validate stock and calculate totals
    for (const item of items) {
      const product = await Product.findOne({ _id: item.productId, user: req.user._id, isActive: true });
      if (!product) {
        return res.status(404).json({ success: false, message: `Product not found: ${item.productId}` });
      }
      if (product.quantity < item.quantity) {
        return res.status(400).json({ success: false, message: `Insufficient stock for: ${product.name}. Available: ${product.quantity}` });
      }

      const subtotal = product.price * item.quantity;
      const costSubtotal = product.costPrice * item.quantity;
      totalAmount += subtotal;
      totalCost += costSubtotal;

      processedItems.push({
        product: product._id,
        productName: product.name,
        quantity: item.quantity,
        unitPrice: product.price,
        costPrice: product.costPrice,
        subtotal,
      });

      // Deduct stock
      product.quantity -= item.quantity;
      await product.save();
    }

    const sale = await Sale.create({
      user: req.user._id,
      invoiceNumber: generateInvoice(),
      customerName: customerName || 'Walk-in Customer',
      items: processedItems,
      totalAmount,
      totalCost,
      profit: totalAmount - totalCost,
      paymentMethod: paymentMethod || 'cash',
      notes,
    });

    res.status(201).json({ success: true, data: sale, message: 'Sale recorded successfully!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route GET /api/sales/report
router.get('/report', async (req, res) => {
  try {
    const { period = 'monthly', year = new Date().getFullYear() } = req.query;

    let groupBy, dateRange;

    if (period === 'daily') {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      dateRange = { $gte: thirtyDaysAgo };
      groupBy = { $dateToString: { format: '%Y-%m-%d', date: '$saleDate' } };
    } else if (period === 'weekly') {
      const twelveWeeksAgo = new Date();
      twelveWeeksAgo.setDate(twelveWeeksAgo.getDate() - 84);
      dateRange = { $gte: twelveWeeksAgo };
      groupBy = { $week: '$saleDate' };
    } else {
      dateRange = {
        $gte: new Date(`${year}-01-01`),
        $lte: new Date(`${year}-12-31`),
      };
      groupBy = { $month: '$saleDate' };
    }

    const report = await Sale.aggregate([
      { $match: { user: req.user._id, saleDate: dateRange, status: 'completed' } },
      {
        $group: {
          _id: groupBy,
          totalRevenue: { $sum: '$totalAmount' },
          totalProfit: { $sum: '$profit' },
          totalCost: { $sum: '$totalCost' },
          salesCount: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Top selling products
    const topProducts = await Sale.aggregate([
      { $match: { user: req.user._id, status: 'completed' } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.productName',
          totalQuantity: { $sum: '$items.quantity' },
          totalRevenue: { $sum: '$items.subtotal' },
        },
      },
      { $sort: { totalRevenue: -1 } },
      { $limit: 5 },
    ]);

    res.json({ success: true, data: { report, topProducts } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
