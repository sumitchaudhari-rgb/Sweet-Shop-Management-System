import { Database } from '../../../lib/database';
import { AIRecommendations } from '../../../lib/ai-helpers';

export default function handler(req, res) {
  const { method } = req;

  switch (method) {
    case 'GET':
      return getInventory(req, res);
    case 'PUT':
      return updateInventory(req, res);
    default:
      res.setHeader('Allow', ['GET', 'PUT']);
      return res.status(405).json({ error: `Method ${method} not allowed` });
  }
}

function getInventory(req, res) {
  try {
    const { alerts, predictions } = req.query;
    const inventory = Database.read('inventory');
    const products = Database.read('products');

    // Enrich inventory with product details
    const enrichedInventory = inventory.map(inv => {
      const product = products.find(p => p.id === inv.productId);
      return {
        ...inv,
        product: product || null,
        status: getStockStatus(inv),
        value: product ? inv.quantity * product.cost : 0
      };
    });

    let response = {
      success: true,
      data: enrichedInventory,
      summary: {
        totalItems: inventory.reduce((sum, inv) => sum + inv.quantity, 0),
        totalValue: enrichedInventory.reduce((sum, inv) => sum + inv.value, 0),
        lowStockItems: enrichedInventory.filter(inv => inv.status === 'low').length,
        outOfStockItems: enrichedInventory.filter(inv => inv.status === 'out').length
      }
    };

    // Add alerts if requested
    if (alerts === 'true') {
      response.alerts = generateInventoryAlerts(enrichedInventory);
    }

    // Add AI predictions if requested
    if (predictions === 'true') {
      const orders = Database.read('orders');
      response.predictions = AIRecommendations.predictInventoryNeeds(orders, inventory);
    }

    res.status(200).json(response);
  } catch (error) {
    console.error('Error fetching inventory:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch inventory'
    });
  }
}

function updateInventory(req, res) {
  try {
    const { productId, quantity, minStock, maxStock, action = 'set' } = req.body;

    if (!productId) {
      return res.status(400).json({
        success: false,
        error: 'Product ID is required'
      });
    }

    const inventory = Database.read('inventory');
    const itemIndex = inventory.findIndex(inv => inv.productId === productId);

    if (itemIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Inventory item not found'
      });
    }

    const currentItem = inventory[itemIndex];

    // Update quantity based on action
    let newQuantity = currentItem.quantity;
    switch (action) {
      case 'add':
        newQuantity += quantity || 0;
        break;
      case 'subtract':
        newQuantity = Math.max(0, newQuantity - (quantity || 0));
        break;
      case 'set':
      default:
        newQuantity = quantity !== undefined ? quantity : newQuantity;
        break;
    }

    // Update inventory item
    inventory[itemIndex] = {
      ...currentItem,
      quantity: newQuantity,
      minStock: minStock !== undefined ? minStock : currentItem.minStock,
      maxStock: maxStock !== undefined ? maxStock : currentItem.maxStock,
      lastUpdated: new Date().toISOString()
    };

    Database.write('inventory', inventory);

    // Log inventory change
    logInventoryChange(productId, action, quantity, newQuantity);

    res.status(200).json({
      success: true,
      data: inventory[itemIndex]
    });
  } catch (error) {
    console.error('Error updating inventory:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update inventory'
    });
  }
}

function getStockStatus(inventoryItem) {
  if (inventoryItem.quantity === 0) return 'out';
  if (inventoryItem.quantity <= inventoryItem.minStock) return 'low';
  if (inventoryItem.quantity >= inventoryItem.maxStock) return 'high';
  return 'normal';
}

function generateInventoryAlerts(inventory) {
  const alerts = [];

  inventory.forEach(item => {
    if (item.status === 'out') {
      alerts.push({
        type: 'critical',
        productId: item.productId,
        productName: item.product?.name || 'Unknown Product',
        message: 'Out of stock',
        action: 'Reorder immediately'
      });
    } else if (item.status === 'low') {
      alerts.push({
        type: 'warning',
        productId: item.productId,
        productName: item.product?.name || 'Unknown Product',
        message: `Low stock (${item.quantity} remaining)`,
        action: 'Consider reordering'
      });
    } else if (item.status === 'high') {
      alerts.push({
        type: 'info',
        productId: item.productId,
        productName: item.product?.name || 'Unknown Product',
        message: `High stock level (${item.quantity} items)`,
        action: 'Monitor for slow-moving inventory'
      });
    }
  });

  return alerts;
}

function logInventoryChange(productId, action, quantity, newQuantity) {
  // This could be expanded to maintain an audit trail
  console.log(`Inventory Update: Product ${productId}, Action: ${action}, Quantity: ${quantity}, New Total: ${newQuantity}`);
}