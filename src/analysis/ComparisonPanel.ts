import { AnnotationLayer } from '../types/interfaces'
import { LayerManager } from '../layers/LayerManager'
import { AnnotationComparison, ComparisonResult, AnnotationStats } from './AnnotationComparison'

/**
 * 标注比较面板
 * 提供A/B标注比较界面和分析工具
 */
export class ComparisonPanel {
  private container: HTMLElement
  private layerManager: LayerManager
  private selectedLayerA: AnnotationLayer | null = null
  private selectedLayerB: AnnotationLayer | null = null
  private currentComparison: ComparisonResult | null = null

  constructor(container: HTMLElement, layerManager: LayerManager) {
    this.container = container
    this.layerManager = layerManager
    this.initialize()
  }

  /**
   * 初始化比较面板
   */
  private initialize(): void {
    this.render()
    this.setupEventHandlers()
  }

  /**
   * 渲染比较面板
   */
  private render(): void {
    this.container.innerHTML = `
      <div id="comparison-panel" style="background: white; border: 1px solid #ddd; border-radius: 8px; padding: 1rem;">
        <h4 style="margin: 0 0 1rem 0; color: #2c3e50; display: flex; align-items: center;">
          <span style="margin-right: 0.5rem;">📊</span>
          标注比较分析
        </h4>
        
        <!-- 层选择区域 -->
        <div id="layer-selection" style="margin-bottom: 1rem;">
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
            <div>
              <label style="display: block; margin-bottom: 0.5rem; font-weight: bold; color: #e74c3c;">用户A:</label>
              <select id="layer-a-select" style="width: 100%; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
                <option value="">选择层...</option>
              </select>
              <div id="layer-a-info" style="margin-top: 0.5rem; font-size: 0.8rem; color: #666;"></div>
            </div>
            <div>
              <label style="display: block; margin-bottom: 0.5rem; font-weight: bold; color: #3498db;">用户B:</label>
              <select id="layer-b-select" style="width: 100%; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
                <option value="">选择层...</option>
              </select>
              <div id="layer-b-info" style="margin-top: 0.5rem; font-size: 0.8rem; color: #666;"></div>
            </div>
          </div>
          
          <button id="compare-btn" disabled style="width: 100%; margin-top: 1rem; background: #9b59b6; color: white; border: none; padding: 0.75rem; border-radius: 4px; cursor: pointer; font-weight: bold;">
            开始比较
          </button>
        </div>
        
        <!-- 比较结果区域 -->
        <div id="comparison-results" style="display: none;">
          <!-- 比较结果将在这里显示 -->
        </div>
        
        <!-- 统计分析区域 -->
        <div id="stats-analysis" style="margin-top: 1rem;">
          <div style="display: flex; gap: 0.5rem; margin-bottom: 1rem;">
            <button id="show-individual-stats-btn" style="flex: 1; background: #27ae60; color: white; border: none; padding: 0.5rem; border-radius: 4px; cursor: pointer; font-size: 0.8rem;">
              个人统计
            </button>
            <button id="show-collaboration-stats-btn" style="flex: 1; background: #f39c12; color: white; border: none; padding: 0.5rem; border-radius: 4px; cursor: pointer; font-size: 0.8rem;">
              协作统计
            </button>
            <button id="show-quality-analysis-btn" style="flex: 1; background: #8e44ad; color: white; border: none; padding: 0.5rem; border-radius: 4px; cursor: pointer; font-size: 0.8rem;">
              质量分析
            </button>
          </div>
          <div id="stats-content"></div>
        </div>
      </div>
    `
    
    this.loadAvailableLayers()
  }

  /**
   * 加载可用的层
   */
  private loadAvailableLayers(): void {
    const layers = this.layerManager.getAllLayers()
    const layerASelect = document.getElementById('layer-a-select') as HTMLSelectElement
    const layerBSelect = document.getElementById('layer-b-select') as HTMLSelectElement
    
    // 清空现有选项
    layerASelect.innerHTML = '<option value="">选择层...</option>'
    layerBSelect.innerHTML = '<option value="">选择层...</option>'
    
    // 添加层选项
    layers.forEach(layer => {
      const optionA = document.createElement('option')
      optionA.value = layer.id
      optionA.textContent = `${layer.author} (${layer.annotations.length}个标注)`
      layerASelect.appendChild(optionA)
      
      const optionB = document.createElement('option')
      optionB.value = layer.id
      optionB.textContent = `${layer.author} (${layer.annotations.length}个标注)`
      layerBSelect.appendChild(optionB)
    })
  }

  /**
   * 设置事件处理器
   */
  private setupEventHandlers(): void {
    const layerASelect = document.getElementById('layer-a-select') as HTMLSelectElement
    const layerBSelect = document.getElementById('layer-b-select') as HTMLSelectElement
    const compareBtn = document.getElementById('compare-btn') as HTMLButtonElement
    
    // 层选择变化
    layerASelect.addEventListener('change', () => {
      this.onLayerAChange(layerASelect.value)
    })
    
    layerBSelect.addEventListener('change', () => {
      this.onLayerBChange(layerBSelect.value)
    })
    
    // 比较按钮
    compareBtn.addEventListener('click', () => {
      this.performComparison()
    })
    
    // 统计分析按钮
    document.getElementById('show-individual-stats-btn')?.addEventListener('click', () => {
      this.showIndividualStats()
    })
    
    document.getElementById('show-collaboration-stats-btn')?.addEventListener('click', () => {
      this.showCollaborationStats()
    })
    
    document.getElementById('show-quality-analysis-btn')?.addEventListener('click', () => {
      this.showQualityAnalysis()
    })
  }

  /**
   * 层A选择变化
   */
  private onLayerAChange(layerId: string): void {
    if (layerId) {
      this.selectedLayerA = this.layerManager.getLayer(layerId)
      this.updateLayerInfo('layer-a-info', this.selectedLayerA)
    } else {
      this.selectedLayerA = null
      document.getElementById('layer-a-info')!.textContent = ''
    }
    this.updateCompareButton()
  }

  /**
   * 层B选择变化
   */
  private onLayerBChange(layerId: string): void {
    if (layerId) {
      this.selectedLayerB = this.layerManager.getLayer(layerId)
      this.updateLayerInfo('layer-b-info', this.selectedLayerB)
    } else {
      this.selectedLayerB = null
      document.getElementById('layer-b-info')!.textContent = ''
    }
    this.updateCompareButton()
  }

  /**
   * 更新层信息显示
   */
  private updateLayerInfo(elementId: string, layer: AnnotationLayer | null): void {
    const element = document.getElementById(elementId)!
    if (layer) {
      const stats = AnnotationComparison.calculateUserStats(layer)
      element.innerHTML = `
        <div>${stats.totalAnnotations}个标注, ${stats.totalFaces}个面</div>
        <div>最常用标签: ${stats.mostUsedLabel}</div>
      `
    } else {
      element.textContent = ''
    }
  }

  /**
   * 更新比较按钮状态
   */
  private updateCompareButton(): void {
    const compareBtn = document.getElementById('compare-btn') as HTMLButtonElement
    const canCompare = this.selectedLayerA && this.selectedLayerB && 
                      this.selectedLayerA.id !== this.selectedLayerB.id
    
    compareBtn.disabled = !canCompare
    compareBtn.style.opacity = canCompare ? '1' : '0.5'
  }

  /**
   * 执行比较
   */
  private performComparison(): void {
    if (!this.selectedLayerA || !this.selectedLayerB) {
      return
    }

    try {
      this.currentComparison = AnnotationComparison.compareUserAnnotations(
        this.selectedLayerA, 
        this.selectedLayerB
      )
      
      this.displayComparisonResults()
      
    } catch (error) {
      console.error('比较失败:', error)
      alert('比较失败，请重试')
    }
  }

  /**
   * 显示比较结果
   */
  private displayComparisonResults(): void {
    if (!this.currentComparison) return

    const resultsContainer = document.getElementById('comparison-results')!
    const comp = this.currentComparison
    
    resultsContainer.innerHTML = `
      <h5 style="margin: 0 0 1rem 0; color: #2c3e50;">比较结果</h5>
      
      <!-- 基础统计 -->
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem;">
        <div style="background: #ffe8e8; padding: 1rem; border-radius: 4px; text-align: center;">
          <div style="font-size: 1.2rem; font-weight: bold; color: #e74c3c;">${comp.totalAnnotationsA}</div>
          <div style="font-size: 0.8rem; color: #666;">${comp.authorA} 的标注</div>
        </div>
        <div style="background: #e8f4ff; padding: 1rem; border-radius: 4px; text-align: center;">
          <div style="font-size: 1.2rem; font-weight: bold; color: #3498db;">${comp.totalAnnotationsB}</div>
          <div style="font-size: 0.8rem; color: #666;">${comp.authorB} 的标注</div>
        </div>
      </div>
      
      <!-- 相似度指标 -->
      <div style="margin-bottom: 1rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
          <span style="font-weight: bold;">相似度分数:</span>
          <span style="font-size: 1.1rem; font-weight: bold; color: ${this.getScoreColor(comp.similarityScore)};">
            ${(comp.similarityScore * 100).toFixed(1)}%
          </span>
        </div>
        <div style="background: #f0f0f0; height: 8px; border-radius: 4px; overflow: hidden;">
          <div style="background: ${this.getScoreColor(comp.similarityScore)}; height: 100%; width: ${comp.similarityScore * 100}%; transition: width 0.3s;"></div>
        </div>
      </div>
      
      <div style="margin-bottom: 1rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
          <span style="font-weight: bold;">一致性率:</span>
          <span style="font-size: 1.1rem; font-weight: bold; color: ${this.getScoreColor(comp.agreementRate)};">
            ${(comp.agreementRate * 100).toFixed(1)}%
          </span>
        </div>
        <div style="background: #f0f0f0; height: 8px; border-radius: 4px; overflow: hidden;">
          <div style="background: ${this.getScoreColor(comp.agreementRate)}; height: 100%; width: ${comp.agreementRate * 100}%; transition: width 0.3s;"></div>
        </div>
      </div>
      
      <!-- 标签分析 -->
      <div style="margin-bottom: 1rem;">
        <h6 style="margin: 0 0 0.5rem 0;">标签分析</h6>
        <div style="font-size: 0.8rem;">
          <div style="margin-bottom: 0.25rem;">
            <strong>共同标签 (${comp.commonLabels.length}):</strong> 
            ${comp.commonLabels.length > 0 ? comp.commonLabels.join(', ') : '无'}
          </div>
          <div style="margin-bottom: 0.25rem;">
            <strong>${comp.authorA} 独有 (${comp.uniqueLabelsA.length}):</strong> 
            ${comp.uniqueLabelsA.length > 0 ? comp.uniqueLabelsA.join(', ') : '无'}
          </div>
          <div>
            <strong>${comp.authorB} 独有 (${comp.uniqueLabelsB.length}):</strong> 
            ${comp.uniqueLabelsB.length > 0 ? comp.uniqueLabelsB.join(', ') : '无'}
          </div>
        </div>
      </div>
      
      <!-- 冲突分析 -->
      ${comp.conflictingAnnotations.length > 0 ? `
        <div style="margin-bottom: 1rem;">
          <h6 style="margin: 0 0 0.5rem 0; color: #e74c3c;">发现 ${comp.conflictingAnnotations.length} 个冲突</h6>
          <div style="max-height: 150px; overflow-y: auto; border: 1px solid #ddd; border-radius: 4px; padding: 0.5rem;">
            ${comp.conflictingAnnotations.map(conflict => `
              <div style="margin-bottom: 0.5rem; padding: 0.5rem; background: #fff5f5; border-radius: 4px; font-size: 0.8rem;">
                <div><strong>面重叠:</strong> ${conflict.faces.length}个面 (${(conflict.overlapPercentage * 100).toFixed(1)}%)</div>
                <div><strong>标签冲突:</strong> "${conflict.labelA}" vs "${conflict.labelB}"</div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : `
        <div style="margin-bottom: 1rem; padding: 0.75rem; background: #e8f5e8; border-radius: 4px; color: #27ae60; text-align: center;">
          ✅ 未发现标注冲突
        </div>
      `}
      
      <!-- 重叠面信息 -->
      <div style="font-size: 0.8rem; color: #666; text-align: center;">
        重叠面数: ${comp.overlappingFaces.length}
      </div>
    `
    
    resultsContainer.style.display = 'block'
  }

  /**
   * 根据分数获取颜色
   */
  private getScoreColor(score: number): string {
    if (score >= 0.8) return '#27ae60'
    if (score >= 0.6) return '#f39c12'
    if (score >= 0.4) return '#e67e22'
    return '#e74c3c'
  }

  /**
   * 显示个人统计
   */
  private showIndividualStats(): void {
    const layers = this.layerManager.getAllLayers()
    if (layers.length === 0) {
      this.showStatsContent('<div style="text-align: center; color: #666;">暂无层数据</div>')
      return
    }

    const statsHtml = layers.map(layer => {
      const stats = AnnotationComparison.calculateUserStats(layer)
      const quality = AnnotationComparison.calculateQualityScore(layer)
      
      return `
        <div style="margin-bottom: 1rem; padding: 1rem; border: 1px solid #ddd; border-radius: 4px;">
          <h6 style="margin: 0 0 0.5rem 0; color: #2c3e50;">${stats.author}</h6>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; font-size: 0.8rem;">
            <div>标注数: <strong>${stats.totalAnnotations}</strong></div>
            <div>覆盖面数: <strong>${stats.totalFaces}</strong></div>
            <div>平均面/标注: <strong>${stats.averageFacesPerAnnotation.toFixed(1)}</strong></div>
            <div>标注密度: <strong>${stats.annotationDensity.toFixed(3)}</strong></div>
          </div>
          <div style="margin-top: 0.5rem; font-size: 0.8rem;">
            <div><strong>最常用标签:</strong> ${stats.mostUsedLabel}</div>
            <div><strong>质量评分:</strong> 
              <span style="color: ${this.getScoreColor(quality.score)}; font-weight: bold;">
                ${(quality.score * 100).toFixed(1)}%
              </span>
            </div>
          </div>
          ${Object.keys(stats.labelDistribution).length > 0 ? `
            <div style="margin-top: 0.5rem; font-size: 0.7rem;">
              <strong>标签分布:</strong>
              ${Object.entries(stats.labelDistribution)
                .sort(([,a], [,b]) => b - a)
                .slice(0, 5)
                .map(([label, count]) => `<span style="background: #f0f0f0; padding: 0.2rem 0.4rem; margin: 0.1rem; border-radius: 3px; display: inline-block;">${label} (${count})</span>`)
                .join('')}
            </div>
          ` : ''}
        </div>
      `
    }).join('')

    this.showStatsContent(`
      <h6 style="margin: 0 0 1rem 0;">个人标注统计</h6>
      ${statsHtml}
    `)
  }

  /**
   * 显示协作统计
   */
  private showCollaborationStats(): void {
    const layers = this.layerManager.getAllLayers()
    if (layers.length === 0) {
      this.showStatsContent('<div style="text-align: center; color: #666;">暂无层数据</div>')
      return
    }

    const collabStats = AnnotationComparison.calculateCollaborationStats(layers)
    
    const labelConsensusHtml = Object.entries(collabStats.labelConsensus)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([label, count]) => `
        <div style="display: flex; justify-content: space-between; padding: 0.25rem 0; border-bottom: 1px solid #eee;">
          <span>${label}</span>
          <span style="font-weight: bold;">${count}</span>
        </div>
      `).join('')

    this.showStatsContent(`
      <h6 style="margin: 0 0 1rem 0;">协作统计</h6>
      
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem;">
        <div style="text-align: center; padding: 1rem; background: #f8f9fa; border-radius: 4px;">
          <div style="font-size: 1.5rem; font-weight: bold; color: #3498db;">${collabStats.totalUsers}</div>
          <div style="font-size: 0.8rem; color: #666;">参与用户</div>
        </div>
        <div style="text-align: center; padding: 1rem; background: #f8f9fa; border-radius: 4px;">
          <div style="font-size: 1.5rem; font-weight: bold; color: #27ae60;">${collabStats.totalAnnotations}</div>
          <div style="font-size: 0.8rem; color: #666;">总标注数</div>
        </div>
      </div>
      
      <div style="margin-bottom: 1rem; font-size: 0.9rem;">
        <div style="margin-bottom: 0.5rem;"><strong>最活跃用户:</strong> ${collabStats.mostActiveUser}</div>
        <div style="margin-bottom: 0.5rem;"><strong>平均标注/用户:</strong> ${collabStats.averageAnnotationsPerUser.toFixed(1)}</div>
        <div style="margin-bottom: 0.5rem;"><strong>覆盖重叠度:</strong> ${(collabStats.coverageOverlap * 100).toFixed(1)}%</div>
        <div><strong>总覆盖面数:</strong> ${collabStats.totalUniqueFaces}</div>
      </div>
      
      ${labelConsensusHtml ? `
        <div>
          <h6 style="margin: 0 0 0.5rem 0;">标签使用统计</h6>
          <div style="max-height: 200px; overflow-y: auto; border: 1px solid #ddd; border-radius: 4px; padding: 0.5rem;">
            ${labelConsensusHtml}
          </div>
        </div>
      ` : ''}
    `)
  }

  /**
   * 显示质量分析
   */
  private showQualityAnalysis(): void {
    const layers = this.layerManager.getAllLayers()
    if (layers.length === 0) {
      this.showStatsContent('<div style="text-align: center; color: #666;">暂无层数据</div>')
      return
    }

    const qualityAnalysis = layers.map(layer => {
      const quality = AnnotationComparison.calculateQualityScore(layer)
      return { layer, quality }
    }).sort((a, b) => b.quality.score - a.quality.score)

    const analysisHtml = qualityAnalysis.map(({ layer, quality }) => `
      <div style="margin-bottom: 1rem; padding: 1rem; border: 1px solid #ddd; border-radius: 4px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
          <h6 style="margin: 0; color: #2c3e50;">${layer.author}</h6>
          <span style="font-size: 1.1rem; font-weight: bold; color: ${this.getScoreColor(quality.score)};">
            ${(quality.score * 100).toFixed(1)}%
          </span>
        </div>
        
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; font-size: 0.8rem;">
          <div>完整性: <span style="color: ${this.getScoreColor(quality.factors.completeness)};">${(quality.factors.completeness * 100).toFixed(1)}%</span></div>
          <div>一致性: <span style="color: ${this.getScoreColor(quality.factors.consistency)};">${(quality.factors.consistency * 100).toFixed(1)}%</span></div>
          <div>详细程度: <span style="color: ${this.getScoreColor(quality.factors.detail)};">${(quality.factors.detail * 100).toFixed(1)}%</span></div>
          <div>覆盖度: <span style="color: ${this.getScoreColor(quality.factors.coverage)};">${(quality.factors.coverage * 100).toFixed(1)}%</span></div>
        </div>
        
        <div style="margin-top: 0.5rem;">
          <div style="background: #f0f0f0; height: 6px; border-radius: 3px; overflow: hidden;">
            <div style="background: ${this.getScoreColor(quality.score)}; height: 100%; width: ${quality.score * 100}%; transition: width 0.3s;"></div>
          </div>
        </div>
      </div>
    `).join('')

    const avgScore = qualityAnalysis.reduce((sum, { quality }) => sum + quality.score, 0) / qualityAnalysis.length

    this.showStatsContent(`
      <h6 style="margin: 0 0 1rem 0;">质量分析</h6>
      
      <div style="margin-bottom: 1rem; padding: 1rem; background: #f8f9fa; border-radius: 4px; text-align: center;">
        <div style="font-size: 1.2rem; font-weight: bold; color: ${this.getScoreColor(avgScore)};">
          平均质量评分: ${(avgScore * 100).toFixed(1)}%
        </div>
        <div style="font-size: 0.8rem; color: #666; margin-top: 0.25rem;">
          基于完整性、一致性、详细程度和覆盖度的综合评估
        </div>
      </div>
      
      ${analysisHtml}
    `)
  }

  /**
   * 显示统计内容
   */
  private showStatsContent(html: string): void {
    const statsContent = document.getElementById('stats-content')!
    statsContent.innerHTML = html
  }

  /**
   * 刷新面板数据
   */
  refresh(): void {
    this.loadAvailableLayers()
    this.selectedLayerA = null
    this.selectedLayerB = null
    this.currentComparison = null
    
    // 重置UI状态
    const resultsContainer = document.getElementById('comparison-results')!
    resultsContainer.style.display = 'none'
    
    document.getElementById('layer-a-info')!.textContent = ''
    document.getElementById('layer-b-info')!.textContent = ''
    
    this.updateCompareButton()
  }
}