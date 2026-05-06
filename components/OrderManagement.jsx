import React, { useState, useEffect } from 'react';

const OrderManagement = () => {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNewOrderForm, setShowNewOrderForm] = useState(false);
  const [filters, setFilters] = useState({
    status: 'all',
    customerId: '',
    startDate: '',
    endDate: '',
    page: 1,
    limit: 10
  });

  useEffect(() => {
    fetchOrders();
    fetchCustomers();
    fetchProducts();
  }, [filters]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams(filters);
      const response = await fetch(`/api/orders?${queryParams}`);
      const data = await response.json();
      
      if (data.success) {
        setOrders(data);
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCustomers = async () => {
    try {
      const response = await fetch('/api/customers');
      const data = await response.json();
      if (data.success) {
        setCustomers(data.data);
      }
    } catch (error) {
      console.error('Error fetching customers:', error);
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await fetch('/api/products');
      const data = await response.json();
      if (data.success) {
        setProducts(data.data);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const createOrder = async (orderData) => {
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData)
      });

      const data = await response.json();
      
      if (data.success) {
        setShowNewOrderForm(false);
        fetchOrders();
      } else {
        alert(data.error || 'Failed to create order');
      }
    } catch (error) {
      console.error('Error creating order:', error);
      alert('Failed to create order');
    }
  };

  return (
    <div className="order-management">
      <div className="management-header">
        <h2>Order Management</h2>
        <button 
          className="btn btn-primary"
          onClick={() => setShowNewOrderForm(true)}
        >
          ➕ New Order
        </button>
      </div>

      {/* Filters */}
      <div className="filters-section">
        <div className="filter-group">
          <label>Status:</label>
          <select 
            value={filters.status}
            onChange={(e) => setFilters({...filters, status: e.target.value, page: 1})}
          >
            <option value="all">All Orders</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Customer:</label>
          <select 
            value={filters.customerId}
            onChange={(e) => setFilters({...filters, customerId: e.target.value, page: 1})}
          >
            <option value="">All Customers</option>
            {customers.map(customer => (
              <option key={customer.id} value={customer.id}>
                {customer.name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Start Date:</label>
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => setFilters({...filters, startDate: e.target.value, page: 1})}
          />
        </div>

        <div className="filter-group">
          <label>End Date:</label>
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => setFilters({...filters, endDate: e.target.value, page: 1})}
          />
        </div>
      </div>

      {/* Summary */}
      {orders.summary && (
        <div className="order-summary">
          <div className="summary-card">
            <h3>Total Orders</h3>
            <p className="summary-value">{orders.summary.totalOrders}</p>
          </div>
          <div className="summary-card">
            <h3>Total Revenue</h3>
            <p className="summary-value">₹{orders.summary.totalRevenue}</p>
          </div>
          <div className="summary-card">
            <h3>Average Order</h3>
            <p className="summary-value">₹{orders.summary.averageOrderValue.toFixed(2)}</p>
          </div>
        </div>
      )}

      {/* Orders List */}
      {loading ? (
        <div className="loading-state">Loading orders...</div>
      ) : (
        <>
          <div className="orders-list">
            {orders.data?.map(order => (
              <OrderCard key={order.id} order={order} />
            ))}
            {orders.data?.length === 0 && (
              <div className="empty-state">
                <p>No orders found</p>
              </div>
            )}
          </div>

          {/* Pagination */}
          {orders.pagination && orders.pagination.pages > 1 && (
            <div className="pagination">
              <button
                disabled={orders.pagination.page === 1}
                onClick={() => setFilters({...filters, page: orders.pagination.page - 1})}
                className="btn btn-secondary"
              >
                Previous
              </button>
              <span className="page-info">
                Page {orders.pagination.page} of {orders.pagination.pages}
              </span>
              <button
                disabled={orders.pagination.page === orders.pagination.pages}
                onClick={() => setFilters({...filters, page: orders.pagination.page + 1})}
                className="btn btn-secondary"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      {/* New Order Form */}
      {showNewOrderForm && (
        <NewOrderForm
          customers={customers}
          products={products}
          onSubmit={createOrder}
          onCancel={() => setShowNewOrderForm(false)}
        />
      )}
    </div>
  );
};

const OrderCard = ({ order }) => {
  const [expanded, setExpanded] = useState(false);

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return 'status-success';
      case 'pending': return 'status-warning';
      case 'cancelled': return 'status-danger';
      default: return 'status-info';
    }
  };

  return (
    <div className="order-card">
      <div className="order-header" onClick={() => setExpanded(!expanded)}>
        <div className="order-info">
          <h3>Order #{order.id}</h3>
          <p className="order-customer">{order.customer?.name || 'Unknown Customer'}</p>
          <p className="order-date">{new Date(order.createdAt).toLocaleDateString()}</p>
        </div>
        <div className="order-summary">
          <span className={`status-badge ${getStatusColor(order.status)}`}>
            {order.status.toUpperCase()}
          </span>
          <p className="order-total">₹{order.total}</p>
          <span className="expand-icon">{expanded ? '▼' : '▶'}</span>
        </div>
      </div>

      {expanded && (
        <div className="order-details">
          <div className="order-items">
            <h4>Items:</h4>
            {order.items.map((item, index) => (
              <div key={index} className="order-item">
                <span className="item-name">{item.product?.name || 'Unknown Product'}</span>
                <span className="item-quantity">Qty: {item.quantity}</span>
                <span className="item-price">₹{item.price} each</span>
                <span className="item-total">₹{item.total}</span>
              </div>
            ))}
          </div>
          
          <div className="order-totals">
            <div className="total-line">
              <span>Subtotal:</span>
              <span>₹{order.subtotal}</span>
            </div>
            <div className="total-line">
              <span>Tax:</span>
              <span>₹{order.tax}</span>
            </div>
            <div className="total-line total">
              <span>Total:</span>
              <span>₹{order.total}</span>
            </div>
          </div>

          <div className="order-meta">
            <p><strong>Payment Method:</strong> {order.paymentMethod}</p>
            {order.notes && <p><strong>Notes:</strong> {order.notes}</p>}
          </div>
        </div>
      )}
    </div>
  );
};

const NewOrderForm = ({ customers, products, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    customerId: '',
    items: [],
    paymentMethod: 'cash',
    notes: ''
  });
  const [selectedProduct, setSelectedProduct] = useState('');
  const [selectedQuantity, setSelectedQuantity] = useState(1);

  const addItem = () => {
    if (!selectedProduct) return;

    const product = products.find(p => p.id === selectedProduct);
    if (!product) return;

    const existingItemIndex = formData.items.findIndex(item => item.productId === selectedProduct);
    
    if (existingItemIndex >= 0) {
      const updatedItems = [...formData.items];
      updatedItems[existingItemIndex].quantity += selectedQuantity;
      setFormData({...formData, items: updatedItems});
    } else {
      setFormData({
        ...formData,
        items: [...formData.items, {
          productId: selectedProduct,
          quantity: selectedQuantity
        }]
      });
    }

    setSelectedProduct('');
    setSelectedQuantity(1);
  };

  const removeItem = (productId) => {
    setFormData({
      ...formData,
      items: formData.items.filter(item => item.productId !== productId)
    });
  };

  const calculateTotal = () => {
    return formData.items.reduce((total, item) => {
      const product = products.find(p => p.id === item.productId);
      return total + (product ? product.price * item.quantity : 0);
    }, 0);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (formData.items.length === 0) {
      alert('Please add at least one item');
      return;
    }
    onSubmit(formData);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content large">
        <div className="modal-header">
          <h3>Create New Order</h3>
          <button className="close-btn" onClick={onCancel}>✕</button>
        </div>

        <form onSubmit={handleSubmit} className="order-form">
          <div className="form-group">
            <label>Customer *</label>
            <select
              required
              value={formData.customerId}
              onChange={(e) => setFormData({...formData, customerId: e.target.value})}
            >
              <option value="">Select Customer</option>
              {customers.map(customer => (
                <option key={customer.id} value={customer.id}>
                  {customer.name} ({customer.email})
                </option>
              ))}
            </select>
          </div>

          <div className="add-items-section">
            <h4>Add Items</h4>
            <div className="add-item-form">
              <select
                value={selectedProduct}
                onChange={(e) => setSelectedProduct(e.target.value)}
              >
                <option value="">Select Product</option>
                {products.map(product => (
                  <option key={product.id} value={product.id}>
                    {product.name} - ₹{product.price}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min="1"
                value={selectedQuantity}
                onChange={(e) => setSelectedQuantity(parseInt(e.target.value))}
              />
              <button type="button" onClick={addItem} className="btn btn-secondary">
                Add Item
              </button>
            </div>
          </div>

          <div className="order-items-list">
            <h4>Order Items</h4>
            {formData.items.length === 0 ? (
              <p>No items added yet</p>
            ) : (
              formData.items.map(item => {
                const product = products.find(p => p.id === item.productId);
                return (
                  <div key={item.productId} className="order-item-row">
                    <span>{product?.name}</span>
                    <span>Qty: {item.quantity}</span>
                    <span>₹{product?.price} each</span>
                    <span>₹{(product?.price * item.quantity).toFixed(2)}</span>
                    <button
                      type="button"
                      onClick={() => removeItem(item.productId)}
                      className="btn btn-danger btn-small"
                    >
                      Remove
                    </button>
                  </div>
                );
              })
            )}
          </div>

          <div className="order-total">
            <h4>Total: ₹{calculateTotal().toFixed(2)}</h4>
          </div>

          <div className="form-group">
            <label>Payment Method</label>
            <select
              value={formData.paymentMethod}
              onChange={(e) => setFormData({...formData, paymentMethod: e.target.value})}
            >
              <option value="cash">Cash</option>
              <option value="card">Card</option>
              <option value="digital">Digital Payment</option>
            </select>
          </div>

          <div className="form-group">
            <label>Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({...formData, notes: e.target.value})}
              rows="3"
            />
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Create Order
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default OrderManagement;