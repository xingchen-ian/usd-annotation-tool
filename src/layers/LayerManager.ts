import type { AnnotationLayer, LayerInfo, Annotation } from '../types/interfaces'
import { APIClient } from '../api/client'

/**
 * 层管理器 - 处理多层标注的显示和管理
 */
export class LayerManager {
  private layers: Map<string, AnnotationLayer> = new Map()
  private apiClient: APIClient
  private onLayerUpdate: (layers: AnnotationLayer[]) => void = () => {}

  constructor(apiClient: APIClient) {
    this.apiClient = apiClient
  }

  /**
   * 设置层更新回调
   */
  setOnLayerUpdate(callback: (layers: AnnotationLayer[]) => void): void {
    this.onLayerUpdate = callback
  }

  /**
   * 添加新层
   */
  addLayer(layer: AnnotationLayer): void {
    this.layers.set(layer.id, layer)
    this.notifyUpdate()
  }

  /**
   * 移除层
   */
  removeLayer(layerId: string): void {
    this.layers.delete(layerId)
    this.notifyUpdate()
  }

  /**
   * 获取所有层
   */
  getAllLayers(): AnnotationLayer[] {
    return Array.from(this.layers.values())
  }

  /**
   * 获取可见层
   */
  getVisibleLayers(): AnnotationLayer[] {
    return this.getAllLayers().filter(layer => layer.visible)
  }

  /**
   * 获取特定层
   */
  getLayer(layerId: string): AnnotationLayer | undefined {
    return this.layers.get(layerId)
  }

  /**
   * 切换层可见性
   */
  toggleLayerVisibility(layerId: string): void {
    const layer = this.layers.get(layerId)
    if (layer) {
      layer.visible = !layer.visible
      this.notifyUpdate()
    }
  }

  /**
   * 设置层透明度
   */
  setLayerOpacity(layerId: string, opacity: number): void {
    const layer = this.layers.get(layerId)
    if (layer) {
      layer.opacity = Math.max(0, Math.min(1, opacity))
      this.notifyUpdate()
    }
  }

  /**
   * 从API加载层数据
   */
  async loadLayersFromAPI(modelId: string): Promise<void> {
    try {
      const response = await this.apiClient.getAnnotations(modelId)
      
      // 清除现有层
      this.layers.clear()
      
      // 按层组织标注
      const layerMap = new Map<string, Annotation[]>()
      
      response.annotations.forEach(annotation => {
        // 假设标注包含layerId信息，如果没有则使用作者作为层ID
        const layerId = (annotation as any).layerId || `layer_${annotation.author}`
        
        if (!layerMap.has(layerId)) {
          layerMap.set(layerId, [])
        }
        layerMap.get(layerId)!.push(annotation)
      })
      
      // 创建层对象
      layerMap.forEach((annotations, layerId) => {
        if (annotations.length > 0) {
          const firstAnnotation = annotations[0]
          const layer: AnnotationLayer = {
            id: layerId,
            author: firstAnnotation.author,
            timestamp: firstAnnotation.timestamp,
            annotations: annotations,
            visible: true,
            opacity: 1.0
          }
          this.layers.set(layerId, layer)
        }
      })
      
      // 处理层信息
      response.layers?.forEach(layerInfo => {
        const layer = this.layers.get(layerInfo.id)
        if (layer) {
          layer.visible = layerInfo.visible
        }
      })
      
      this.notifyUpdate()
      
    } catch (error) {
      console.error('加载层数据失败:', error)
      throw error
    }
  }

  /**
   * 获取所有可见标注
   */
  getVisibleAnnotations(): Annotation[] {
    const visibleAnnotations: Annotation[] = []
    
    this.getVisibleLayers().forEach(layer => {
      layer.annotations.forEach(annotation => {
        if (annotation.visible) {
          // 添加层信息到标注
          const annotationWithLayer = {
            ...annotation,
            layerId: layer.id,
            layerOpacity: layer.opacity
          }
          visibleAnnotations.push(annotationWithLayer)
        }
      })
    })
    
    return visibleAnnotations
  }

  /**
   * 获取层统计信息
   */
  getLayerStats(): { totalLayers: number; visibleLayers: number; totalAnnotations: number } {
    const totalLayers = this.layers.size
    const visibleLayers = this.getVisibleLayers().length
    const totalAnnotations = this.getAllLayers().reduce(
      (sum, layer) => sum + layer.annotations.length, 
      0
    )
    
    return { totalLayers, visibleLayers, totalAnnotations }
  }

  /**
   * 通知层更新
   */
  private notifyUpdate(): void {
    this.onLayerUpdate(this.getAllLayers())
  }

  /**
   * 清除所有层
   */
  clear(): void {
    this.layers.clear()
    this.notifyUpdate()
  }
}