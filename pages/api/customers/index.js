import { Database } from '../../../lib/database';

export default function handler(req, res) {
  const { method } = req;

  switch (method) {
    case 'GET':
      return getCustomers(req, res);
    case 'POST':
      return createCustomer(req, res);
    default:
      res.setHeader('Allow', ['GET', 'POST']);
      return res.status(405).json({ error: `Method ${method} not allowed` });
  }
}

function getCustomers(req, res) {
  try {
    const { search, sortBy = 'name', order = 'asc' } = req.query;
    let customers = Database.read('customers');
    const orders = Database.read('orders');

    // Enrich customers with order statistics
    const enrichedCustomers = customers.map(customer => {
      const customerOrders = orders.filter(order => order.customerId === customer.id);
      const totalSpent = customerOrders.reduce((sum, order) => sum + order.total, 0);
      const lastOrderDate = customerOrders.length > 0 
        ? Math.max(...customerOrders.map(order => new Date(order.createdAt).getTime()))
        : null;

      return {
        ...customer,
        stats: {
          totalOrders: customerOrders.length,
          totalSpent: parseFloat(totalSpent.toFixed(2)),
          averageOrderValue: customerOrders.length > 0 
            ? parseFloat((totalSpent / customerOrders.length).toFixed(2)) 
            : 0,
          lastOrderDate: lastOrderDate ? new Date(lastOrderDate).toISOString() : null,
          customerSegment: getCustomerSegment(customerOrders.length, totalSpent)
        }
      };
    });

    // Search functionality
    if (search) {
      const searchTerm = search.toLowerCase();
      customers = enrichedCustomers.filter(customer =>
        customer.name.toLowerCase().includes(searchTerm) ||
        customer.email.toLowerCase().includes(searchTerm) ||
        customer.phone.includes(searchTerm)
      );
    } else {
      customers = enrichedCustomers;
    }

    // Sort customers
    customers.sort((a, b) => {
      let aValue = a[sortBy];
      let bValue = b[sortBy];

      // Handle nested stats properties
      if (sortBy.startsWith('stats.')) {
        const statKey = sortBy.replace('stats.', '');
        aValue = a.stats[statKey];
        bValue = b.stats[statKey];
      }

      if (typeof aValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }

      if (order === 'desc') {
        return bValue > aValue ? 1 : -1;
      }
      return aValue > bValue ? 1 : -1;
    });

    res.status(200).json({
      success: true,
      data: customers,
      count: customers.length,
      summary: {
        totalCustomers: customers.length,
        activeCustomers: customers.filter(c => c.stats.totalOrders > 0).length,
        vipCustomers: customers.filter(c => c.stats.customerSegment === 'VIP').length,
        totalRevenue: customers.reduce((sum, c) => sum + c.stats.totalSpent, 0)
      }
    });
  } catch (error) {
    console.error('Error fetching customers:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch customers'
    });
  }
}

function createCustomer(req, res) {
  try {
    const {
      name,
      email,
      phone,
      address = {},
      preferences = {},
      notes = ''
    } = req.body;

    // Validation
    if (!name || !email) {
      return res.status(400).json({
        success: false,
        error: 'Name and email are required'
      });
    }

    // Check for duplicate email
    const existingCustomers = Database.read('customers');
    const duplicateEmail = existingCustomers.find(customer => customer.email === email);
    if (duplicateEmail) {
      return res.status(400).json({
        success: false,
        error: 'Customer with this email already exists'
      });
    }

    const newCustomer = Database.create('customers', {
      name,
      email,
      phone: phone || '',
      address: {
        street: address.street || '',
        city: address.city || '',
        state: address.state || '',
        zipCode: address.zipCode || '',
        country: address.country || ''
      },
      preferences: {
        favoriteCategories: preferences.favoriteCategories || [],
        allergyInfo: preferences.allergyInfo || [],
        communicationPrefs: preferences.communicationPrefs || 'email'
      },
      notes,
      loyaltyPoints: 0,
      status: 'active'
    });

    res.status(201).json({
      success: true,
      data: newCustomer
    });
  } catch (error) {
    console.error('Error creating customer:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create customer'
    });
  }
}

function getCustomerSegment(orderCount, totalSpent) {
  if (orderCount === 0) return 'New';
  if (orderCount >= 10 || totalSpent >= 500) return 'VIP';
  if (orderCount >= 3 || totalSpent >= 100) return 'Regular';
  return 'Occasional';
}