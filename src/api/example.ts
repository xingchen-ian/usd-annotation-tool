/**
 * API客户端使用示例
 */

import { APIClient, APIError } from './client'

// 创建API客户端实例
const apiClient = new APIClient('/api', {
  maxRetries: 3,
  retryDelay: 1000,
  retryMultiplier: 2
})

/**
 * 示例：创建标注的完整流程
 */
export async function createAnnotationExample() {
  try {
    // 1. 获取模型信息
    console.log('获取模型信息...')
    const modelInfo = await apiClient.getModelInfo('sanlin_street')
    console.log('模型信息:', modelInfo)

    // 2. 创建标注
    console.log('创建标注...')
    const annotationRequest = {
      label: 'balcony',
      faces: [102, 103, 104, 220, 221],
      author: 'researcher_001',
      note: 'Second-floor semi-public space',
      model_id: 'sanlin_street'
    }

    const annotationResponse = await apiClient.createAnnotation(annotationRequest)
    console.log('标注创建成功:', annotationResponse)

    // 3. 获取所有标注
    console.log('获取所有标注...')
    const annotations = await apiClient.getAnnotations('sanlin_street')
    console.log('标注列表:', annotations)

    // 4. 获取层信息
    console.log('获取层信息...')
    const layerInfo = await apiClient.getLayerInfo(annotationResponse.layer_id)
    console.log('层信息:', layerInfo)

    return {
      success: true,
      annotationId: annotationResponse.id,
      layerId: annotationResponse.layer_id
    }

  } catch (error) {
    if (error instanceof APIError) {
      console.error('API错误:', error.message, '状态码:', error.status)
      
      // 根据错误类型提供用户友好的反馈
      switch (error.status) {
        case 422:
          console.error('请检查输入数据的格式和完整性')
          break
        case 404:
          console.error('请确认模型ID是否正确')
          break
        case 500:
          console.error('服务器暂时不可用，请稍后重试')
          break
        default:
          console.error('发生未知错误，请联系技术支持')
      }
    } else {
      console.error('未知错误:', error)
    }

    return {
      success: false,
      error: error instanceof Error ? error.message : '未知错误'
    }
  }
}

/**
 * 示例：健康检查
 */
export async function healthCheckExample() {
  try {
    const health = await apiClient.healthCheck()
    console.log('服务状态:', health)
    return health.status === 'healthy'
  } catch (error) {
    console.error('健康检查失败:', error)
    return false
  }
}

/**
 * 示例：批量操作
 */
export async function batchAnnotationExample() {
  const annotations = [
    { label: 'window', faces: [10, 11, 12], author: 'user1', model_id: 'sanlin_street' },
    { label: 'door', faces: [20, 21, 22], author: 'user1', model_id: 'sanlin_street' },
    { label: 'roof', faces: [30, 31, 32], author: 'user1', model_id: 'sanlin_street' }
  ]

  const results = []

  for (const annotation of annotations) {
    try {
      const result = await apiClient.createAnnotation(annotation)
      results.push({ success: true, result })
      console.log(`标注 "${annotation.label}" 创建成功`)
    } catch (error) {
      results.push({ success: false, error: error instanceof Error ? error.message : '未知错误' })
      console.error(`标注 "${annotation.label}" 创建失败:`, error)
    }
  }

  return results
}