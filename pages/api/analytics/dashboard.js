import { Database } from '../../../lib/database';
import { AIRecommendations } from '../../../lib/ai-helpers';

export default function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { period = '7d' } = req.query;
    
    const orders = Database.read('orders');
    const products = Database.read('products');
    const customers = Database.read('customers');
    const inventory = Database.read('inventory');

    // Calculate date range
    const endDate = new Date();
    const startDate = new Date();
    
    switch (period) {
      case '1d':
        startDate.setDate(endDate.getDate() - 1);
        break;
      case '7d':
        startDate.setDate(endDate.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(endDate.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(endDate.getDate() - 90);
        break;
      default:
        startDate.setDate(endDate.getDate() - 7);
    }

    // Filter orders by date range
    const periodOrders = orders.filter(order => {
      const orderDate = new Date(order.createdAt);
      return orderDate >= startDate && orderDate <= endDate;
    });

    // Sales metrics
    const salesMetrics = calculateSalesMetrics(periodOrders);
    
    // Product performance
    const productPerformance = calculateProductPerformance(periodOrders, products);
    
    // Customer analytics
    const customerAnalytics = AIRecommendations.analyzeCustomerBehavior(customers, periodOrders);
    
    // Inventory insights
    const inventoryInsights = calculateInventoryInsights(inventory, products, periodOrders);
    
    // Revenue trends (daily breakdown)
    const revenueTrends = calculateRevenueTrends(periodOrders, startDate, endDate);
    
    // AI recommendations
    const recommendations = AIRecommendations.getProductRecommendations(periodOrders);
    const inventoryPredictions = AIRecommendations.predictInventoryNeeds(periodOrders, inventory);

    const dashboard = {
      period,
      dateRange: {
        start: startDate.toISOString(),
        end: endDate.toISOString()
      },
      salesMetrics,
      productPerformance,
      customerAnalytics,
      inventoryInsights,
      revenueTrends,
      aiInsights: {
        recommendations,
        inventoryPredictions: Object.entries(inventoryPredictions)
          .filter(([, pred]) => pred.riskLevel === 'high')
          .slice(0, 5)
          .map(([productId, pred]) => ({
            productId,
            ...pred,
            productName: products.find(p => p.id === productId)?.name || 'Unknown'
          }))
      }
    };

    res.status(200).json({
      success: true,
      data: dashboard
    });
  } catch (error) {
    console.error('Error generating dashboard:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate dashboard data'
    });
  }
}

function calculateSalesMetrics(orders) {
  const totalRevenue = orders.reduce((sum, order) => sum + order.total, 0);
  const totalOrders = orders.length;
  const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
  const totalItems = orders.reduce((sum, order) => 
    sum + order.items.reduce((itemSum, item) => itemSum + item.quantity, 0), 0
  );

  return {
    totalRevenue: parseFloat(totalRevenue.toFixed(2)),
    totalOrders,
    averageOrderValue: parseFloat(averageOrderValue.toFixed(2)),
    totalItems
  };
}

function calculateProductPerformance(orders, products) {
  const productStats = {};

  orders.forEach(order => {
    order.items.forEach(item => {
      if (!productStats[item.productId]) {
        productStats[item.productId] = {
          quantity: 0,
          revenue: 0
        };
      }
      productStats[item.productId].quantity += item.quantity;
      productStats[item.productId].revenue += item.total;
    });
  });

  const topProducts = Object.entries(productStats)
    .map(([productId, stats]) => {
      const product = products.find(p => p.id === productId);
      return {
        productId,
        productName: product?.name || 'Unknown',
        category: product?.category || 'Unknown',
        ...stats,
        revenue: parseFloat(stats.revenue.toFixed(2))
      };
    })
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 10);

  const categoryStats = {};
  topProducts.forEach(product => {
    if (!categoryStats[product.category]) {
      categoryStats[product.category] = {
        quantity: 0,
        revenue: 0
      };
    }
    categoryStats[product.category].quantity += product.quantity;
    categoryStats[product.category].revenue += product.revenue;
  });

  return {
    topProducts,
    categoryBreakdown: Object.entries(categoryStats).map(([category, stats]) => ({
      category,
      ...stats,
      revenue: parseFloat(stats.revenue.toFixed(2))
    }))
  };
}

function calculateInventoryInsights(inventory, products, orders) {
  const totalValue = inventory.reduce((sum, inv) => {
    const product = products.find(p => p.id === inv.productId);
    return sum + (product ? inv.quantity * product.cost : 0);
  }, 0);

  const lowStockItems = inventory.filter(inv => inv.quantity <= inv.minStock);
  const outOfStockItems = inventory.filter(inv => inv.quantity === 0);

  // Calculate turnover rate
  const turnoverRates = inventory.map(inv => {
    const product = products.find(p => p.id === inv.productId);
    const soldQuantity = orders.reduce((sum, order) => {
      const item = order.items.find(item => item.productId === inv.productId);
      return sum + (item ? item.quantity : 0);
    }, 0);

    return {
      productId: inv.productId,
      productName: product?.name || 'Unknown',
      currentStock: inv.quantity,
      soldQuantity,
      turnoverRate: inv.quantity > 0 ? soldQuantity / inv.quantity : 0
    };
  }).sort((a, b) => b.turnoverRate - a.turnoverRate);

  return {
    totalValue: parseFloat(totalValue.toFixed(2)),
    totalItems: inventory.reduce((sum, inv) => sum + inv.quantity, 0),
    lowStockCount: lowStockItems.length,
    outOfStockCount: outOfStockItems.length,
    topTurnover: turnoverRates.slice(0, 5),
    slowMoving: turnoverRates.filter(item => item.turnoverRate < 0.1).slice(0, 5)
  };
}

function calculateRevenueTrends(orders, startDate, endDate) {
  const trends = [];
  const currentDate = new Date(startDate);

  while (currentDate <= endDate) {
    const dateStr = currentDate.toISOString().split('T')[0];
    const dayOrders = orders.filter(order => 
      order.createdAt.split('T')[0] === dateStr
    );

    trends.push({
      date: dateStr,
      revenue: parseFloat(dayOrders.reduce((sum, order) => sum + order.total, 0).toFixed(2)),
      orders: dayOrders.length
    });

    currentDate.setDate(currentDate.getDate() + 1);
  }

  return trends;
}