import { Database } from '../../../lib/database';

export default function handler(req, res) {
  const { method, query: { id } } = req;

  switch (method) {
    case 'GET':
      return getProduct(req, res, id);
    case 'PUT':
      return updateProduct(req, res, id);
    case 'DELETE':
      return deleteProduct(req, res, id);
    default:
      res.setHeader('Allow', ['GET', 'PUT', 'DELETE']);
      return res.status(405).json({ error: `Method ${method} not allowed` });
  }
}

function getProduct(req, res, id) {
  try {
    const product = Database.findById('products', id);
    
    if (!product) {
      return res.status(404).json({
        success: false,
        error: 'Product not found'
      });
    }

    // Get inventory information
    const inventory = Database.read('inventory');
    const productInventory = inventory.find(inv => inv.productId === id);

    res.status(200).json({
      success: true,
      data: {
        ...product,
        inventory: productInventory || { quantity: 0, minStock: 0, maxStock: 0 }
      }
    });
  } catch (error) {
    console.error('Error fetching product:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch product'
    });
  }
}

function updateProduct(req, res, id) {
  try {
    const updates = req.body;
    
    // Validation
    if (updates.price && updates.cost && updates.price <= updates.cost) {
      return res.status(400).json({
        success: false,
        error: 'Price must be greater than cost'
      });
    }

    const updatedProduct = Database.update('products', id, updates);
    
    if (!updatedProduct) {
      return res.status(404).json({
        success: false,
        error: 'Product not found'
      });
    }

    res.status(200).json({
      success: true,
      data: updatedProduct
    });
  } catch (error) {
    console.error('Error updating product:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update product'
    });
  }
}

function deleteProduct(req, res, id) {
  try {
    const deleted = Database.delete('products', id);
    
    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: 'Product not found'
      });
    }

    // Remove from inventory
    const inventory = Database.read('inventory');
    const updatedInventory = inventory.filter(inv => inv.productId !== id);
    Database.write('inventory', updatedInventory);

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting product:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete product'
    });
  }
}