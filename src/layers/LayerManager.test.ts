import { LayerManager } from './LayerManager'
import { APIClient } from '../api/client'
import type { AnnotationLayer } from '../types/interfaces'

// Mock API Client
class MockAPIClient extends APIClient {
  async getAnnotations(modelId: string) {
    return {
      annotations: [
        {
          id: 'ann_001',
          label: '测试标注',
          faces: [1, 2, 3],
          author: '测试用户',
          timestamp: new Date().toISOString(),
          visible: true
        }
      ],
      layers: [
        {
          id: 'layer_001',
          author: '测试用户',
          timestamp: new Date().toISOString(),
          annotation_count: 1,
          visible: true
        }
      ]
    }
  }
}

describe('LayerManager', () => {
  let layerManager: LayerManager
  let mockAPIClient: MockAPIClient

  beforeEach(() => {
    mockAPIClient = new MockAPIClient()
    layerManager = new LayerManager(mockAPIClient)
  })

  test('应该能够添加新层', () => {
    const testLayer: AnnotationLayer = {
      id: 'test_layer_001',
      author: '测试用户',
      timestamp: new Date().toISOString(),
      annotations: [],
      visible: true,
      opacity: 1.0
    }

    layerManager.addLayer(testLayer)
    
    const layers = layerManager.getAllLayers()
    expect(layers).toHaveLength(1)
    expect(layers[0].id).toBe('test_layer_001')
  })

  test('应该能够切换层可见性', () => {
    const testLayer: AnnotationLayer = {
      id: 'test_layer_001',
      author: '测试用户',
      timestamp: new Date().toISOString(),
      annotations: [],
      visible: true,
      opacity: 1.0
    }

    layerManager.addLayer(testLayer)
    layerManager.toggleLayerVisibility('test_layer_001')
    
    const layer = layerManager.getLayer('test_layer_001')
    expect(layer?.visible).toBe(false)
  })

  test('应该能够设置层透明度', () => {
    const testLayer: AnnotationLayer = {
      id: 'test_layer_001',
      author: '测试用户',
      timestamp: new Date().toISOString(),
      annotations: [],
      visible: true,
      opacity: 1.0
    }

    layerManager.addLayer(testLayer)
    layerManager.setLayerOpacity('test_layer_001', 0.5)
    
    const layer = layerManager.getLayer('test_layer_001')
    expect(layer?.opacity).toBe(0.5)
  })

  test('应该能够获取可见层', () => {
    const layer1: AnnotationLayer = {
      id: 'layer_001',
      author: '用户1',
      timestamp: new Date().toISOString(),
      annotations: [],
      visible: true,
      opacity: 1.0
    }

    const layer2: AnnotationLayer = {
      id: 'layer_002',
      author: '用户2',
      timestamp: new Date().toISOString(),
      annotations: [],
      visible: false,
      opacity: 1.0
    }

    layerManager.addLayer(layer1)
    layerManager.addLayer(layer2)
    
    const visibleLayers = layerManager.getVisibleLayers()
    expect(visibleLayers).toHaveLength(1)
    expect(visibleLayers[0].id).toBe('layer_001')
  })

  test('应该能够获取层统计信息', () => {
    const layer1: AnnotationLayer = {
      id: 'layer_001',
      author: '用户1',
      timestamp: new Date().toISOString(),
      annotations: [
        {
          id: 'ann_001',
          label: '标注1',
          faces: [1, 2, 3],
          author: '用户1',
          timestamp: new Date().toISOString(),
          visible: true
        }
      ],
      visible: true,
      opacity: 1.0
    }

    const layer2: AnnotationLayer = {
      id: 'layer_002',
      author: '用户2',
      timestamp: new Date().toISOString(),
      annotations: [
        {
          id: 'ann_002',
          label: '标注2',
          faces: [4, 5, 6],
          author: '用户2',
          timestamp: new Date().toISOString(),
          visible: true
        }
      ],
      visible: false,
      opacity: 1.0
    }

    layerManager.addLayer(layer1)
    layerManager.addLayer(layer2)
    
    const stats = layerManager.getLayerStats()
    expect(stats.totalLayers).toBe(2)
    expect(stats.visibleLayers).toBe(1)
    expect(stats.totalAnnotations).toBe(2)
  })
})