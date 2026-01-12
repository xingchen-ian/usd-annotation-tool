import type { AnnotationLayer } from '../types/interfaces'
import { LayerManager } from './LayerManager'

/**
 * 层面板UI组件 - 提供层列表和控制界面
 */
export class LayerPanel {
  private container: HTMLElement
  private layerManager: LayerManager
  private onLayerSelectionChange: (selectedLayers: string[]) => void = () => {}

  constructor(container: HTMLElement, layerManager: LayerManager) {
    this.container = container
    this.layerManager = layerManager
    
    this.setupUI()
    this.setupEventHandlers()
  }

  /**
   * 设置层选择变化回调
   */
  setOnLayerSelectionChange(callback: (selectedLayers: string[]) => void): void {
    this.onLayerSelectionChange = callback
  }

  /**
   * 设置基础UI结构
   */
  private setupUI(): void {
    this.container.innerHTML = `
      <div class="layer-panel">
        <div class="layer-panel-header">
          <h3 style="margin: 0 0 1rem 0; color: #2c3e50;">标注层管理</h3>
          <div class="layer-stats" style="font-size: 0.8rem; color: #666; margin-bottom: 1rem;">
            <span id="layer-count">0 层</span> | 
            <span id="annotation-count">0 标注</span>
          </div>
        </div>
        
        <div class="layer-controls" style="margin-bottom: 1rem;">
          <button id="show-all-layers" style="background: #27ae60; color: white; border: none; padding: 0.3rem 0.6rem; border-radius: 3px; cursor: pointer; font-size: 0.8rem; margin-right: 0.5rem;">
            显示全部
          </button>
          <button id="hide-all-layers" style="background: #e74c3c; color: white; border: none; padding: 0.3rem 0.6rem; border-radius: 3px; cursor: pointer; font-size: 0.8rem; margin-right: 0.5rem;">
            隐藏全部
          </button>
          <button id="refresh-layers" style="background: #3498db; color: white; border: none; padding: 0.3rem 0.6rem; border-radius: 3px; cursor: pointer; font-size: 0.8rem;">
            刷新
          </button>
        </div>
        
        <div class="layer-list" id="layer-list" style="max-height: 400px; overflow-y: auto;">
          <div class="no-layers" style="text-align: center; color: #999; padding: 2rem; font-style: italic;">
            暂无标注层
          </div>
        </div>
      </div>
    `
  }

  /**
   * 设置事件处理器
   */
  private setupEventHandlers(): void {
    // 显示全部层
    const showAllBtn = document.getElementById('show-all-layers')!
    showAllBtn.addEventListener('click', () => {
      this.layerManager.getAllLayers().forEach(layer => {
        if (!layer.visible) {
          this.layerManager.toggleLayerVisibility(layer.id)
        }
      })
      this.updateLayerList()
    })

    // 隐藏全部层
    const hideAllBtn = document.getElementById('hide-all-layers')!
    hideAllBtn.addEventListener('click', () => {
      this.layerManager.getAllLayers().forEach(layer => {
        if (layer.visible) {
          this.layerManager.toggleLayerVisibility(layer.id)
        }
      })
      this.updateLayerList()
    })

    // 刷新层
    const refreshBtn = document.getElementById('refresh-layers')!
    refreshBtn.addEventListener('click', () => {
      this.updateLayerList()
    })

    // 监听层管理器更新
    this.layerManager.setOnLayerUpdate((layers) => {
      this.updateLayerList()
    })
  }

  /**
   * 更新层列表显示
   */
  updateLayerList(): void {
    const layerList = document.getElementById('layer-list')!
    const layers = this.layerManager.getAllLayers()
    
    // 更新统计信息
    this.updateStats()
    
    if (layers.length === 0) {
      layerList.innerHTML = `
        <div class="no-layers" style="text-align: center; color: #999; padding: 2rem; font-style: italic;">
          暂无标注层
        </div>
      `
      return
    }

    // 生成层列表HTML
    const layerItems = layers.map(layer => this.createLayerItem(layer)).join('')
    layerList.innerHTML = layerItems

    // 为每个层项添加事件监听器
    layers.forEach(layer => {
      this.setupLayerItemEvents(layer)
    })
  }

  /**
   * 创建单个层项的HTML
   */
  private createLayerItem(layer: AnnotationLayer): string {
    const visibilityIcon = layer.visible ? '👁️' : '🚫'
    const opacityPercent = Math.round(layer.opacity * 100)
    
    return `
      <div class="layer-item" data-layer-id="${layer.id}" style="
        border: 1px solid #ddd; 
        border-radius: 4px; 
        margin-bottom: 0.5rem; 
        padding: 0.8rem;
        background: ${layer.visible ? '#f8f9fa' : '#f5f5f5'};
        ${!layer.visible ? 'opacity: 0.6;' : ''}
      ">
        <div class="layer-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
          <div class="layer-info">
            <div class="layer-author" style="font-weight: bold; color: #2c3e50;">
              ${layer.author}
            </div>
            <div class="layer-timestamp" style="font-size: 0.7rem; color: #666;">
              ${new Date(layer.timestamp).toLocaleString('zh-CN')}
            </div>
          </div>
          <div class="layer-controls">
            <button class="toggle-visibility-btn" data-layer-id="${layer.id}" style="
              background: none; 
              border: none; 
              font-size: 1.2rem; 
              cursor: pointer;
              padding: 0.2rem;
            " title="${layer.visible ? '隐藏层' : '显示层'}">
              ${visibilityIcon}
            </button>
          </div>
        </div>
        
        <div class="layer-details">
          <div class="annotation-count" style="font-size: 0.8rem; color: #666; margin-bottom: 0.5rem;">
            ${layer.annotations.length} 个标注
          </div>
          
          <div class="opacity-control" style="margin-bottom: 0.5rem;">
            <label style="font-size: 0.8rem; color: #666; display: block; margin-bottom: 0.2rem;">
              透明度: ${opacityPercent}%
            </label>
            <input 
              type="range" 
              class="opacity-slider" 
              data-layer-id="${layer.id}"
              min="0" 
              max="100" 
              value="${opacityPercent}"
              style="width: 100%;"
              ${!layer.visible ? 'disabled' : ''}
            />
          </div>
          
          <div class="layer-color" style="display: flex; align-items: center; font-size: 0.8rem;">
            <span style="margin-right: 0.5rem;">颜色:</span>
            <div style="
              width: 20px; 
              height: 20px; 
              border-radius: 3px; 
              background: ${this.getLayerColor(layer.id)};
              border: 1px solid #ccc;
            "></div>
          </div>
        </div>
      </div>
    `
  }

  /**
   * 为层项设置事件监听器
   */
  private setupLayerItemEvents(layer: AnnotationLayer): void {
    // 可见性切换按钮
    const toggleBtn = document.querySelector(`[data-layer-id="${layer.id}"].toggle-visibility-btn`) as HTMLButtonElement
    if (toggleBtn) {
      toggleBtn.addEventListener('click', (e) => {
        e.stopPropagation()
        this.layerManager.toggleLayerVisibility(layer.id)
        this.notifySelectionChange()
      })
    }

    // 透明度滑块
    const opacitySlider = document.querySelector(`[data-layer-id="${layer.id}"].opacity-slider`) as HTMLInputElement
    if (opacitySlider) {
      opacitySlider.addEventListener('input', (e) => {
        const target = e.target as HTMLInputElement
        const opacity = parseInt(target.value) / 100
        this.layerManager.setLayerOpacity(layer.id, opacity)
        this.notifySelectionChange()
      })
    }

    // 层项点击（选择/取消选择）
    const layerItem = document.querySelector(`[data-layer-id="${layer.id}"].layer-item`) as HTMLElement
    if (layerItem) {
      layerItem.addEventListener('click', (e) => {
        // 避免在点击控件时触发层选择
        if ((e.target as HTMLElement).tagName === 'BUTTON' || 
            (e.target as HTMLElement).tagName === 'INPUT') {
          return
        }
        
        // 切换层的选中状态（这里可以扩展为多选功能）
        this.toggleLayerSelection(layer.id)
      })
    }
  }

  /**
   * 切换层选择状态
   */
  private toggleLayerSelection(layerId: string): void {
    const layerItem = document.querySelector(`[data-layer-id="${layerId}"].layer-item`) as HTMLElement
    if (layerItem) {
      const isSelected = layerItem.classList.contains('selected')
      
      if (isSelected) {
        layerItem.classList.remove('selected')
        layerItem.style.borderColor = '#ddd'
      } else {
        layerItem.classList.add('selected')
        layerItem.style.borderColor = '#3498db'
        layerItem.style.borderWidth = '2px'
      }
      
      this.notifySelectionChange()
    }
  }

  /**
   * 获取层颜色（基于层ID生成一致的颜色）
   */
  private getLayerColor(layerId: string): string {
    // 基于层ID生成一致的颜色
    const colors = [
      '#e74c3c', '#3498db', '#2ecc71', '#f39c12', 
      '#9b59b6', '#1abc9c', '#34495e', '#e67e22'
    ]
    
    let hash = 0
    for (let i = 0; i < layerId.length; i++) {
      hash = layerId.charCodeAt(i) + ((hash << 5) - hash)
    }
    
    return colors[Math.abs(hash) % colors.length]
  }

  /**
   * 更新统计信息
   */
  private updateStats(): void {
    const stats = this.layerManager.getLayerStats()
    
    const layerCount = document.getElementById('layer-count')!
    const annotationCount = document.getElementById('annotation-count')!
    
    layerCount.textContent = `${stats.visibleLayers}/${stats.totalLayers} 层`
    annotationCount.textContent = `${stats.totalAnnotations} 标注`
  }

  /**
   * 获取选中的层ID列表
   */
  getSelectedLayers(): string[] {
    const selectedItems = document.querySelectorAll('.layer-item.selected')
    return Array.from(selectedItems).map(item => 
      item.getAttribute('data-layer-id')!
    )
  }

  /**
   * 通知层选择变化
   */
  private notifySelectionChange(): void {
    const selectedLayers = this.getSelectedLayers()
    this.onLayerSelectionChange(selectedLayers)
  }

  /**
   * 显示加载状态
   */
  showLoading(): void {
    const layerList = document.getElementById('layer-list')!
    layerList.innerHTML = `
      <div style="text-align: center; color: #666; padding: 2rem;">
        <div style="margin-bottom: 1rem;">正在加载层数据...</div>
        <div style="font-size: 0.8rem;">请稍候</div>
      </div>
    `
  }

  /**
   * 显示错误状态
   */
  showError(message: string): void {
    const layerList = document.getElementById('layer-list')!
    layerList.innerHTML = `
      <div style="text-align: center; color: #e74c3c; padding: 2rem;">
        <div style="margin-bottom: 1rem;">❌ 加载失败</div>
        <div style="font-size: 0.8rem;">${message}</div>
      </div>
    `
  }
}