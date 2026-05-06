import React, { useState, useEffect } from 'react';

const CustomerManagement = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [filters, setFilters] = useState({
    search: '',
    sortBy: 'name',
    order: 'asc'
  });

  useEffect(() => {
    fetchCustomers();
  }, [filters]);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams(filters);
      const response = await fetch(`/api/customers?${queryParams}`);
      const data = await response.json();
      
      if (data.success) {
        setCustomers(data);
      }
    } catch (error) {
      console.error('Error fetching customers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (formData) => {
    try {
      const url = editingCustomer ? `/api/customers/${editingCustomer.id}` : '/api/customers';
      const method = editingCustomer ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      const data = await response.json();
      
      if (data.success) {
        setShowForm(false);
        setEditingCustomer(null);
        fetchCustomers();
      } else {
        alert(data.error || 'Failed to save customer');
      }
    } catch (error) {
      console.error('Error saving customer:', error);
      alert('Failed to save customer');
    }
  };

  const handleEdit = (customer) => {
    setEditingCustomer(customer);
    setShowForm(true);
  };

  return (
    <div className="customer-management">
      <div className="management-header">
        <h2>Customer Management</h2>
        <button 
          className="btn btn-primary"
          onClick={() => setShowForm(true)}
        >
          ➕ Add Customer
        </button>
      </div>

      {/* Filters */}
      <div className="filters-section">
        <div className="filter-group">
          <label>Search:</label>
          <input
            type="text"
            placeholder="Search customers..."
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
            <option value="stats.totalOrders">Total Orders</option>
            <option value="stats.totalSpent">Total Spent</option>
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

      {/* Summary */}
      {customers.summary && (
        <div className="customer-summary">
          <div className="summary-card">
            <h3>Total Customers</h3>
            <p className="summary-value">{customers.summary.totalCustomers}</p>
          </div>
          <div className="summary-card">
            <h3>Active Customers</h3>
            <p className="summary-value">{customers.summary.activeCustomers}</p>
          </div>
          <div className="summary-card">
            <h3>VIP Customers</h3>
            <p className="summary-value">{customers.summary.vipCustomers}</p>
          </div>
          <div className="summary-card">
            <h3>Total Revenue</h3>
            <p className="summary-value">₹{customers.summary.totalRevenue.toFixed(2)}</p>
          </div>
        </div>
      )}

      {/* Customers List */}
      {loading ? (
        <div className="loading-state">Loading customers...</div>
      ) : (
        <div className="customers-grid">
          {customers.data?.map(customer => (
            <CustomerCard 
              key={customer.id}
              customer={customer}
              onEdit={handleEdit}
            />
          ))}
          {customers.data?.length === 0 && (
            <div className="empty-state">
              <p>No customers found</p>
            </div>
          )}
        </div>
      )}

      {/* Customer Form Modal */}
      {showForm && (
        <CustomerForm
          customer={editingCustomer}
          onSubmit={handleSubmit}
          onCancel={() => {
            setShowForm(false);
            setEditingCustomer(null);
          }}
        />
      )}
    </div>
  );
};

const CustomerCard = ({ customer, onEdit }) => {
  const getSegmentColor = (segment) => {
    switch (segment) {
      case 'VIP': return 'segment-vip';
      case 'Regular': return 'segment-regular';
      case 'Occasional': return 'segment-occasional';
      default: return 'segment-new';
    }
  };

  return (
    <div className="customer-card">
      <div className="customer-header">
        <div className="customer-info">
          <h3 className="customer-name">{customer.name}</h3>
          <p className="customer-email">{customer.email}</p>
          {customer.phone && <p className="customer-phone">{customer.phone}</p>}
        </div>
        <span className={`segment-badge ${getSegmentColor(customer.stats.customerSegment)}`}>
          {customer.stats.customerSegment}
        </span>
      </div>

      <div className="customer-stats">
        <div className="stat-item">
          <span className="stat-label">Total Orders:</span>
          <span className="stat-value">{customer.stats.totalOrders}</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Total Spent:</span>
          <span className="stat-value">₹{customer.stats.totalSpent}</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Avg Order:</span>
          <span className="stat-value">₹{customer.stats.averageOrderValue}</span>
        </div>
        {customer.stats.lastOrderDate && (
          <div className="stat-item">
            <span className="stat-label">Last Order:</span>
            <span className="stat-value">
              {new Date(customer.stats.lastOrderDate).toLocaleDateString()}
            </span>
          </div>
        )}
      </div>

      {customer.address && (customer.address.street || customer.address.city) && (
        <div className="customer-address">
          <strong>Address:</strong>
          <p>
            {customer.address.street && `${customer.address.street}, `}
            {customer.address.city && `${customer.address.city}, `}
            {customer.address.state && `${customer.address.state} `}
            {customer.address.zipCode}
          </p>
        </div>
      )}

      {customer.preferences && customer.preferences.favoriteCategories?.length > 0 && (
        <div className="customer-preferences">
          <strong>Favorite Categories:</strong>
          <div className="category-tags">
            {customer.preferences.favoriteCategories.map(category => (
              <span key={category} className="category-tag">{category}</span>
            ))}
          </div>
        </div>
      )}

      {customer.preferences && customer.preferences.allergyInfo?.length > 0 && (
        <div className="customer-allergies">
          <strong>Allergies:</strong>
          <p>{customer.preferences.allergyInfo.join(', ')}</p>
        </div>
      )}

      <div className="customer-actions">
        <button 
          className="btn btn-secondary"
          onClick={() => onEdit(customer)}
        >
          ✏️ Edit
        </button>
        <button className="btn btn-info">
          📊 View Orders
        </button>
      </div>
    </div>
  );
};

const CustomerForm = ({ customer, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    name: customer?.name || '',
    email: customer?.email || '',
    phone: customer?.phone || '',
    address: {
      street: customer?.address?.street || '',
      city: customer?.address?.city || '',
      state: customer?.address?.state || '',
      zipCode: customer?.address?.zipCode || '',
      country: customer?.address?.country || ''
    },
    preferences: {
      favoriteCategories: customer?.preferences?.favoriteCategories || [],
      allergyInfo: customer?.preferences?.allergyInfo || [],
      communicationPrefs: customer?.preferences?.communicationPrefs || 'email'
    },
    notes: customer?.notes || ''
  });

  const categories = ['chocolates', 'gummies', 'hard-candy', 'lollipops', 'fudge', 'caramels'];
  const commonAllergies = ['Nuts', 'Dairy', 'Gluten', 'Soy', 'Eggs', 'Gelatin'];

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const toggleCategory = (category) => {
    const currentCategories = formData.preferences.favoriteCategories;
    const updatedCategories = currentCategories.includes(category)
      ? currentCategories.filter(c => c !== category)
      : [...currentCategories, category];
    
    setFormData({
      ...formData,
      preferences: {
        ...formData.preferences,
        favoriteCategories: updatedCategories
      }
    });
  };

  const toggleAllergy = (allergy) => {
    const currentAllergies = formData.preferences.allergyInfo;
    const updatedAllergies = currentAllergies.includes(allergy)
      ? currentAllergies.filter(a => a !== allergy)
      : [...currentAllergies, allergy];
    
    setFormData({
      ...formData,
      preferences: {
        ...formData.preferences,
        allergyInfo: updatedAllergies
      }
    });
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content large">
        <div className="modal-header">
          <h3>{customer ? 'Edit Customer' : 'Add New Customer'}</h3>
          <button className="close-btn" onClick={onCancel}>✕</button>
        </div>

        <form onSubmit={handleSubmit} className="customer-form">
          <div className="form-section">
            <h4>Basic Information</h4>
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
                <label>Email *</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                />
              </div>

              <div className="form-group">
                <label>Phone</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                />
              </div>
            </div>
          </div>

          <div className="form-section">
            <h4>Address</h4>
            <div className="form-group">
              <label>Street Address</label>
              <input
                type="text"
                value={formData.address.street}
                onChange={(e) => setFormData({
                  ...formData,
                  address: {...formData.address, street: e.target.value}
                })}
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>City</label>
                <input
                  type="text"
                  value={formData.address.city}
                  onChange={(e) => setFormData({
                    ...formData,
                    address: {...formData.address, city: e.target.value}
                  })}
                />
              </div>
              <div className="form-group">
                <label>State</label>
                <input
                  type="text"
                  value={formData.address.state}
                  onChange={(e) => setFormData({
                    ...formData,
                    address: {...formData.address, state: e.target.value}
                  })}
                />
              </div>
              <div className="form-group">
                <label>ZIP Code</label>
                <input
                  type="text"
                  value={formData.address.zipCode}
                  onChange={(e) => setFormData({
                    ...formData,
                    address: {...formData.address, zipCode: e.target.value}
                  })}
                />
              </div>
            </div>
          </div>

          <div className="form-section">
            <h4>Preferences</h4>
            
            <div className="form-group">
              <label>Favorite Categories</label>
              <div className="checkbox-group">
                {categories.map(category => (
                  <label key={category} className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={formData.preferences.favoriteCategories.includes(category)}
                      onChange={() => toggleCategory(category)}
                    />
                    {category.charAt(0).toUpperCase() + category.slice(1).replace('-', ' ')}
                  </label>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label>Allergy Information</label>
              <div className="checkbox-group">
                {commonAllergies.map(allergy => (
                  <label key={allergy} className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={formData.preferences.allergyInfo.includes(allergy)}
                      onChange={() => toggleAllergy(allergy)}
                    />
                    {allergy}
                  </label>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label>Communication Preference</label>
              <select
                value={formData.preferences.communicationPrefs}
                onChange={(e) => setFormData({
                  ...formData,
                  preferences: {
                    ...formData.preferences,
                    communicationPrefs: e.target.value
                  }
                })}
              >
                <option value="email">Email</option>
                <option value="phone">Phone</option>
                <option value="sms">SMS</option>
                <option value="none">No Communication</option>
              </select>
            </div>
          </div>

          <div className="form-section">
            <div className="form-group">
              <label>Notes</label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({...formData, notes: e.target.value})}
                rows="3"
                placeholder="Any additional notes about this customer..."
              />
            </div>
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {customer ? 'Update Customer' : 'Add Customer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CustomerManagement;