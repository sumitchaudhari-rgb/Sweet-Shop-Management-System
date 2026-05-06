import { Database } from '../../lib/database'
import fs from 'fs'

// Mock fs module
jest.mock('fs')

describe('Database', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    // Mock fs.existsSync to return true for data directory
    fs.existsSync.mockReturnValue(true)
  })

  describe('read', () => {
    it('should read and parse JSON data', () => {
      const mockData = [{ id: '1', name: 'Test Product' }]
      fs.readFileSync.mockReturnValue(JSON.stringify(mockData))

      const result = Database.read('products')

      expect(result).toEqual(mockData)
      expect(fs.readFileSync).toHaveBeenCalledWith(
        expect.stringContaining('products.json'),
        'utf8'
      )
    })

    it('should return initial data on error', () => {
      fs.readFileSync.mockImplementation(() => {
        throw new Error('File not found')
      })

      const result = Database.read('products')

      expect(Array.isArray(result)).toBe(true)
      expect(result.length).toBeGreaterThan(0)
    })
  })

  describe('write', () => {
    it('should write data to file', () => {
      const testData = [{ id: '1', name: 'Test' }]
      fs.writeFileSync.mockReturnValue(true)

      const result = Database.write('products', testData)

      expect(result).toBe(true)
      expect(fs.writeFileSync).toHaveBeenCalledWith(
        expect.stringContaining('products.json'),
        JSON.stringify(testData, null, 2)
      )
    })

    it('should return false on error', () => {
      fs.writeFileSync.mockImplementation(() => {
        throw new Error('Write error')
      })

      const result = Database.write('products', [])

      expect(result).toBe(false)
    })
  })

  describe('create', () => {
    it('should create new item with ID and timestamps', () => {
      const existingData = []
      const newItem = { name: 'New Product', price: 10 }
      
      fs.readFileSync.mockReturnValue(JSON.stringify(existingData))
      fs.writeFileSync.mockReturnValue(true)

      const result = Database.create('products', newItem)

      expect(result).toMatchObject({
        name: 'New Product',
        price: 10,
        id: expect.any(String),
        createdAt: expect.any(String),
        updatedAt: expect.any(String)
      })
    })
  })

  describe('update', () => {
    it('should update existing item', () => {
      const existingData = [
        { id: '1', name: 'Old Name', price: 10, createdAt: '2023-01-01' }
      ]
      const updates = { name: 'New Name', price: 15 }
      
      fs.readFileSync.mockReturnValue(JSON.stringify(existingData))
      fs.writeFileSync.mockReturnValue(true)

      const result = Database.update('products', '1', updates)

      expect(result).toMatchObject({
        id: '1',
        name: 'New Name',
        price: 15,
        createdAt: '2023-01-01',
        updatedAt: expect.any(String)
      })
    })

    it('should return null for non-existent item', () => {
      fs.readFileSync.mockReturnValue(JSON.stringify([]))

      const result = Database.update('products', 'nonexistent', {})

      expect(result).toBeNull()
    })
  })

  describe('delete', () => {
    it('should delete existing item', () => {
      const existingData = [
        { id: '1', name: 'Product 1' },
        { id: '2', name: 'Product 2' }
      ]
      
      fs.readFileSync.mockReturnValue(JSON.stringify(existingData))
      fs.writeFileSync.mockReturnValue(true)

      const result = Database.delete('products', '1')

      expect(result).toBe(true)
      expect(fs.writeFileSync).toHaveBeenCalledWith(
        expect.stringContaining('products.json'),
        JSON.stringify([{ id: '2', name: 'Product 2' }], null, 2)
      )
    })

    it('should return false for non-existent item', () => {
      fs.readFileSync.mockReturnValue(JSON.stringify([]))

      const result = Database.delete('products', 'nonexistent')

      expect(result).toBe(false)
    })
  })

  describe('findById', () => {
    it('should find item by ID', () => {
      const testData = [
        { id: '1', name: 'Product 1' },
        { id: '2', name: 'Product 2' }
      ]
      
      fs.readFileSync.mockReturnValue(JSON.stringify(testData))

      const result = Database.findById('products', '2')

      expect(result).toEqual({ id: '2', name: 'Product 2' })
    })

    it('should return undefined for non-existent ID', () => {
      fs.readFileSync.mockReturnValue(JSON.stringify([]))

      const result = Database.findById('products', 'nonexistent')

      expect(result).toBeUndefined()
    })
  })

  describe('findBy', () => {
    it('should find items by criteria', () => {
      const testData = [
        { id: '1', name: 'Product 1', category: 'chocolates' },
        { id: '2', name: 'Product 2', category: 'gummies' },
        { id: '3', name: 'Product 3', category: 'chocolates' }
      ]
      
      fs.readFileSync.mockReturnValue(JSON.stringify(testData))

      const result = Database.findBy('products', { category: 'chocolates' })

      expect(result).toHaveLength(2)
      expect(result[0]).toEqual({ id: '1', name: 'Product 1', category: 'chocolates' })
      expect(result[1]).toEqual({ id: '3', name: 'Product 3', category: 'chocolates' })
    })
  })
})