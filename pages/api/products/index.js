import { Database } from '../../../lib/database';

export default function handler(req, res) {
  const { method } = req;

  switch (method) {
    case 'GET':
      return getProducts(req, res);
    case 'POST':
      return createProduct(req, res);
    default:
      res.setHeader('Allow', ['GET', 'POST']);
      return res.status(405).json({ error: `Method ${method} not allowed` });
  }
}

function getProducts(req, res) {
  try {
    const { category, search, sortBy = 'name', order = 'asc' } = req.query;
    let products = Database.read('products');

    // Filter by category
    if (category && category !== 'all') {
      products = products.filter(product => product.category === category);
    }

    // Search functionality
    if (search) {
      const searchTerm = search.toLowerCase();
      products = products.filter(product =>
        product.name.toLowerCase().includes(searchTerm) ||
        product.description.toLowerCase().includes(searchTerm) ||
        product.ingredients.some(ingredient => 
          ingredient.toLowerCase().includes(searchTerm)
        )
      );
    }

    // Sort products
    products.sort((a, b) => {
      let aValue = a[sortBy];
      let bValue = b[sortBy];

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
      data: products,
      count: products.length
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch products'
    });
  }
}

function createProduct(req, res) {
  try {
    const {
      name,
      category,
      price,
      cost,
      description,
      image,
      ingredients = [],
      allergens = [],
      nutritionalInfo = {}
    } = req.body;

    // Validation
    if (!name || !category || !price || !cost) {
      return res.status(400).json({
        success: false,
        error: 'Name, category, price, and cost are required'
      });
    }

    if (price <= cost) {
      return res.status(400).json({
        success: false,
        error: 'Price must be greater than cost'
      });
    }

    const newProduct = Database.create('products', {
      name,
      category,
      price: parseFloat(price),
      cost: parseFloat(cost),
      description: description || '',
      image: image || '/images/placeholder.jpg',
      ingredients,
      allergens,
      nutritionalInfo
    });

    // Initialize inventory for new product
    const inventory = Database.read('inventory');
    inventory.push({
      productId: newProduct.id,
      quantity: 0,
      minStock: 10,
      maxStock: 100
    });
    Database.write('inventory', inventory);

    res.status(201).json({
      success: true,
      data: newProduct
    });
  } catch (error) {
    console.error('Error creating product:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create product'
    });
  }
}