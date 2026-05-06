import { AIRecommendations } from '../../lib/ai-helpers'

describe('AIRecommendations', () => {
  describe('getProductRecommendations', () => {
    it('should return product recommendations based on sales history', () => {
      const salesHistory = [
        {
          items: [
            { productId: '1', quantity: 5 },
            { productId: '2', quantity: 3 }
          ]
        },
        {
          items: [
            { productId: '1', quantity: 2 },
            { productId: '3', quantity: 1 }
          ]
        }
      ]

      const recommendations = AIRecommendations.getProductRecommendations(salesHistory)

      expect(recommendations).toHaveLength(3)
      expect(recommendations[0]).toEqual({ productId: '1', score: 7 })
      expect(recommendations[1]).toEqual({ productId: '2', score: 3 })
      expect(recommendations[2]).toEqual({ productId: '3', score: 1 })
    })

    it('should return empty array for empty sales history', () => {
      const recommendations = AIRecommendations.getProductRecommendations([])
      expect(recommendations).toEqual([])
    })

    it('should limit recommendations to top 5', () => {
      const salesHistory = [
        {
          items: Array.from({ length: 10 }, (_, i) => ({
            productId: `${i + 1}`,
            quantity: 10 - i
          }))
        }
      ]

      const recommendations = AIRecommendations.getProductRecommendations(salesHistory)
      expect(recommendations).toHaveLength(5)
    })
  })

  describe('predictInventoryNeeds', () => {
    it('should predict inventory needs based on sales history', () => {
      const salesHistory = [
        { items: [{ productId: '1', quantity: 10 }] },
        { items: [{ productId: '1', quantity: 5 }] }
      ]
      const currentInventory = [{ productId: '1', quantity: 20 }]

      const predictions = AIRecommendations.predictInventoryNeeds(
        salesHistory,
        currentInventory,
        7
      )

      expect(predictions['1']).toMatchObject({
        currentStock: 20,
        predictedNeed: expect.any(Number),
        recommendedOrder: expect.any(Number),
        riskLevel: expect.any(String)
      })
    })

    it('should calculate risk levels correctly', () => {
      const salesHistory = [
        { items: [{ productId: '1', quantity: 20 }] }
      ]
      const currentInventory = [{ productId: '1', quantity: 5 }]

      const predictions = AIRecommendations.predictInventoryNeeds(
        salesHistory,
        currentInventory,
        7
      )

      expect(predictions['1'].riskLevel).toBe('high')
    })
  })

  describe('analyzeCustomerBehavior', () => {
    it('should analyze customer behavior patterns', () => {
      const customers = [
        { id: '1', name: 'Customer 1' },
        { id: '2', name: 'Customer 2' }
      ]
      const orders = [
        {
          customerId: '1',
          total: 4000,
          items: [{ category: 'chocolates', quantity: 2 }]
        },
        {
          customerId: '1',
          total: 2400,
          items: [{ category: 'gummies', quantity: 1 }]
        }
      ]

      const analysis = AIRecommendations.analyzeCustomerBehavior(customers, orders)

      expect(analysis).toMatchObject({
        totalCustomers: 2,
        activeCustomers: 1,
        averageOrderValue: 3200,
        topCategories: {
          chocolates: 2,
          gummies: 1
        },
        customerSegments: {
          new: ['2'],
          regular: ['1'],
          vip: []
        }
      })
    })
  })

  describe('suggestPricing', () => {
    it('should suggest pricing based on competitor prices', () => {
      const product = { id: '1', price: 1600, cost: 800 }
      const competitorPrices = [1200, 1440, 1760]

      const suggestion = AIRecommendations.suggestPricing(product, competitorPrices)

      expect(suggestion).toMatchObject({
        currentPrice: 1600,
        suggestedPrice: expect.any(Number),
        reasoning: expect.any(Array),
        confidence: expect.any(String)
      })
      expect(suggestion.suggestedPrice).toBeGreaterThan(product.cost * 1.3)
    })

    it('should maintain minimum profit margin', () => {
      const product = { id: '1', price: 960, cost: 800 }
      const competitorPrices = [640, 720, 800]

      const suggestion = AIRecommendations.suggestPricing(product, competitorPrices)

      expect(suggestion.suggestedPrice).toBeGreaterThanOrEqual(1040) // 30% margin
    })

    it('should consider sales performance', () => {
      const product = { id: '1', price: 1600, cost: 800 }
      const salesHistory = [
        { items: [{ productId: '1', quantity: 100 }] }
      ]

      const suggestion = AIRecommendations.suggestPricing(product, [], salesHistory)

      expect(suggestion.reasoning).toContain('High sales volume suggests room for price increase')
    })
  })
})