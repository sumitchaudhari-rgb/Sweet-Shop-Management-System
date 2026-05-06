// AI-powered features for the Sweet Shop Management System

export class AIRecommendations {
  // Analyze sales patterns and recommend products
  static getProductRecommendations(salesHistory, customerPreferences = {}) {
    // Simple recommendation algorithm based on sales frequency and customer preferences
    const productScores = {};
    
    salesHistory.forEach(sale => {
      sale.items.forEach(item => {
        if (!productScores[item.productId]) {
          productScores[item.productId] = 0;
        }
        productScores[item.productId] += item.quantity;
      });
    });

    // Sort by popularity
    const recommendations = Object.entries(productScores)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([productId, score]) => ({ productId, score }));

    return recommendations;
  }

  // Predict inventory needs based on historical data
  static predictInventoryNeeds(salesHistory, currentInventory, daysAhead = 7) {
    const predictions = {};
    
    // Calculate average daily sales for each product
    const dailyAverages = {};
    const totalDays = Math.max(1, salesHistory.length);
    
    salesHistory.forEach(sale => {
      sale.items.forEach(item => {
        if (!dailyAverages[item.productId]) {
          dailyAverages[item.productId] = 0;
        }
        dailyAverages[item.productId] += item.quantity;
      });
    });

    // Calculate predictions
    Object.entries(dailyAverages).forEach(([productId, totalSold]) => {
      const avgDailySales = totalSold / totalDays;
      const predictedNeed = avgDailySales * daysAhead;
      const currentStock = currentInventory.find(inv => inv.productId === productId)?.quantity || 0;
      
      predictions[productId] = {
        currentStock,
        predictedNeed: Math.ceil(predictedNeed),
        recommendedOrder: Math.max(0, Math.ceil(predictedNeed) - currentStock),
        riskLevel: currentStock < predictedNeed ? 'high' : currentStock < predictedNeed * 1.5 ? 'medium' : 'low'
      };
    });

    return predictions;
  }

  // Analyze customer behavior patterns
  static analyzeCustomerBehavior(customers, orders) {
    const analysis = {
      totalCustomers: customers.length,
      activeCustomers: 0,
      averageOrderValue: 0,
      topCategories: {},
      customerSegments: {
        new: [],
        regular: [],
        vip: []
      }
    };

    const customerOrderCounts = {};
    let totalOrderValue = 0;
    let totalOrders = 0;

    orders.forEach(order => {
      if (!customerOrderCounts[order.customerId]) {
        customerOrderCounts[order.customerId] = 0;
      }
      customerOrderCounts[order.customerId]++;
      totalOrderValue += order.total;
      totalOrders++;

      // Track category preferences
      order.items.forEach(item => {
        if (!analysis.topCategories[item.category]) {
          analysis.topCategories[item.category] = 0;
        }
        analysis.topCategories[item.category] += item.quantity;
      });
    });

    analysis.activeCustomers = Object.keys(customerOrderCounts).length;
    analysis.averageOrderValue = totalOrders > 0 ? totalOrderValue / totalOrders : 0;

    // Segment customers
    customers.forEach(customer => {
      const orderCount = customerOrderCounts[customer.id] || 0;
      if (orderCount === 0) {
        analysis.customerSegments.new.push(customer.id);
      } else if (orderCount < 5) {
        analysis.customerSegments.regular.push(customer.id);
      } else {
        analysis.customerSegments.vip.push(customer.id);
      }
    });

    return analysis;
  }

  // Generate pricing suggestions based on market analysis
  static suggestPricing(product, competitorPrices = [], salesHistory = []) {
    const suggestions = {
      currentPrice: product.price,
      suggestedPrice: product.price,
      reasoning: [],
      confidence: 'medium'
    };

    // Analyze competitor pricing
    if (competitorPrices.length > 0) {
      const avgCompetitorPrice = competitorPrices.reduce((sum, price) => sum + price, 0) / competitorPrices.length;
      const pricePosition = product.price / avgCompetitorPrice;

      if (pricePosition > 1.2) {
        suggestions.suggestedPrice = avgCompetitorPrice * 1.1;
        suggestions.reasoning.push('Price is significantly higher than competitors');
      } else if (pricePosition < 0.8) {
        suggestions.suggestedPrice = avgCompetitorPrice * 0.9;
        suggestions.reasoning.push('Price may be too low, missing profit opportunity');
      }
    }

    // Analyze sales performance
    const productSales = salesHistory.filter(sale => 
      sale.items.some(item => item.productId === product.id)
    );

    if (productSales.length > 0) {
      const totalQuantitySold = productSales.reduce((sum, sale) => {
        const productItem = sale.items.find(item => item.productId === product.id);
        return sum + (productItem?.quantity || 0);
      }, 0);

      if (totalQuantitySold < 10) {
        suggestions.reasoning.push('Low sales volume suggests price may be too high');
        suggestions.suggestedPrice = Math.max(product.cost * 1.5, suggestions.suggestedPrice * 0.9);
      } else if (totalQuantitySold > 50) {
        suggestions.reasoning.push('High sales volume suggests room for price increase');
        suggestions.suggestedPrice = Math.min(product.cost * 3, suggestions.suggestedPrice * 1.1);
      }
    }

    // Ensure minimum profit margin
    const minPrice = product.cost * 1.3; // 30% minimum margin
    if (suggestions.suggestedPrice < minPrice) {
      suggestions.suggestedPrice = minPrice;
      suggestions.reasoning.push('Adjusted to maintain minimum 30% profit margin');
    }

    suggestions.confidence = suggestions.reasoning.length > 1 ? 'high' : 'medium';
    return suggestions;
  }
}