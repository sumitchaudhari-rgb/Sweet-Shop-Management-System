import { render, screen, fireEvent } from '@testing-library/react'
import Dashboard from '../../components/Dashboard'

const mockDashboardData = {
  salesMetrics: {
    totalRevenue: 125000.50,
    totalOrders: 25,
    averageOrderValue: 5000.02,
    totalItems: 150
  },
  productPerformance: {
    topProducts: [
      { productId: '1', productName: 'Chocolate Truffles', quantity: 50, revenue: 49950 },
      { productId: '2', productName: 'Gummy Bears', quantity: 30, revenue: 11970 }
    ],
    categoryBreakdown: [
      { category: 'chocolates', quantity: 50, revenue: 49950 },
      { category: 'gummies', quantity: 30, revenue: 11970 }
    ]
  },
  customerAnalytics: {
    totalCustomers: 100,
    activeCustomers: 45,
    averageOrderValue: 5000.02
  },
  inventoryInsights: {
    totalValue: 400000.00,
    totalItems: 500,
    lowStockCount: 3,
    outOfStockCount: 1
  },
  revenueTrends: [
    { date: '2023-12-01', revenue: 16000, orders: 5 },
    { date: '2023-12-02', revenue: 24000, orders: 8 },
    { date: '2023-12-03', revenue: 20000, orders: 6 }
  ],
  aiInsights: {
    recommendations: [
      { productId: '1', score: 85 },
      { productId: '2', score: 72 }
    ],
    inventoryPredictions: [
      { productId: '1', productName: 'Low Stock Item', riskLevel: 'high', currentStock: 5 }
    ]
  }
}

describe('Dashboard', () => {
  it('renders loading state', () => {
    render(<Dashboard loading={true} />)
    
    expect(screen.getByText('Loading dashboard data...')).toBeInTheDocument()
  })

  it('renders error state when no data', () => {
    const mockOnRefresh = jest.fn()
    render(<Dashboard data={null} loading={false} onRefresh={mockOnRefresh} />)
    
    expect(screen.getByText('Failed to load dashboard data')).toBeInTheDocument()
    
    const retryButton = screen.getByText('Retry')
    fireEvent.click(retryButton)
    expect(mockOnRefresh).toHaveBeenCalled()
  })

  it('renders dashboard with data', () => {
    const mockOnRefresh = jest.fn()
    render(<Dashboard data={mockDashboardData} loading={false} onRefresh={mockOnRefresh} />)
    
    // Check if key metrics are displayed
    expect(screen.getByText('₹125000.5')).toBeInTheDocument() // Total Revenue
    expect(screen.getByText('25')).toBeInTheDocument() // Total Orders
    expect(screen.getByText('45')).toBeInTheDocument() // Active Customers
    expect(screen.getByText('₹400000')).toBeInTheDocument() // Inventory Value
  })

  it('displays top products', () => {
    render(<Dashboard data={mockDashboardData} loading={false} />)
    
    expect(screen.getByText('Chocolate Truffles')).toBeInTheDocument()
    expect(screen.getByText('Gummy Bears')).toBeInTheDocument()
    expect(screen.getByText('50 sold • ₹49950')).toBeInTheDocument()
  })

  it('shows inventory alerts', () => {
    render(<Dashboard data={mockDashboardData} loading={false} />)
    
    expect(screen.getByText('3 items low in stock')).toBeInTheDocument()
    expect(screen.getByText('1 items out of stock')).toBeInTheDocument()
  })

  it('displays AI recommendations when available', () => {
    render(<Dashboard data={mockDashboardData} loading={false} />)
    
    expect(screen.getByText('🤖 AI Recommendations')).toBeInTheDocument()
    expect(screen.getByText('Product ID: 1')).toBeInTheDocument()
    expect(screen.getByText('Score: 85')).toBeInTheDocument()
  })

  it('calls onRefresh when refresh button is clicked', () => {
    const mockOnRefresh = jest.fn()
    render(<Dashboard data={mockDashboardData} loading={false} onRefresh={mockOnRefresh} />)
    
    const refreshButton = screen.getByText('🔄 Refresh')
    fireEvent.click(refreshButton)
    expect(mockOnRefresh).toHaveBeenCalled()
  })
})

describe('RevenueTrendChart', () => {
  it('renders chart bars for revenue data', () => {
    render(<Dashboard data={mockDashboardData} loading={false} />)
    
    // Check if chart container exists
    expect(screen.getByText('Revenue Trends')).toBeInTheDocument()
    
    // The chart should render bars (we can't easily test the visual aspect, 
    // but we can check if the data is being processed)
    const chartContainer = screen.getByText('Revenue Trends').closest('.analytics-card')
    expect(chartContainer).toBeInTheDocument()
  })
})