import React from 'react';

const Dashboard = ({ data, loading, onRefresh }) => {
  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner"></div>
        <p>Loading dashboard data...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="dashboard-error">
        <p>Failed to load dashboard data</p>
        <button onClick={onRefresh} className="btn btn-primary">Retry</button>
      </div>
    );
  }

  const { salesMetrics, productPerformance, customerAnalytics, inventoryInsights, revenueTrends, aiInsights } = data;

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h2>Dashboard Overview</h2>
        <button onClick={onRefresh} className="btn btn-secondary">
          🔄 Refresh
        </button>
      </div>

      {/* Key Metrics */}
      <div className="metrics-grid">
        <div className="metric-card revenue">
          <div className="metric-icon">💰</div>
          <div className="metric-content">
            <h3>Total Revenue</h3>
            <p className="metric-value">₹{salesMetrics.totalRevenue}</p>
            <span className="metric-period">Last 7 days</span>
          </div>
        </div>

        <div className="metric-card orders">
          <div className="metric-icon">📋</div>
          <div className="metric-content">
            <h3>Total Orders</h3>
            <p className="metric-value">{salesMetrics.totalOrders}</p>
            <span className="metric-period">Last 7 days</span>
          </div>
        </div>

        <div className="metric-card customers">
          <div className="metric-icon">👥</div>
          <div className="metric-content">
            <h3>Active Customers</h3>
            <p className="metric-value">{customerAnalytics.activeCustomers}</p>
            <span className="metric-period">Total: {customerAnalytics.totalCustomers}</span>
          </div>
        </div>

        <div className="metric-card inventory">
          <div className="metric-icon">📦</div>
          <div className="metric-content">
            <h3>Inventory Value</h3>
            <p className="metric-value">₹{inventoryInsights.totalValue}</p>
            <span className="metric-period">{inventoryInsights.totalItems} items</span>
          </div>
        </div>
      </div>

      {/* Charts and Analytics */}
      <div className="analytics-grid">
        {/* Revenue Trends */}
        <div className="analytics-card">
          <h3>Revenue Trends</h3>
          <div className="chart-container">
            <RevenueTrendChart data={revenueTrends} />
          </div>
        </div>

        {/* Top Products */}
        <div className="analytics-card">
          <h3>Top Products</h3>
          <div className="top-products-list">
            {productPerformance.topProducts.slice(0, 5).map((product, index) => (
              <div key={product.productId} className="product-item">
                <span className="product-rank">#{index + 1}</span>
                <div className="product-info">
                  <p className="product-name">{product.productName}</p>
                  <p className="product-stats">
                    {product.quantity} sold • ₹{product.revenue}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="analytics-card">
          <h3>Sales by Category</h3>
          <div className="category-breakdown">
            {productPerformance.categoryBreakdown.map(category => (
              <div key={category.category} className="category-item">
                <div className="category-header">
                  <span className="category-name">{category.category}</span>
                  <span className="category-revenue">₹{category.revenue}</span>
                </div>
                <div className="category-bar">
                  <div 
                    className="category-fill"
                    style={{ 
                      width: `${(category.revenue / productPerformance.categoryBreakdown[0]?.revenue || 1) * 100}%` 
                    }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Inventory Alerts */}
        <div className="analytics-card alerts">
          <h3>Inventory Alerts</h3>
          <div className="alerts-list">
            {inventoryInsights.lowStockCount > 0 && (
              <div className="alert alert-warning">
                <span className="alert-icon">⚠️</span>
                <span>{inventoryInsights.lowStockCount} items low in stock</span>
              </div>
            )}
            {inventoryInsights.outOfStockCount > 0 && (
              <div className="alert alert-danger">
                <span className="alert-icon">🚨</span>
                <span>{inventoryInsights.outOfStockCount} items out of stock</span>
              </div>
            )}
            {aiInsights.inventoryPredictions.length > 0 && (
              <div className="alert alert-info">
                <span className="alert-icon">🤖</span>
                <span>AI predicts {aiInsights.inventoryPredictions.length} items need restocking</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* AI Insights */}
      {aiInsights.recommendations.length > 0 && (
        <div className="ai-insights">
          <h3>🤖 AI Recommendations</h3>
          <div className="recommendations-grid">
            {aiInsights.recommendations.slice(0, 3).map((rec, index) => (
              <div key={rec.productId} className="recommendation-card">
                <h4>Recommendation #{index + 1}</h4>
                <p>Product ID: {rec.productId}</p>
                <p>Score: {rec.score}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// Simple Revenue Trend Chart Component
const RevenueTrendChart = ({ data }) => {
  const maxRevenue = Math.max(...data.map(d => d.revenue));

  return (
    <div className="simple-chart">
      {data.map((day, index) => (
        <div key={day.date} className="chart-bar">
          <div 
            className="bar-fill"
            style={{ 
              height: `${(day.revenue / maxRevenue) * 100}%`,
              backgroundColor: '#f02d34'
            }}
            title={`${day.date}: ₹${day.revenue}`}
          ></div>
          <span className="bar-label">
            {new Date(day.date).toLocaleDateString('en-US', { weekday: 'short' })}
          </span>
        </div>
      ))}
    </div>
  );
};

export default Dashboard;