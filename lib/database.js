import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Database files
const DB_FILES = {
  products: path.join(DATA_DIR, 'products.json'),
  customers: path.join(DATA_DIR, 'customers.json'),
  orders: path.join(DATA_DIR, 'orders.json'),
  inventory: path.join(DATA_DIR, 'inventory.json'),
  analytics: path.join(DATA_DIR, 'analytics.json')
};

// Initialize database files if they don't exist
Object.entries(DB_FILES).forEach(([key, filePath]) => {
  if (!fs.existsSync(filePath)) {
    const initialData = getInitialData(key);
    fs.writeFileSync(filePath, JSON.stringify(initialData, null, 2));
  }
});

function getInitialData(type) {
  switch (type) {
    case 'products':
      return [
        {
          id: '1',
          name: 'Chocolate Truffles',
          category: 'chocolates',
          price: 999,
          cost: 500,
          description: 'Rich dark chocolate truffles with cocoa powder',
          image: '/images/chocolate-truffles.jpg',
          ingredients: ['Dark chocolate', 'Cream', 'Cocoa powder', 'Vanilla'],
          allergens: ['Dairy', 'May contain nuts'],
          nutritionalInfo: {
            calories: 150,
            fat: 12,
            sugar: 8,
            protein: 2
          },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        {
          id: '2',
          name: 'Gummy Bears',
          category: 'gummies',
          price: 399,
          cost: 180,
          description: 'Colorful fruit-flavored gummy bears',
          image: '/images/gummy-bears.jpg',
          ingredients: ['Glucose syrup', 'Sugar', 'Gelatin', 'Fruit flavoring'],
          allergens: ['Gelatin'],
          nutritionalInfo: {
            calories: 120,
            fat: 0,
            sugar: 22,
            protein: 3
          },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      ];
    case 'customers':
      return [];
    case 'orders':
      return [];
    case 'inventory':
      return [
        { productId: '1', quantity: 50, minStock: 10, maxStock: 100 },
        { productId: '2', quantity: 75, minStock: 20, maxStock: 150 }
      ];
    case 'analytics':
      return {
        dailySales: [],
        topProducts: [],
        customerMetrics: {},
        inventoryAlerts: []
      };
    default:
      return [];
  }
}

// Generic database operations
export class Database {
  static read(table) {
    try {
      const data = fs.readFileSync(DB_FILES[table], 'utf8');
      return JSON.parse(data);
    } catch (error) {
      console.error(`Error reading ${table}:`, error);
      return getInitialData(table);
    }
  }

  static write(table, data) {
    try {
      fs.writeFileSync(DB_FILES[table], JSON.stringify(data, null, 2));
      return true;
    } catch (error) {
      console.error(`Error writing ${table}:`, error);
      return false;
    }
  }

  static create(table, item) {
    const data = this.read(table);
    const newItem = {
      ...item,
      id: item.id || Date.now().toString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    data.push(newItem);
    this.write(table, data);
    return newItem;
  }

  static update(table, id, updates) {
    const data = this.read(table);
    const index = data.findIndex(item => item.id === id);
    if (index === -1) return null;
    
    data[index] = {
      ...data[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    this.write(table, data);
    return data[index];
  }

  static delete(table, id) {
    const data = this.read(table);
    const filteredData = data.filter(item => item.id !== id);
    this.write(table, filteredData);
    return filteredData.length < data.length;
  }

  static findById(table, id) {
    const data = this.read(table);
    return data.find(item => item.id === id);
  }

  static findBy(table, criteria) {
    const data = this.read(table);
    return data.filter(item => {
      return Object.entries(criteria).every(([key, value]) => item[key] === value);
    });
  }
}