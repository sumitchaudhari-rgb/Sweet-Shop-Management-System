import React, { useState, useEffect } from 'react';

const InventoryManagement = () => {
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAlerts, setShowAlerts] = useState(true);
  const [showPredictions, setShowPredictions] = useState(false);

  useEffect(() => {
    fetchInventory();
  }, [showAlerts, showPredictions]);

  const fetchInventory = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (showAlerts) params.append('alerts', 'true');
      if (showPredictions) params.append('predictions', 'true');

      const response = await fetch(`/api/inventory?${params}`);
      const data = await response.json();
      
      if (data.success) {
        setInventory(data);
      }
    } catch (error) {
      console.error('Error fetching inventory:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateInventory = async (productId, quantity, action = 'set') => {
    try {
      const response = await fetch('/api/inventory', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, quantity, action })
      });

      const data = await response.json();
      
      if (data.success) {
        fetchInventory();
      } else {
        alert(data.error || 'Failed to update inventory');
      }
    } catch (error) {
      console.error('Error updating inventory:', error);
      alert('Failed to update inventory');
    }
  };

  if (loading) {
    return <div className="loading-state">Loading inventory...</div>;
  }

  return (
    <div className="inventory-management">
      <div className="management-header">
        <h2>Inventory Management</h2>
        <div className="header-controls">
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={showAlerts}
              onChange={(e) => setShowAlerts(e.target.checked)}
            />
            Show Alerts
          </label>
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={showPredictions}
              onChange={(e) => setShowPredictions(e.target.checked)}
            />
            AI Predictions
          </label>
          <button className="btn btn-primary" onClick={fetchInventory}>
            🔄 Refresh
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      {inventory.summary && (
        <div className="inventory-summary">
          <div className="summary-card">
            <h3>Total Items</h3>
            <p className="summary-value">{inventory.summary.totalItems}</p>
          </div>
          <div className="summary-card">
            <h3>Total Value</h3>
            <p className="summary-value">₹{inventory.summary.totalValue}</p>
          </div>
          <div className="summary-card warning">
            <h3>Low Stock</h3>
            <p className="summary-value">{inventory.summary.lowStockItems}</p>
          </div>
          <div className="summary-card danger">
            <h3>Out of Stock</h3>
            <p className="summary-value">{inventory.summary.outOfStockItems}</p>
          </div>
        </div>
      )}

      {/* Alerts */}
      {inventory.alerts && inventory.alerts.length > 0 && (
        <div className="alerts-section">
          <h3>Inventory Alerts</h3>
          <div className="alerts-list">
            {inventory.alerts.map((alert, index) => (
              <div key={index} className={`alert alert-${alert.type}`}>
                <div className="alert-content">
                  <strong>{alert.productName}</strong>
                  <p>{alert.message}</p>
                  <small>{alert.action}</small>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI Predictions */}
      {inventory.predictions && Object.keys(inventory.predictions).length > 0 && (
        <div className="predictions-section">
          <h3>🤖 AI Inventory Predictions</h3>
          <div className="predictions-grid">
            {Object.entries(inventory.predictions)
              .filter(([, pred]) => pred.riskLevel === 'high')
              .slice(0, 5)
              .map(([productId, prediction]) => {
                const product = inventory.data.find(item => item.productId === productId)?.product;
                return (
                  <div key={productId} className="prediction-card">
                    <h4>{product?.name || 'Unknown Product'}</h4>
                    <div className="prediction-stats">
                      <p>Current Stock: {prediction.currentStock}</p>
                      <p>Predicted Need: {prediction.predictedNeed}</p>
                      <p>Recommended Order: {prediction.recommendedOrder}</p>
                      <span className={`risk-badge risk-${prediction.riskLevel}`}>
                        {prediction.riskLevel.toUpperCase()} RISK
                      </span>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* Inventory Table */}
      <div className="inventory-table-container">
        <table className="inventory-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Category</th>
              <th>Current Stock</th>
              <th>Min Stock</th>
              <th>Max Stock</th>
              <th>Status</th>
              <th>Value</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {inventory.data?.map(item => (
              <InventoryRow
                key={item.productId}
                item={item}
                onUpdate={updateInventory}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const InventoryRow = ({ item, onUpdate }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editQuantity, setEditQuantity] = useState(item.quantity);

  const getStatusColor = (status) => {
    switch (status) {
      case 'out': return 'status-danger';
      case 'low': return 'status-warning';
      case 'high': return 'status-info';
      default: return 'status-success';
    }
  };

  const handleQuickUpdate = (action, amount = 1) => {
    onUpdate(item.productId, amount, action);
  };

  const handleSaveEdit = () => {
    onUpdate(item.productId, parseInt(editQuantity), 'set');
    setIsEditing(false);
  };

  return (
    <tr className={`inventory-row ${getStatusColor(item.status)}`}>
      <td>
        <div className="product-cell">
          <strong>{item.product?.name || 'Unknown Product'}</strong>
        </div>
      </td>
      <td>{item.product?.category || 'N/A'}</td>
      <td>
        {isEditing ? (
          <div className="edit-quantity">
            <input
              type="number"
              value={editQuantity}
              onChange={(e) => setEditQuantity(e.target.value)}
              min="0"
            />
            <button onClick={handleSaveEdit} className="btn-small btn-success">✓</button>
            <button onClick={() => setIsEditing(false)} className="btn-small btn-secondary">✕</button>
          </div>
        ) : (
          <div className="quantity-display">
            <span className="quantity-number">{item.quantity}</span>
            <button onClick={() => setIsEditing(true)} className="btn-small btn-edit">✏️</button>
          </div>
        )}
      </td>
      <td>{item.minStock}</td>
      <td>{item.maxStock}</td>
      <td>
        <span className={`status-badge ${getStatusColor(item.status)}`}>
          {item.status.toUpperCase()}
        </span>
      </td>
      <td>₹{item.value.toFixed(2)}</td>
      <td>
        <div className="action-buttons">
          <button 
            onClick={() => handleQuickUpdate('add', 1)}
            className="btn-small btn-success"
            title="Add 1"
          >
            +1
          </button>
          <button 
            onClick={() => handleQuickUpdate('add', 10)}
            className="btn-small btn-success"
            title="Add 10"
          >
            +10
          </button>
          <button 
            onClick={() => handleQuickUpdate('subtract', 1)}
            className="btn-small btn-warning"
            title="Remove 1"
            disabled={item.quantity === 0}
          >
            -1
          </button>
        </div>
      </td>
    </tr>
  );
};

export default InventoryManagement;