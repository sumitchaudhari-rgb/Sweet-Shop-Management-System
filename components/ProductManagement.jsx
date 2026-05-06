import React, { useState, useEffect } from 'react';

const ProductManagement = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [filters, setFilters] = useState({
    category: 'all',
    search: '',
    sortBy: 'name',
    order: 'asc'
  });

  const categories = ['all', 'chocolates', 'gummies', 'hard-candy', 'lollipops', 'fudge', 'caramels'];

  useEffect(() => {
    fetchProducts();
  }, [filters]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams(filters);
      const response = await fetch(`/api/products?${queryParams}`);
      const data = await response.json();
      
      if (data.success) {
        setProducts(data.data);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (formData) => {
    try {
      const url = editingProduct ? `/api/products/${editingProduct.id}` : '/api/products';
      const method = editingProduct ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      const data = await response.json();
      
      if (data.success) {
        setShowForm(false);
        setEditingProduct(null);
        fetchProducts();
      } else {
        alert(data.error || 'Failed to save product');
      }
    } catch (error) {
      console.error('Error saving product:', error);
      alert('Failed to save product');
    }
  };

  const handleDelete = async (productId) => {
    if (!confirm('Are you sure you want to delete this product?')) return;

    try {
      const response = await fetch(`/api/products/${productId}`, {
        method: 'DELETE'
      });

      const data = await response.json();
      
      if (data.success) {
        fetchProducts();
      } else {
        alert(data.error || 'Failed to delete product');
      }
    } catch (error) {
      console.error('Error deleting product:', error);
      alert('Failed to delete product');
    }
  };

  const handleEdit = (product) => {
    setEditingProduct(product);
    setShowForm(true);
  };

  return (
    <div className="product-management">
      <div className="management-header">
        <h2>Product Management</h2>
        <button 
          className="btn btn-primary"
          onClick={() => setShowForm(true)}
        >
          ➕ Add Product
        </button>
      </div>

      {/* Filters */}
      <div className="filters-section">
        <div className="filter-group">
          <label>Category:</label>
          <select 
            value={filters.category}
            onChange={(e) => setFilters({...filters, category: e.target.value})}
          >
            {categories.map(cat => (
              <option key={cat} value={cat}>
                {cat.charAt(0).toUpperCase() + cat.slice(1).replace('-', ' ')}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Search:</label>
          <input
            type="text"
            placeholder="Search products..."
            value={filters.search}
            onChange={(e) => setFilters({...filters, search: e.target.value})}
          />
        </div>

        <div className="filter-group">
          <label>Sort by:</label>
          <select 
            value={filters.sortBy}
            onChange={(e) => setFilters({...filters, sortBy: e.target.value})}
          >
            <option value="name">Name</option>
            <option value="price">Price</option>
            <option value="category">Category</option>
            <option value="createdAt">Date Added</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Order:</label>
          <select 
            value={filters.order}
            onChange={(e) => setFilters({...filters, order: e.target.value})}
          >
            <option value="asc">Ascending</option>
            <option value="desc">Descending</option>
          </select>
        </div>
      </div>

      {/* Products Grid */}
      {loading ? (
        <div className="loading-state">Loading products...</div>
      ) : (
        <div className="products-grid">
          {products.map(product => (
            <ProductCard 
              key={product.id}
              product={product}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
          {products.length === 0 && (
            <div className="empty-state">
              <p>No products found</p>
            </div>
          )}
        </div>
      )}

      {/* Product Form Modal */}
      {showForm && (
        <ProductForm
          product={editingProduct}
          onSubmit={handleSubmit}
          onCancel={() => {
            setShowForm(false);
            setEditingProduct(null);
          }}
        />
      )}
    </div>
  );
};

const ProductCard = ({ product, onEdit, onDelete }) => {
  const profitMargin = ((product.price - product.cost) / product.price * 100).toFixed(1);

  return (
    <div className="product-card">
      <div className="product-image">
        <img src={product.image} alt={product.name} />
      </div>
      
      <div className="product-info">
        <h3 className="product-name">{product.name}</h3>
        <p className="product-category">{product.category}</p>
        <p className="product-description">{product.description}</p>
        
        <div className="product-pricing">
          <div className="price-info">
            <span className="price">Price: ₹{product.price}</span>
            <span className="cost">Cost: ₹{product.cost}</span>
            <span className="margin">Margin: {profitMargin}%</span>
          </div>
        </div>

        {product.allergens && product.allergens.length > 0 && (
          <div className="allergens">
            <strong>Allergens:</strong> {product.allergens.join(', ')}
          </div>
        )}
      </div>

      <div className="product-actions">
        <button 
          className="btn btn-secondary"
          onClick={() => onEdit(product)}
        >
          ✏️ Edit
        </button>
        <button 
          className="btn btn-danger"
          onClick={() => onDelete(product.id)}
        >
          🗑️ Delete
        </button>
      </div>
    </div>
  );
};

const ProductForm = ({ product, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    name: product?.name || '',
    category: product?.category || 'chocolates',
    price: product?.price || '',
    cost: product?.cost || '',
    description: product?.description || '',
    image: product?.image || '',
    ingredients: product?.ingredients?.join(', ') || '',
    allergens: product?.allergens?.join(', ') || '',
    nutritionalInfo: {
      calories: product?.nutritionalInfo?.calories || '',
      fat: product?.nutritionalInfo?.fat || '',
      sugar: product?.nutritionalInfo?.sugar || '',
      protein: product?.nutritionalInfo?.protein || ''
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    
    const submitData = {
      ...formData,
      price: parseFloat(formData.price),
      cost: parseFloat(formData.cost),
      ingredients: formData.ingredients.split(',').map(i => i.trim()).filter(i => i),
      allergens: formData.allergens.split(',').map(a => a.trim()).filter(a => a),
      nutritionalInfo: {
        calories: parseInt(formData.nutritionalInfo.calories) || 0,
        fat: parseFloat(formData.nutritionalInfo.fat) || 0,
        sugar: parseFloat(formData.nutritionalInfo.sugar) || 0,
        protein: parseFloat(formData.nutritionalInfo.protein) || 0
      }
    };

    onSubmit(submitData);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h3>{product ? 'Edit Product' : 'Add New Product'}</h3>
          <button className="close-btn" onClick={onCancel}>✕</button>
        </div>

        <form onSubmit={handleSubmit} className="product-form">
          <div className="form-row">
            <div className="form-group">
              <label>Name *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
              />
            </div>

            <div className="form-group">
              <label>Category *</label>
              <select
                required
                value={formData.category}
                onChange={(e) => setFormData({...formData, category: e.target.value})}
              >
                <option value="chocolates">Chocolates</option>
                <option value="gummies">Gummies</option>
                <option value="hard-candy">Hard Candy</option>
                <option value="lollipops">Lollipops</option>
                <option value="fudge">Fudge</option>
                <option value="caramels">Caramels</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Price * (₹)</label>
              <input
                type="number"
                step="0.01"
                required
                value={formData.price}
                onChange={(e) => setFormData({...formData, price: e.target.value})}
              />
            </div>

            <div className="form-group">
              <label>Cost * (₹)</label>
              <input
                type="number"
                step="0.01"
                required
                value={formData.cost}
                onChange={(e) => setFormData({...formData, cost: e.target.value})}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              rows="3"
            />
          </div>

          <div className="form-group">
            <label>Image URL</label>
            <input
              type="url"
              value={formData.image}
              onChange={(e) => setFormData({...formData, image: e.target.value})}
            />
          </div>

          <div className="form-group">
            <label>Ingredients (comma-separated)</label>
            <input
              type="text"
              value={formData.ingredients}
              onChange={(e) => setFormData({...formData, ingredients: e.target.value})}
            />
          </div>

          <div className="form-group">
            <label>Allergens (comma-separated)</label>
            <input
              type="text"
              value={formData.allergens}
              onChange={(e) => setFormData({...formData, allergens: e.target.value})}
            />
          </div>

          <div className="nutritional-info">
            <h4>Nutritional Information (per serving)</h4>
            <div className="form-row">
              <div className="form-group">
                <label>Calories</label>
                <input
                  type="number"
                  value={formData.nutritionalInfo.calories}
                  onChange={(e) => setFormData({
                    ...formData, 
                    nutritionalInfo: {...formData.nutritionalInfo, calories: e.target.value}
                  })}
                />
              </div>
              <div className="form-group">
                <label>Fat (g)</label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.nutritionalInfo.fat}
                  onChange={(e) => setFormData({
                    ...formData, 
                    nutritionalInfo: {...formData.nutritionalInfo, fat: e.target.value}
                  })}
                />
              </div>
              <div className="form-group">
                <label>Sugar (g)</label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.nutritionalInfo.sugar}
                  onChange={(e) => setFormData({
                    ...formData, 
                    nutritionalInfo: {...formData.nutritionalInfo, sugar: e.target.value}
                  })}
                />
              </div>
              <div className="form-group">
                <label>Protein (g)</label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.nutritionalInfo.protein}
                  onChange={(e) => setFormData({
                    ...formData, 
                    nutritionalInfo: {...formData.nutritionalInfo, protein: e.target.value}
                  })}
                />
              </div>
            </div>
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {product ? 'Update Product' : 'Add Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProductManagement;