import { Database } from '../../../lib/database';

export default function handler(req, res) {
  const { method } = req;

  switch (method) {
    case 'GET':
      return getOrders(req, res);
    case 'POST':
      return createOrder(req, res);
    default:
      res.setHeader('Allow', ['GET', 'POST']);
      return res.status(405).json({ error: `Method ${method} not allowed` });
  }
}

function getOrders(req, res) {
  try {
    const { 
      status, 
      customerId, 
      startDate, 
      endDate, 
      page = 1, 
      limit = 10,
      sortBy = 'createdAt',
      order = 'desc'
    } = req.query;

    let orders = Database.read('orders');
    const products = Database.read('products');
    const customers = Database.read('customers');

    // Filter by status
    if (status && status !== 'all') {
      orders = orders.filter(order => order.status === status);
    }

    // Filter by customer
    if (customerId) {
      orders = orders.filter(order => order.customerId === customerId);
    }

    // Filter by date range
    if (startDate) {
      orders = orders.filter(order => new Date(order.createdAt) >= new Date(startDate));
    }
    if (endDate) {
      orders = orders.filter(order => new Date(order.createdAt) <= new Date(endDate));
    }

    // Enrich orders with product and customer details
    const enrichedOrders = orders.map(order => {
      const customer = customers.find(c => c.id === order.customerId);
      const enrichedItems = order.items.map(item => {
        const product = products.find(p => p.id === item.productId);
        return {
          ...item,
          product: product || null
        };
      });

      return {
        ...order,
        customer: customer || null,
        items: enrichedItems
      };
    });

    // Sort orders
    enrichedOrders.sort((a, b) => {
      let aValue = a[sortBy];
      let bValue = b[sortBy];

      if (sortBy === 'createdAt' || sortBy === 'updatedAt') {
        aValue = new Date(aValue);
        bValue = new Date(bValue);
      }

      if (order === 'desc') {
        return bValue > aValue ? 1 : -1;
      }
      return aValue > bValue ? 1 : -1;
    });

    // Pagination
    const startIndex = (parseInt(page) - 1) * parseInt(limit);
    const endIndex = startIndex + parseInt(limit);
    const paginatedOrders = enrichedOrders.slice(startIndex, endIndex);

    res.status(200).json({
      success: true,
      data: paginatedOrders,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: enrichedOrders.length,
        pages: Math.ceil(enrichedOrders.length / parseInt(limit))
      },
      summary: {
        totalOrders: enrichedOrders.length,
        totalRevenue: enrichedOrders.reduce((sum, order) => sum + order.total, 0),
        averageOrderValue: enrichedOrders.length > 0 
          ? enrichedOrders.reduce((sum, order) => sum + order.total, 0) / enrichedOrders.length 
          : 0
      }
    });
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch orders'
    });
  }
}

function createOrder(req, res) {
  try {
    const {
      customerId,
      items,
      paymentMethod = 'cash',
      notes = ''
    } = req.body;

    // Validation
    if (!customerId || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Customer ID and items are required'
      });
    }

    const products = Database.read('products');
    const inventory = Database.read('inventory');

    // Validate items and calculate totals
    let subtotal = 0;
    const validatedItems = [];

    for (const item of items) {
      const product = products.find(p => p.id === item.productId);
      if (!product) {
        return res.status(400).json({
          success: false,
          error: `Product with ID ${item.productId} not found`
        });
      }

      const inventoryItem = inventory.find(inv => inv.productId === item.productId);
      if (!inventoryItem || inventoryItem.quantity < item.quantity) {
        return res.status(400).json({
          success: false,
          error: `Insufficient stock for ${product.name}`
        });
      }

      const itemTotal = product.price * item.quantity;
      subtotal += itemTotal;

      validatedItems.push({
        productId: item.productId,
        quantity: item.quantity,
        price: product.price,
        total: itemTotal,
        category: product.category
      });
    }

    const tax = subtotal * 0.08; // 8% tax
    const total = subtotal + tax;

    // Create order
    const newOrder = Database.create('orders', {
      customerId,
      items: validatedItems,
      subtotal: parseFloat(subtotal.toFixed(2)),
      tax: parseFloat(tax.toFixed(2)),
      total: parseFloat(total.toFixed(2)),
      status: 'completed',
      paymentMethod,
      notes
    });

    // Update inventory
    validatedItems.forEach(item => {
      const inventoryIndex = inventory.findIndex(inv => inv.productId === item.productId);
      if (inventoryIndex !== -1) {
        inventory[inventoryIndex].quantity -= item.quantity;
      }
    });
    Database.write('inventory', inventory);

    // Update analytics
    updateSalesAnalytics(newOrder);

    res.status(201).json({
      success: true,
      data: newOrder
    });
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create order'
    });
  }
}

function updateSalesAnalytics(order) {
  try {
    const analytics = Database.read('analytics');
    const today = new Date().toISOString().split('T')[0];

    // Update daily sales
    const dailySalesIndex = analytics.dailySales.findIndex(ds => ds.date === today);
    if (dailySalesIndex !== -1) {
      analytics.dailySales[dailySalesIndex].revenue += order.total;
      analytics.dailySales[dailySalesIndex].orders += 1;
    } else {
      analytics.dailySales.push({
        date: today,
        revenue: order.total,
        orders: 1
      });
    }

    // Update top products
    order.items.forEach(item => {
      const productIndex = analytics.topProducts.findIndex(tp => tp.productId === item.productId);
      if (productIndex !== -1) {
        analytics.topProducts[productIndex].quantity += item.quantity;
        analytics.topProducts[productIndex].revenue += item.total;
      } else {
        analytics.topProducts.push({
          productId: item.productId,
          quantity: item.quantity,
          revenue: item.total
        });
      }
    });

    // Sort top products by quantity
    analytics.topProducts.sort((a, b) => b.quantity - a.quantity);
    analytics.topProducts = analytics.topProducts.slice(0, 10); // Keep top 10

    Database.write('analytics', analytics);
  } catch (error) {
    console.error('Error updating analytics:', error);
  }
}