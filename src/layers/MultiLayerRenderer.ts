import * as THREE from 'three'
import type { AnnotationLayer, Annotation } from '../types/interfaces'
import { LayerManager } from './LayerManager'

/**
 * 多层渲染器 - 处理多层标注的视觉渲染和重叠处理
 */
export class MultiLayerRenderer {
  private scene: THREE.Scene
  private layerManager: LayerManager
  private layerGroups: Map<string, THREE.Group> = new Map()
  private highlightMaterials: Map<string, THREE.Material> = new Map()
  private originalMaterials: Map<THREE.Mesh, THREE.Material | THREE.Material[]> = new Map()

  constructor(scene: THREE.Scene, layerManager: LayerManager) {
    this.scene = scene
    this.layerManager = layerManager
    
    this.setupEventHandlers()
  }

  /**
   * 设置事件处理器
   */
  private setupEventHandlers(): void {
    this.layerManager.setOnLayerUpdate((layers) => {
      this.updateLayerRendering(layers)
    })
  }

  /**
   * 更新层渲染
   */
  private updateLayerRendering(layers: AnnotationLayer[]): void {
    // 清除现有的层渲染
    this.clearAllLayerRendering()
    
    // 渲染可见层
    const visibleLayers = layers.filter(layer => layer.visible)
    visibleLayers.forEach((layer, index) => {
      this.renderLayer(layer, index)
    })
  }

  /**
   * 渲染单个层
   */
  private renderLayer(layer: AnnotationLayer, layerIndex: number): void {
    // 创建层组
    const layerGroup = new THREE.Group()
    layerGroup.name = `Layer_${layer.id}`
    this.scene.add(layerGroup)
    this.layerGroups.set(layer.id, layerGroup)

    // 获取层颜色
    const layerColor = this.getLayerColor(layer.id, layerIndex)
    
    // 渲染层中的所有标注
    layer.annotations.forEach((annotation, annotationIndex) => {
      if (annotation.visible) {
        this.renderAnnotation(annotation, layer, layerColor, layerGroup)
      }
    })
  }

  /**
   * 渲染单个标注
   */
  private renderAnnotation(
    annotation: Annotation, 
    layer: AnnotationLayer, 
    layerColor: THREE.Color,
    layerGroup: THREE.Group
  ): void {
    // 查找场景中的网格对象
    const meshes: THREE.Mesh[] = []
    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh && object.geometry && object !== layerGroup) {
        meshes.push(object)
      }
    })

    if (meshes.length === 0) {
      console.warn('场景中没有找到可标注的网格对象')
      return
    }

    // 为每个面索引创建高亮
    annotation.faces.forEach(faceIndex => {
      this.highlightFace(faceIndex, layerColor, layer.opacity, meshes, layerGroup)
    })
  }

  /**
   * 高亮单个面
   */
  private highlightFace(
    faceIndex: number,
    color: THREE.Color,
    opacity: number,
    meshes: THREE.Mesh[],
    layerGroup: THREE.Group
  ): void {
    // 找到包含该面索引的网格
    let currentFaceIndex = 0
    
    for (const mesh of meshes) {
      const geometry = mesh.geometry
      let faceCount = 0
      
      if (geometry.index) {
        faceCount = geometry.index.count / 3
      } else if (geometry.attributes.position) {
        faceCount = geometry.attributes.position.count / 3
      }
      
      if (faceIndex >= currentFaceIndex && faceIndex < currentFaceIndex + faceCount) {
        // 找到了目标网格和局部面索引
        const localFaceIndex = faceIndex - currentFaceIndex
        this.createFaceHighlight(mesh, localFaceIndex, color, opacity, layerGroup)
        return
      }
      
      currentFaceIndex += faceCount
    }
    
    console.warn(`未找到面索引 ${faceIndex} 对应的网格`)
  }

  /**
   * 创建面高亮显示
   */
  private createFaceHighlight(
    mesh: THREE.Mesh,
    localFaceIndex: number,
    color: THREE.Color,
    opacity: number,
    layerGroup: THREE.Group
  ): void {
    const geometry = mesh.geometry
    
    if (!geometry.index) {
      console.warn('不支持非索引几何体的面高亮')
      return
    }

    // 创建高亮几何体
    const highlightGeometry = new THREE.BufferGeometry()
    
    // 获取面的顶点索引
    const faceStartIndex = localFaceIndex * 3
    const indices = [
      geometry.index.getX(faceStartIndex),
      geometry.index.getX(faceStartIndex + 1),
      geometry.index.getX(faceStartIndex + 2)
    ]
    
    // 获取顶点位置
    const positions = []
    const normals = []
    
    indices.forEach(vertexIndex => {
      // 位置
      positions.push(
        geometry.attributes.position.getX(vertexIndex),
        geometry.attributes.position.getY(vertexIndex),
        geometry.attributes.position.getZ(vertexIndex)
      )
      
      // 法线（如果存在）
      if (geometry.attributes.normal) {
        normals.push(
          geometry.attributes.normal.getX(vertexIndex),
          geometry.attributes.normal.getY(vertexIndex),
          geometry.attributes.normal.getZ(vertexIndex)
        )
      }
    })
    
    // 设置几何体属性
    highlightGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    if (normals.length > 0) {
      highlightGeometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
    } else {
      highlightGeometry.computeVertexNormals()
    }
    
    // 创建高亮材质
    const highlightMaterial = new THREE.MeshBasicMaterial({
      color: color,
      transparent: true,
      opacity: opacity * 0.7, // 稍微降低透明度以避免过于突出
      side: THREE.DoubleSide,
      depthTest: false, // 确保高亮显示在最前面
      depthWrite: false
    })
    
    // 创建高亮网格
    const highlightMesh = new THREE.Mesh(highlightGeometry, highlightMaterial)
    
    // 应用原网格的变换
    highlightMesh.matrix.copy(mesh.matrix)
    highlightMesh.matrixAutoUpdate = false
    
    // 稍微向外偏移以避免z-fighting
    const offset = new THREE.Vector3(0, 0, 0.001)
    highlightMesh.position.add(offset)
    
    // 添加到层组
    layerGroup.add(highlightMesh)
  }

  /**
   * 获取层颜色
   */
  private getLayerColor(layerId: string, layerIndex: number): THREE.Color {
    // 预定义的颜色调色板
    const colorPalette = [
      0xe74c3c, // 红色
      0x3498db, // 蓝色
      0x2ecc71, // 绿色
      0xf39c12, // 橙色
      0x9b59b6, // 紫色
      0x1abc9c, // 青色
      0x34495e, // 深灰色
      0xe67e22  // 深橙色
    ]
    
    // 基于层索引选择颜色，如果超出调色板则基于ID生成
    if (layerIndex < colorPalette.length) {
      return new THREE.Color(colorPalette[layerIndex])
    }
    
    // 基于层ID生成一致的颜色
    let hash = 0
    for (let i = 0; i < layerId.length; i++) {
      hash = layerId.charCodeAt(i) + ((hash << 5) - hash)
    }
    
    const colorIndex = Math.abs(hash) % colorPalette.length
    return new THREE.Color(colorPalette[colorIndex])
  }

  /**
   * 清除所有层渲染
   */
  private clearAllLayerRendering(): void {
    // 移除所有层组
    this.layerGroups.forEach((group, layerId) => {
      this.scene.remove(group)
      
      // 清理几何体和材质
      group.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          if (object.geometry) {
            object.geometry.dispose()
          }
          if (object.material) {
            if (Array.isArray(object.material)) {
              object.material.forEach(material => material.dispose())
            } else {
              object.material.dispose()
            }
          }
        }
      })
    })
    
    this.layerGroups.clear()
    this.highlightMaterials.clear()
  }

  /**
   * 更新层透明度
   */
  updateLayerOpacity(layerId: string, opacity: number): void {
    const layerGroup = this.layerGroups.get(layerId)
    if (layerGroup) {
      layerGroup.traverse((object) => {
        if (object instanceof THREE.Mesh && object.material) {
          if (Array.isArray(object.material)) {
            object.material.forEach(material => {
              if (material.transparent) {
                material.opacity = opacity * 0.7
                material.needsUpdate = true
              }
            })
          } else if (object.material.transparent) {
            object.material.opacity = opacity * 0.7
            object.material.needsUpdate = true
          }
        }
      })
    }
  }

  /**
   * 切换层可见性
   */
  toggleLayerVisibility(layerId: string, visible: boolean): void {
    const layerGroup = this.layerGroups.get(layerId)
    if (layerGroup) {
      layerGroup.visible = visible
    }
  }

  /**
   * 获取层渲染统计信息
   */
  getRenderingStats(): { 
    totalLayers: number
    visibleLayers: number
    totalHighlights: number 
  } {
    let totalHighlights = 0
    let visibleLayers = 0
    
    this.layerGroups.forEach(group => {
      if (group.visible) {
        visibleLayers++
      }
      
      group.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          totalHighlights++
        }
      })
    })
    
    return {
      totalLayers: this.layerGroups.size,
      visibleLayers,
      totalHighlights
    }
  }

  /**
   * 处理重叠标注的视觉区分
   */
  private handleOverlappingAnnotations(): void {
    // 检测重叠的面索引
    const faceLayerMap = new Map<number, string[]>()
    
    this.layerManager.getVisibleLayers().forEach(layer => {
      layer.annotations.forEach(annotation => {
        annotation.faces.forEach(faceIndex => {
          if (!faceLayerMap.has(faceIndex)) {
            faceLayerMap.set(faceIndex, [])
          }
          faceLayerMap.get(faceIndex)!.push(layer.id)
        })
      })
    })
    
    // 为重叠区域应用特殊渲染
    faceLayerMap.forEach((layerIds, faceIndex) => {
      if (layerIds.length > 1) {
        // 有重叠，应用条纹或渐变效果
        this.applyOverlapEffect(faceIndex, layerIds)
      }
    })
  }

  /**
   * 应用重叠效果
   */
  private applyOverlapEffect(faceIndex: number, layerIds: string[]): void {
    // 为重叠区域创建条纹材质或混合颜色
    const colors = layerIds.map((layerId, index) => 
      this.getLayerColor(layerId, index)
    )
    
    // 这里可以实现更复杂的重叠视觉效果
    // 例如：条纹、渐变、边框等
    console.log(`面 ${faceIndex} 有 ${layerIds.length} 层重叠:`, layerIds)
  }

  /**
   * 销毁渲染器，释放资源
   */
  dispose(): void {
    this.clearAllLayerRendering()
  }
}