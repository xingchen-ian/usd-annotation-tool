/**
 * API客户端测试
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { APIClient, APIError } from './client'

// Mock fetch for testing
global.fetch = vi.fn()

describe('APIClient', () => {
  let client: APIClient
  const mockFetch = fetch as any

  beforeEach(() => {
    client = new APIClient('/api')
    mockFetch.mockClear()
  })

  describe('createAnnotation', () => {
    it('should create annotation successfully', async () => {
      const mockResponse = {
        id: 'test-id',
        layer_id: 'test-layer',
        timestamp: '2026-01-11T10:30:00Z'
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response)

      const request = {
        label: 'balcony',
        faces: [1, 2, 3],
        author: 'test_user',
        model_id: 'sanlin_street'
      }

      const result = await client.createAnnotation(request)

      expect(mockFetch).toHaveBeenCalledWith('/api/annotations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      })
      expect(result).toEqual(mockResponse)
    })

    it('should handle API errors', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 422,
        statusText: 'Unprocessable Entity',
        json: async () => ({ detail: '数据验证失败' }),
      } as Response)

      const request = {
        label: '',
        faces: [],
        author: '',
        model_id: ''
      }

      await expect(client.createAnnotation(request)).rejects.toThrow(APIError)
    })
  })

  describe('getModelInfo', () => {
    it('should get model info successfully', async () => {
      const mockResponse = {
        id: 'sanlin_street',
        name: '三林老街',
        format: 'gltf',
        face_count: 50000,
        bounding_box: {
          min: { x: -100, y: -50, z: -100 },
          max: { x: 100, y: 50, z: 100 }
        },
        usd_stage_url: '/usd/stages/sanlin_street.usda'
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response)

      const result = await client.getModelInfo('sanlin_street')

      expect(mockFetch).toHaveBeenCalledWith('/api/models/sanlin_street', {
        headers: {
          'Content-Type': 'application/json',
        },
      })
      expect(result).toEqual(mockResponse)
    })

    it('should handle 404 errors', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: 'Not Found',
        json: async () => ({ detail: '模型未找到' }),
      } as Response)

      await expect(client.getModelInfo('nonexistent')).rejects.toThrow(APIError)
    })
  })

  describe('retry mechanism', () => {
    it('should retry on network errors', async () => {
      const client = new APIClient('/api', {
        maxRetries: 2,
        retryDelay: 10,
        retryMultiplier: 1
      })

      // First call fails with network error
      mockFetch
        .mockRejectedValueOnce(new TypeError('Network error'))
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ status: 'healthy' }),
        } as Response)

      const result = await client.healthCheck()

      expect(mockFetch).toHaveBeenCalledTimes(2)
      expect(result).toEqual({ status: 'healthy' })
    })

    it('should retry on 500 errors', async () => {
      const client = new APIClient('/api', {
        maxRetries: 2,
        retryDelay: 10,
        retryMultiplier: 1
      })

      // First call returns 500 error
      mockFetch
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          statusText: 'Internal Server Error',
          json: async () => ({ detail: '服务器错误' }),
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ status: 'healthy' }),
        } as Response)

      const result = await client.healthCheck()

      expect(mockFetch).toHaveBeenCalledTimes(2)
      expect(result).toEqual({ status: 'healthy' })
    })

    it('should not retry on 400 errors', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        statusText: 'Bad Request',
        json: async () => ({ detail: '请求参数错误' }),
      } as Response)

      await expect(client.healthCheck()).rejects.toThrow(APIError)
      expect(mockFetch).toHaveBeenCalledTimes(1)
    })
  })
})