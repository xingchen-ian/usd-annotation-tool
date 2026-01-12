import * as THREE from 'three'
import { MeshSelector as IMeshSelector, BoundingBox } from '../types/interfaces'

/**
 * 网格选择器 - 管理面选择状态和操作
 * 负责维护选中面索引的数组和相关操作
 */
export class MeshSelector implements IMeshSelector {
  private _selectedFaces: number[] = []
  private model: THREE.Group | null = null
  private highlightMaterial: THREE.MeshBasicMaterial
  private originalMaterials: Map<THREE.Mesh, THREE.Material | THREE.Material[]> = new Map()
  private highlightedMeshes: Set<THREE.Mesh> = new Set()

  constructor() {
    // 创建高亮材质
    this.highlightMaterial = new THREE.MeshBasicMaterial({
      color: 0xff6b35, // 橙色高亮
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide
    })
  }

  /**
   * 获取当前选中的面索引数组
   */
  get selectedFaces(): number[] {
    return [...this._selectedFaces]
  }

  /**
   * 设置当前模型引用
   */
  setModel(model: THREE.Group | null): void {
    this.clearSelection()
    this.model = model
  }

  /**
   * 添加面到选择集合
   */
  addFace(index: number): void {
    if (index < 0) {
      console.warn(`无效的面索引: ${index}`)
      return
    }

    if (!this._selectedFaces.includes(index)) {
      this._selectedFaces.push(index)
      this._selectedFaces.sort((a, b) => a - b)
      this.updateHighlight()
      console.log(`添加面索引 ${index}，当前选中: [${this._selectedFaces.join(', ')}]`)
    }
  }

  /**
   * 从选择集合中移除面
   */
  removeFace(index: number): void {
    const indexPos = this._selectedFaces.indexOf(index)
    if (indexPos !== -1) {
      this._selectedFaces.splice(indexPos, 1)
      this.updateHighlight()
      console.log(`移除面索引 ${index}，当前选中: [${this._selectedFaces.join(', ')}]`)
    }
  }

  /**
   * 清除所有选择
   */
  clearSelection(): void {
    const previousCount = this._selectedFaces.length
    this._selectedFaces = []
    this.clearHighlight()
    
    if (previousCount > 0) {
      console.log(`已清除 ${previousCount} 个选中的面`)
    }
  }

  /**
   * 切换面的选择状态
   */
  toggleFace(index: number): void {
    if (this._selectedFaces.includes(index)) {
      this.removeFace(index)
    } else {
      this.addFace(index)
    }
  }

  /**
   * 获取选择区域的边界框
   */
  getSelectionBounds(): BoundingBox {
    if (!this.model || this._selectedFaces.length === 0) {
      return {
        min: { x: 0, y: 0, z: 0 },
        max: { x: 0, y: 0, z: 0 }
      }
    }

    // 计算选中面的边界框
    const box = new THREE.Box3()
    let hasGeometry = false

    this.model.traverse((child) => {
      if (child instanceof THREE.Mesh && child.geometry) {
        // 这里简化处理，实际项目中需要根据具体面索引计算精确边界
        // 当前版本使用整个网格的边界框作为近似
        if (this._selectedFaces.length > 0) {
          const meshBox = new THREE.Box3().setFromObject(child)
          if (hasGeometry) {
            box.union(meshBox)
          } else {
            box.copy(meshBox)
            hasGeometry = true
          }
        }
      }
    })

    if (!hasGeometry) {
      return {
        min: { x: 0, y: 0, z: 0 },
        max: { x: 0, y: 0, z: 0 }
      }
    }

    const min = box.min
    const max = box.max

    return {
      min: { x: min.x, y: min.y, z: min.z },
      max: { x: max.x, y: max.y, z: max.z }
    }
  }

  /**
   * 更新高亮显示
   */
  private updateHighlight(): void {
    if (!this.model) return

    // 先清除之前的高亮
    this.clearHighlight()

    if (this._selectedFaces.length === 0) return

    // 应用新的高亮
    this.model.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        // 简化版本：如果有选中的面，就高亮整个网格
        // 实际项目中需要更精确的面级别高亮
        if (this._selectedFaces.length > 0) {
          this.applyHighlightToMesh(child)
        }
      }
    })
  }

  /**
   * 对网格应用高亮效果
   */
  private applyHighlightToMesh(mesh: THREE.Mesh): void {
    // 保存原始材质
    if (!this.originalMaterials.has(mesh)) {
      this.originalMaterials.set(mesh, mesh.material)
    }

    // 应用高亮材质
    mesh.material = this.highlightMaterial
    this.highlightedMeshes.add(mesh)
  }

  /**
   * 清除所有高亮效果
   */
  private clearHighlight(): void {
    // 恢复所有网格的原始材质
    this.highlightedMeshes.forEach((mesh) => {
      const originalMaterial = this.originalMaterials.get(mesh)
      if (originalMaterial) {
        mesh.material = originalMaterial
      }
    })

    this.highlightedMeshes.clear()
  }

  /**
   * 获取选中面的统计信息
   */
  getSelectionStats(): {
    count: number
    indices: number[]
    bounds: BoundingBox
  } {
    return {
      count: this._selectedFaces.length,
      indices: this.selectedFaces,
      bounds: this.getSelectionBounds()
    }
  }

  /**
   * 检查指定面是否被选中
   */
  isFaceSelected(index: number): boolean {
    return this._selectedFaces.includes(index)
  }

  /**
   * 批量添加面
   */
  addFaces(indices: number[]): void {
    let addedCount = 0
    indices.forEach(index => {
      if (index >= 0 && !this._selectedFaces.includes(index)) {
        this._selectedFaces.push(index)
        addedCount++
      }
    })

    if (addedCount > 0) {
      this._selectedFaces.sort((a, b) => a - b)
      this.updateHighlight()
      console.log(`批量添加 ${addedCount} 个面，当前选中: [${this._selectedFaces.join(', ')}]`)
    }
  }

  /**
   * 批量移除面
   */
  removeFaces(indices: number[]): void {
    let removedCount = 0
    indices.forEach(index => {
      const pos = this._selectedFaces.indexOf(index)
      if (pos !== -1) {
        this._selectedFaces.splice(pos, 1)
        removedCount++
      }
    })

    if (removedCount > 0) {
      this.updateHighlight()
      console.log(`批量移除 ${removedCount} 个面，当前选中: [${this._selectedFaces.join(', ')}]`)
    }
  }

  /**
   * 销毁选择器，释放资源
   */
  dispose(): void {
    this.clearSelection()
    this.highlightMaterial.dispose()
    this.originalMaterials.clear()
    this.highlightedMeshes.clear()
    this.model = null
    console.log('网格选择器已销毁')
  }
}