import type {
  CreateAnnotationRequest,
  CreateAnnotationResponse,
  GetAnnotationsResponse,
  ModelInfo
} from '../types/interfaces'

/**
 * API错误类
 */
export class APIError extends Error {
  constructor(
    message: string,
    public status?: number,
    public response?: Response
  ) {
    super(message)
    this.name = 'APIError'
  }
}

/**
 * 重试配置接口
 */
interface RetryConfig {
  maxRetries: number
  retryDelay: number
  retryMultiplier: number
}

/**
 * API客户端 - 处理与后端的通信
 */
export class APIClient {
  private baseUrl: string
  private retryConfig: RetryConfig

  constructor(
    baseUrl: string = '/api',
    retryConfig: RetryConfig = {
      maxRetries: 3,
      retryDelay: 1000,
      retryMultiplier: 2
    }
  ) {
    this.baseUrl = baseUrl
    this.retryConfig = retryConfig
  }

  /**
   * 带重试机制的HTTP请求
   */
  private async fetchWithRetry(
    url: string,
    options: RequestInit = {},
    attempt: number = 1
  ): Promise<Response> {
    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      })

      // 检查HTTP状态码
      if (!response.ok) {
        await this.handleHTTPError(response)
      }

      return response
    } catch (error) {
      // 网络错误或其他异常
      if (attempt < this.retryConfig.maxRetries && this.shouldRetry(error)) {
        const delay = this.retryConfig.retryDelay * Math.pow(this.retryConfig.retryMultiplier, attempt - 1)
        console.warn(`API请求失败，${delay}ms后重试 (${attempt}/${this.retryConfig.maxRetries}):`, error)
        
        await this.sleep(delay)
        return this.fetchWithRetry(url, options, attempt + 1)
      }

      throw error
    }
  }

  /**
   * 处理HTTP错误响应
   */
  private async handleHTTPError(response: Response): Promise<never> {
    let errorMessage = `HTTP ${response.status}: ${response.statusText}`
    
    try {
      const errorData = await response.json()
      if (errorData.detail) {
        errorMessage = errorData.detail
      }
    } catch {
      // 如果响应不是JSON格式，使用默认错误消息
    }

    // 根据状态码提供更具体的错误信息
    switch (response.status) {
      case 400:
        throw new APIError(`请求参数错误: ${errorMessage}`, response.status, response)
      case 404:
        throw new APIError(`资源未找到: ${errorMessage}`, response.status, response)
      case 413:
        throw new APIError('文件过大，请使用较小的文件', response.status, response)
      case 422:
        throw new APIError(`数据验证失败: ${errorMessage}`, response.status, response)
      case 500:
        throw new APIError('服务器内部错误，请稍后重试', response.status, response)
      case 503:
        throw new APIError('服务暂时不可用，请稍后重试', response.status, response)
      default:
        throw new APIError(errorMessage, response.status, response)
    }
  }

  /**
   * 判断是否应该重试
   */
  private shouldRetry(error: any): boolean {
    // 网络错误或5xx服务器错误应该重试
    if (error instanceof TypeError && error.message.includes('fetch')) {
      return true // 网络连接错误
    }
    
    if (error instanceof APIError) {
      // 5xx服务器错误或503服务不可用时重试
      return error.status ? error.status >= 500 : false
    }

    return false
  }

  /**
   * 延迟函数
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
  /**
   * 创建新标注
   */
  async createAnnotation(request: CreateAnnotationRequest): Promise<CreateAnnotationResponse> {
    try {
      const response = await this.fetchWithRetry(`${this.baseUrl}/annotations`, {
        method: 'POST',
        body: JSON.stringify(request),
      })

      return await response.json()
    } catch (error) {
      if (error instanceof APIError) {
        throw error
      }
      throw new APIError(`创建标注失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  /**
   * 获取模型的所有标注
   */
  async getAnnotations(modelId: string): Promise<GetAnnotationsResponse> {
    try {
      const response = await this.fetchWithRetry(`${this.baseUrl}/annotations/${encodeURIComponent(modelId)}`)
      return await response.json()
    } catch (error) {
      if (error instanceof APIError) {
        throw error
      }
      throw new APIError(`获取标注失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  /**
   * 获取模型信息
   */
  async getModelInfo(modelId: string): Promise<ModelInfo> {
    try {
      const response = await this.fetchWithRetry(`${this.baseUrl}/models/${encodeURIComponent(modelId)}`)
      return await response.json()
    } catch (error) {
      if (error instanceof APIError) {
        throw error
      }
      throw new APIError(`获取模型信息失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  /**
   * 获取层信息
   */
  async getLayerInfo(layerId: string): Promise<any> {
    try {
      const response = await this.fetchWithRetry(`${this.baseUrl}/layers/${encodeURIComponent(layerId)}`)
      return await response.json()
    } catch (error) {
      if (error instanceof APIError) {
        throw error
      }
      throw new APIError(`获取层信息失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  /**
   * 查询层
   */
  async queryLayers(criteria: {
    author?: string
    startTime?: string
    endTime?: string
    sessionId?: string
    minAnnotations?: number
    maxAnnotations?: number
    visible?: boolean
  }): Promise<any[]> {
    try {
      const params = new URLSearchParams()
      
      if (criteria.author) params.append('author', criteria.author)
      if (criteria.startTime) params.append('start_time', criteria.startTime)
      if (criteria.endTime) params.append('end_time', criteria.endTime)
      if (criteria.sessionId) params.append('session_id', criteria.sessionId)
      if (criteria.minAnnotations !== undefined) params.append('min_annotations', criteria.minAnnotations.toString())
      if (criteria.maxAnnotations !== undefined) params.append('max_annotations', criteria.maxAnnotations.toString())
      if (criteria.visible !== undefined) params.append('visible', criteria.visible.toString())
      
      const url = `${this.baseUrl}/layers${params.toString() ? '?' + params.toString() : ''}`
      const response = await this.fetchWithRetry(url)
      return await response.json()
    } catch (error) {
      if (error instanceof APIError) {
        throw error
      }
      throw new APIError(`查询层失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  /**
   * 验证层独立性
   */
  async validateLayerIndependence(layerIds: string[]): Promise<{
    is_independent: boolean
    conflicts: any[]
    warnings: any[]
  }> {
    try {
      const response = await this.fetchWithRetry(`${this.baseUrl}/layers/validate-independence`, {
        method: 'POST',
        body: JSON.stringify(layerIds),
      })
      return await response.json()
    } catch (error) {
      if (error instanceof APIError) {
        throw error
      }
      throw new APIError(`验证层独立性失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  /**
   * 更新层可见性
   */
  async updateLayerVisibility(layerId: string, visible: boolean): Promise<{ success: boolean; message: string }> {
    try {
      const response = await this.fetchWithRetry(`${this.baseUrl}/layers/${encodeURIComponent(layerId)}/visibility`, {
        method: 'PUT',
        body: JSON.stringify(visible),
      })
      return await response.json()
    } catch (error) {
      if (error instanceof APIError) {
        throw error
      }
      throw new APIError(`更新层可见性失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  /**
   * 获取所有层元数据
   */
  async getAllLayersMetadata(): Promise<Record<string, any>> {
    try {
      const response = await this.fetchWithRetry(`${this.baseUrl}/layers/metadata/all`)
      return await response.json()
    } catch (error) {
      if (error instanceof APIError) {
        throw error
      }
      throw new APIError(`获取层元数据失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  /**
   * 合并层
   */
  async mergeLayers(layerIds: string[]): Promise<{ success: boolean; merged_layer_id: string; message: string }> {
    try {
      const response = await this.fetchWithRetry(`${this.baseUrl}/layers/merge`, {
        method: 'POST',
        body: JSON.stringify(layerIds),
      })
      return await response.json()
    } catch (error) {
      if (error instanceof APIError) {
        throw error
      }
      throw new APIError(`合并层失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  /**
   * 删除层
   */
  async deleteLayer(layerId: string): Promise<{ success: boolean; message: string }> {
    try {
      const response = await this.fetchWithRetry(`${this.baseUrl}/layers/${encodeURIComponent(layerId)}`, {
        method: 'DELETE',
      })
      return await response.json()
    } catch (error) {
      if (error instanceof APIError) {
        throw error
      }
      throw new APIError(`删除层失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  /**
   * 健康检查
   */
  async healthCheck(): Promise<{ status: string; service: string }> {
    try {
      const response = await this.fetchWithRetry(`${this.baseUrl}/health`)
      return await response.json()
    } catch (error) {
      if (error instanceof APIError) {
        throw error
      }
      throw new APIError(`健康检查失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  /**
   * 通用GET请求
   */
  async get(endpoint: string): Promise<{ data: any }> {
    try {
      const response = await this.fetchWithRetry(`${this.baseUrl}${endpoint}`)
      const data = await response.json()
      return { data }
    } catch (error) {
      if (error instanceof APIError) {
        throw error
      }
      throw new APIError(`GET请求失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  /**
   * 通用POST请求
   */
  async post(endpoint: string, data?: any): Promise<{ data: any }> {
    try {
      const response = await this.fetchWithRetry(`${this.baseUrl}${endpoint}`, {
        method: 'POST',
        body: data ? JSON.stringify(data) : undefined,
      })
      const responseData = await response.json()
      return { data: responseData }
    } catch (error) {
      if (error instanceof APIError) {
        throw error
      }
      throw new APIError(`POST请求失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  /**
   * 通用PUT请求
   */
  async put(endpoint: string, data?: any): Promise<{ data: any }> {
    try {
      const response = await this.fetchWithRetry(`${this.baseUrl}${endpoint}`, {
        method: 'PUT',
        body: data ? JSON.stringify(data) : undefined,
      })
      const responseData = await response.json()
      return { data: responseData }
    } catch (error) {
      if (error instanceof APIError) {
        throw error
      }
      throw new APIError(`PUT请求失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  /**
   * 通用DELETE请求
   */
  async delete(endpoint: string): Promise<{ data: any }> {
    try {
      const response = await this.fetchWithRetry(`${this.baseUrl}${endpoint}`, {
        method: 'DELETE',
      })
      const responseData = await response.json()
      return { data: responseData }
    } catch (error) {
      if (error instanceof APIError) {
        throw error
      }
      throw new APIError(`DELETE请求失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }
}