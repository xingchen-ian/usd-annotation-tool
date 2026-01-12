import { Viewer3D } from '../viewer/Viewer3D'
import { APIClient } from '../api/client'
import { LayerManager } from '../layers/LayerManager'
import { LayerPanel } from '../layers/LayerPanel'
import { MultiLayerRenderer } from '../layers/MultiLayerRenderer'
import { UserManager } from '../user/UserManager'
import { UserLoginPanel } from '../user/UserLoginPanel'
import { ComparisonPanel } from '../analysis/ComparisonPanel'
import { User } from '../types/user'

/**
 * 主应用类 - 协调所有组件的初始化和交互
 */
export class App {
  private container: HTMLElement
  private viewer3D: Viewer3D | null = null
  private apiClient: APIClient
  private layerManager: LayerManager
  private layerPanel: LayerPanel | null = null
  private multiLayerRenderer: MultiLayerRenderer | null = null
  private userManager: UserManager
  private userLoginPanel: UserLoginPanel | null = null
  private comparisonPanel: ComparisonPanel | null = null

  constructor() {
    this.container = document.getElementById('app')!
    if (!this.container) {
      throw new Error('未找到应用容器元素')
    }
    
    // 初始化API客户端和层管理器
    this.apiClient = new APIClient()
    this.layerManager = new LayerManager(this.apiClient)
    
    // 初始化用户管理器
    this.userManager = new UserManager(this.apiClient)
  }

  /**
   * 初始化应用
   */
  async initialize(): Promise<void> {
    this.setupUI()
    this.initializeUserSystem()
    await this.initializeViewer()
    this.initializeLayerSystem()
    this.setupEventHandlers()
    console.log('应用初始化完成')
  }

  /**
   * 设置基础UI结构
   */
  private setupUI(): void {
    this.container.innerHTML = `
      <header style="background: #2c3e50; color: white; padding: 1rem;">
        <h1>USD协作式空间标注工具</h1>
        <div style="margin-top: 0.5rem;">
          <button id="load-model-btn" style="background: #3498db; color: white; border: none; padding: 0.5rem 1rem; border-radius: 4px; cursor: pointer;">
            加载三林老街模型
          </button>
          <button id="toggle-selection-btn" style="background: #e74c3c; color: white; border: none; padding: 0.5rem 1rem; border-radius: 4px; cursor: pointer; margin-left: 0.5rem;">
            启用面选择
          </button>
          <button id="load-sample-layers-btn" style="background: #9b59b6; color: white; border: none; padding: 0.5rem 1rem; border-radius: 4px; cursor: pointer; margin-left: 0.5rem;">
            加载示例层
          </button>
          <button id="toggle-comparison-btn" style="background: #e67e22; color: white; border: none; padding: 0.5rem 1rem; border-radius: 4px; cursor: pointer; margin-left: 0.5rem;">
            标注比较
          </button>
        </div>
      </header>
      <main style="flex: 1; display: flex;">
        <div id="viewer-container" style="flex: 1; background: #34495e; position: relative;">
          <div id="loading-indicator" style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); color: white; text-align: center; z-index: 100;">
            <div style="font-size: 1.2rem; margin-bottom: 1rem;">3D查看器已就绪</div>
            <div style="font-size: 0.9rem; opacity: 0.8;">点击"加载三林老街模型"开始</div>
          </div>
        </div>
        <aside id="annotation-panel" style="width: 350px; background: white; border-left: 1px solid #ddd; display: flex; flex-direction: column;">
          <!-- 用户登录面板 -->
          <div id="user-panel-container" style="border-bottom: 1px solid #eee;">
            <!-- 用户面板将在这里初始化 -->
          </div>
          
          <!-- 标注面板 -->
          <div style="padding: 1rem; border-bottom: 1px solid #eee;">
            <h3>标注面板</h3>
            <div id="selection-info">
              <p>选择的面: <span id="selected-faces-count">0</span></p>
              <div id="selected-faces-list" style="max-height: 200px; overflow-y: auto; border: 1px solid #ddd; padding: 0.5rem; margin: 0.5rem 0; font-family: monospace; font-size: 0.8rem;"></div>
            </div>
            <div id="model-info" style="margin-top: 1rem; padding: 0.5rem; background: #f8f9fa; border-radius: 4px;">
              <h4 style="margin: 0 0 0.5rem 0;">模型信息</h4>
              <div id="model-status">未加载模型</div>
            </div>
            
            <!-- 标注创建区域 -->
            <div id="annotation-creation" style="margin-top: 1rem; padding: 1rem; background: #f8f9fa; border-radius: 4px; display: none;">
              <h4 style="margin: 0 0 1rem 0;">创建标注</h4>
              <form id="annotation-form">
                <div style="margin-bottom: 1rem;">
                  <label for="annotation-label" style="display: block; margin-bottom: 0.5rem; font-weight: bold;">语义标签:</label>
                  <input type="text" id="annotation-label" required placeholder="例如: 阳台, 窗户, 门" style="width: 100%; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
                </div>
                <div style="margin-bottom: 1rem;">
                  <label for="annotation-note" style="display: block; margin-bottom: 0.5rem; font-weight: bold;">注释 (可选):</label>
                  <textarea id="annotation-note" placeholder="添加详细描述..." style="width: 100%; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px; height: 60px; resize: vertical;"></textarea>
                </div>
                <button type="submit" style="width: 100%; background: #27ae60; color: white; border: none; padding: 0.75rem; border-radius: 4px; cursor: pointer; font-weight: bold;">
                  保存标注
                </button>
              </form>
            </div>
          </div>
          
          <!-- 层管理面板 -->
          <div id="layer-panel-container" style="flex: 1; padding: 1rem; overflow-y: auto;">
            <!-- 层面板将在这里初始化 -->
          </div>
          
          <!-- 比较分析面板 -->
          <div id="comparison-panel-container" style="padding: 1rem; border-top: 1px solid #eee; display: none;">
            <!-- 比较面板将在这里初始化 -->
          </div>
        </aside>
      </main>
    `
  }

  /**
   * 初始化用户系统
   */
  private initializeUserSystem(): void {
    const userPanelContainer = document.getElementById('user-panel-container')!
    this.userLoginPanel = new UserLoginPanel(userPanelContainer, this.userManager)
    
    // 设置用户登录回调
    this.userManager.onUserLogin = (user: User) => {
      this.onUserLogin(user)
    }
    
    this.userManager.onUserLogout = () => {
      this.onUserLogout()
    }
    
    console.log('用户系统初始化完成')
  }

  /**
   * 用户登录回调
   */
  private onUserLogin(user: User): void {
    console.log('用户登录:', user.displayName)
    
    // 显示标注创建区域
    const annotationCreation = document.getElementById('annotation-creation')!
    annotationCreation.style.display = 'block'
    
    // 更新界面状态
    this.updateUIForLoggedInUser(user)
  }

  /**
   * 用户登出回调
   */
  private onUserLogout(): void {
    console.log('用户已登出')
    
    // 隐藏标注创建区域
    const annotationCreation = document.getElementById('annotation-creation')!
    annotationCreation.style.display = 'none'
    
    // 清除选择
    if (this.viewer3D) {
      this.viewer3D.clearHighlight()
    }
    
    // 更新界面状态
    this.updateUIForLoggedOutUser()
  }

  /**
   * 更新已登录用户的界面状态
   */
  private updateUIForLoggedInUser(user: User): void {
    // 可以在这里添加更多的界面更新逻辑
    // 例如显示用户特定的层、启用某些功能等
    console.log('用户界面已更新:', user.displayName)
  }

  /**
   * 更新已登出用户的界面状态
   */
  private updateUIForLoggedOutUser(): void {
    // 可以在这里添加更多的界面更新逻辑
    // 例如隐藏用户特定的功能等
  }
  private initializeLayerSystem(): void {
    // 初始化层面板
    const layerPanelContainer = document.getElementById('layer-panel-container')!
    this.layerPanel = new LayerPanel(layerPanelContainer, this.layerManager)
    
    // 初始化比较面板
    const comparisonPanelContainer = document.getElementById('comparison-panel-container')!
    this.comparisonPanel = new ComparisonPanel(comparisonPanelContainer, this.layerManager)
    
    // 初始化多层渲染器（需要等待3D查看器初始化完成）
    if (this.viewer3D) {
      const scene = this.viewer3D.getScene()
      this.multiLayerRenderer = new MultiLayerRenderer(scene, this.layerManager)
    }
    
    // 设置层选择变化回调
    this.layerPanel.setOnLayerSelectionChange((selectedLayers) => {
      console.log('选中的层:', selectedLayers)
      // 这里可以添加层选择变化的处理逻辑
    })
    
    console.log('层系统初始化完成')
  }
  private async initializeViewer(): Promise<void> {
    const viewerContainer = document.getElementById('viewer-container')!
    this.viewer3D = new Viewer3D(viewerContainer)
    
    // 设置面点击回调
    this.viewer3D.onFaceClick = (faceIndex: number) => {
      this.handleFaceClick(faceIndex)
    }
    
    console.log('3D查看器初始化完成')
  }

  /**
   * 设置事件处理器
   */
  private setupEventHandlers(): void {
    // 加载模型按钮
    const loadModelBtn = document.getElementById('load-model-btn')!
    loadModelBtn.addEventListener('click', () => {
      this.loadSanlinModel()
    })

    // 切换选择模式按钮
    const toggleSelectionBtn = document.getElementById('toggle-selection-btn')!
    let selectionEnabled = false
    toggleSelectionBtn.addEventListener('click', () => {
      if (selectionEnabled) {
        this.viewer3D?.disableSelection()
        toggleSelectionBtn.textContent = '启用面选择'
        toggleSelectionBtn.style.background = '#e74c3c'
        selectionEnabled = false
      } else {
        this.viewer3D?.enableSelection()
        toggleSelectionBtn.textContent = '禁用面选择'
        toggleSelectionBtn.style.background = '#27ae60'
        selectionEnabled = true
      }
    })

    // 加载示例层按钮
    const loadSampleLayersBtn = document.getElementById('load-sample-layers-btn')!
    loadSampleLayersBtn.addEventListener('click', () => {
      this.loadSampleLayers()
    })

    // 标注表单提交
    const annotationForm = document.getElementById('annotation-form')!
    annotationForm.addEventListener('submit', (e) => {
      e.preventDefault()
      this.handleAnnotationSubmit()
    })

    // 切换比较面板按钮
    const toggleComparisonBtn = document.getElementById('toggle-comparison-btn')!
    let comparisonVisible = false
    toggleComparisonBtn.addEventListener('click', () => {
      const comparisonContainer = document.getElementById('comparison-panel-container')!
      if (comparisonVisible) {
        comparisonContainer.style.display = 'none'
        toggleComparisonBtn.textContent = '标注比较'
        toggleComparisonBtn.style.background = '#e67e22'
        comparisonVisible = false
      } else {
        comparisonContainer.style.display = 'block'
        toggleComparisonBtn.textContent = '隐藏比较'
        toggleComparisonBtn.style.background = '#c0392b'
        comparisonVisible = true
        
        // 刷新比较面板数据
        if (this.comparisonPanel) {
          this.comparisonPanel.refresh()
        }
      }
    })
  }

  /**
   * 加载三林老街模型
   */
  private async loadSanlinModel(): Promise<void> {
    if (!this.viewer3D) {
      console.error('3D查看器未初始化')
      return
    }

    const loadingIndicator = document.getElementById('loading-indicator')!
    const modelStatus = document.getElementById('model-status')!
    
    try {
      loadingIndicator.innerHTML = `
        <div style="font-size: 1.2rem; margin-bottom: 1rem;">正在加载模型...</div>
        <div style="font-size: 0.9rem; opacity: 0.8;">请稍候</div>
      `
      
      modelStatus.textContent = '正在加载...'

      // 注意：这里使用一个示例URL，实际项目中需要提供真实的三林老街模型文件
      // 由于我们还没有实际的模型文件，这里先使用一个占位符URL
      const modelUrl = '/models/sanlin-street.glb'
      
      await this.viewer3D.loadModel(modelUrl)
      
      // 隐藏加载指示器
      loadingIndicator.style.display = 'none'
      
      // 更新模型状态
      modelStatus.innerHTML = `
        <div><strong>三林老街</strong></div>
        <div style="font-size: 0.8rem; color: #666;">模型已加载</div>
      `
      
      console.log('三林老街模型加载成功')
      
    } catch (error) {
      console.error('模型加载失败:', error)
      
      loadingIndicator.innerHTML = `
        <div style="font-size: 1.2rem; margin-bottom: 1rem; color: #e74c3c;">模型加载失败</div>
        <div style="font-size: 0.9rem; opacity: 0.8;">
          ${error instanceof Error ? error.message : '未知错误'}<br>
          <small>注意：需要在 /public/models/ 目录下放置 sanlin-street.glb 文件</small>
        </div>
      `
      
      modelStatus.innerHTML = `
        <div style="color: #e74c3c;"><strong>加载失败</strong></div>
        <div style="font-size: 0.8rem; color: #666;">请检查模型文件</div>
      `
    }
  }

  /**
   * 处理面点击事件
   */
  private handleFaceClick(faceIndex: number): void {
    console.log(`面被点击: ${faceIndex}`)
    
    if (!this.viewer3D) return

    // 获取选择器统计信息
    const selector = this.viewer3D.getMeshSelector()
    const stats = selector.getSelectionStats()
    
    // 更新选择信息显示
    const selectedFacesCount = document.getElementById('selected-faces-count')!
    const selectedFacesList = document.getElementById('selected-faces-list')!
    
    selectedFacesCount.textContent = stats.count.toString()
    
    // 显示选中的面索引（限制显示数量以避免界面过于拥挤）
    if (stats.count <= 20) {
      selectedFacesList.textContent = stats.indices.join(', ')
    } else {
      const first10 = stats.indices.slice(0, 10)
      const last10 = stats.indices.slice(-10)
      selectedFacesList.textContent = `${first10.join(', ')} ... ${last10.join(', ')} (共${stats.count}个)`
    }
    
    // 显示边界框信息
    const bounds = stats.bounds
    const boundsInfo = `边界: (${bounds.min.x.toFixed(2)}, ${bounds.min.y.toFixed(2)}, ${bounds.min.z.toFixed(2)}) 到 (${bounds.max.x.toFixed(2)}, ${bounds.max.y.toFixed(2)}, ${bounds.max.z.toFixed(2)})`
    
    // 更新面板显示更多信息
    const selectionInfo = document.getElementById('selection-info')!
    if (stats.count > 0) {
      selectionInfo.innerHTML = `
        <p>选择的面: <span id="selected-faces-count">${stats.count}</span></p>
        <div id="selected-faces-list" style="max-height: 200px; overflow-y: auto; border: 1px solid #ddd; padding: 0.5rem; margin: 0.5rem 0; font-family: monospace; font-size: 0.8rem;">${selectedFacesList.textContent}</div>
        <div style="font-size: 0.8rem; color: #666; margin-top: 0.5rem;">
          ${boundsInfo}
        </div>
        <button id="clear-selection-btn" style="background: #e74c3c; color: white; border: none; padding: 0.3rem 0.8rem; border-radius: 4px; cursor: pointer; margin-top: 0.5rem; font-size: 0.8rem;">
          清除选择
        </button>
      `
      
      // 添加清除选择按钮事件
      const clearBtn = document.getElementById('clear-selection-btn')!
      clearBtn.addEventListener('click', () => {
        this.viewer3D?.clearHighlight()
        this.updateSelectionDisplay()
      })
      
      // 如果用户已登录，显示标注创建区域
      if (this.userManager.isLoggedIn()) {
        const annotationCreation = document.getElementById('annotation-creation')!
        annotationCreation.style.display = 'block'
      }
    } else {
      this.updateSelectionDisplay()
    }
  }

  /**
   * 处理标注提交
   */
  private async handleAnnotationSubmit(): Promise<void> {
    if (!this.userManager.isLoggedIn()) {
      alert('请先登录')
      return
    }

    if (!this.viewer3D) {
      alert('请先加载3D模型')
      return
    }

    const selector = this.viewer3D.getMeshSelector()
    const stats = selector.getSelectionStats()

    if (stats.count === 0) {
      alert('请先选择要标注的面')
      return
    }

    const form = document.getElementById('annotation-form') as HTMLFormElement
    const formData = new FormData(form)
    const label = formData.get('annotation-label') as string
    const note = formData.get('annotation-note') as string

    if (!label || label.trim().length === 0) {
      alert('请输入语义标签')
      return
    }

    try {
      const user = this.userManager.getCurrentUser()!
      const session = this.userManager.getCurrentSession()!

      // 创建标注请求
      const request = {
        label: label.trim(),
        faces: stats.indices,
        author: user.displayName,
        note: note.trim() || undefined,
        modelId: 'sanlin-street', // 硬编码模型ID，实际项目中应该动态获取
        userId: user.id,
        sessionId: session.sessionId
      }

      // 提交标注
      const response = await this.apiClient.post('/annotations', request)
      
      console.log('标注创建成功:', response.data)
      
      // 清除表单
      form.reset()
      
      // 清除选择
      this.viewer3D.clearHighlight()
      this.updateSelectionDisplay()
      
      // 更新用户活动时间
      this.userManager.updateSessionActivity()
      
      // 显示成功消息
      this.showSuccessMessage(`标注 "${label}" 创建成功！`)
      
      // 刷新层列表（如果需要）
      if (this.layerPanel) {
        // 这里可以添加刷新层列表的逻辑
      }

    } catch (error) {
      console.error('创建标注失败:', error)
      alert(`创建标注失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  /**
   * 显示成功消息
   */
  private showSuccessMessage(message: string): void {
    // 创建临时成功消息
    const successDiv = document.createElement('div')
    successDiv.style.cssText = `
      position: fixed; top: 20px; right: 20px; z-index: 1000;
      background: #27ae60; color: white; padding: 1rem; border-radius: 4px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1); font-weight: bold;
    `
    successDiv.textContent = message
    
    document.body.appendChild(successDiv)
    
    // 3秒后自动移除
    setTimeout(() => {
      if (document.body.contains(successDiv)) {
        document.body.removeChild(successDiv)
      }
    }, 3000)
  }
  private updateSelectionDisplay(): void {
    const selectionInfo = document.getElementById('selection-info')!
    selectionInfo.innerHTML = `
      <p>选择的面: <span id="selected-faces-count">0</span></p>
      <div id="selected-faces-list" style="max-height: 200px; overflow-y: auto; border: 1px solid #ddd; padding: 0.5rem; margin: 0.5rem 0; font-family: monospace; font-size: 0.8rem; color: #999;">暂无选择</div>
    `
    
    // 隐藏标注创建区域
    const annotationCreation = document.getElementById('annotation-creation')!
    if (annotationCreation) {
      annotationCreation.style.display = 'none'
    }
  }

  /**
   * 加载示例层数据（用于测试多层功能）
   */
  private loadSampleLayers(): void {
    console.log('加载示例层数据...')
    
    // 创建示例层数据
    const sampleLayers = [
      {
        id: 'layer_user_a_001',
        author: '张三',
        timestamp: new Date(Date.now() - 86400000).toISOString(), // 1天前
        annotations: [
          {
            id: 'ann_001',
            label: '阳台',
            faces: [10, 11, 12, 15, 16],
            author: '张三',
            timestamp: new Date(Date.now() - 86400000).toISOString(),
            visible: true
          },
          {
            id: 'ann_002',
            label: '窗户',
            faces: [20, 21, 22, 25],
            author: '张三',
            timestamp: new Date(Date.now() - 86400000).toISOString(),
            visible: true
          }
        ],
        visible: true,
        opacity: 1.0
      },
      {
        id: 'layer_user_b_001',
        author: '李四',
        timestamp: new Date(Date.now() - 43200000).toISOString(), // 12小时前
        annotations: [
          {
            id: 'ann_003',
            label: '门',
            faces: [30, 31, 32],
            author: '李四',
            timestamp: new Date(Date.now() - 43200000).toISOString(),
            visible: true
          },
          {
            id: 'ann_004',
            label: '屋顶',
            faces: [40, 41, 42, 43, 44, 45],
            author: '李四',
            timestamp: new Date(Date.now() - 43200000).toISOString(),
            visible: true
          }
        ],
        visible: true,
        opacity: 0.8
      },
      {
        id: 'layer_user_c_001',
        author: '王五',
        timestamp: new Date().toISOString(), // 现在
        annotations: [
          {
            id: 'ann_005',
            label: '楼梯',
            faces: [50, 51, 52, 53],
            author: '王五',
            timestamp: new Date().toISOString(),
            visible: true
          }
        ],
        visible: false, // 默认隐藏
        opacity: 0.9
      }
    ]
    
    // 添加层到层管理器
    sampleLayers.forEach(layerData => {
      this.layerManager.addLayer(layerData)
    })
    
    console.log(`已加载 ${sampleLayers.length} 个示例层`)
  }

  /**
   * 获取3D查看器实例（用于调试）
   */
  getViewer3D(): Viewer3D | null {
    return this.viewer3D
  }

  /**
   * 获取层管理器实例（用于调试）
   */
  getLayerManager(): LayerManager {
    return this.layerManager
  }

  /**
   * 获取层面板实例（用于调试）
   */
  getLayerPanel(): LayerPanel | null {
    return this.layerPanel
  }

  /**
   * 获取多层渲染器实例（用于调试）
   */
  getMultiLayerRenderer(): MultiLayerRenderer | null {
    return this.multiLayerRenderer
  }

  /**
   * 获取用户管理器实例（用于调试）
   */
  getUserManager(): UserManager {
    return this.userManager
  }

  /**
   * 获取用户登录面板实例（用于调试）
   */
  getUserLoginPanel(): UserLoginPanel | null {
    return this.userLoginPanel
  }

  /**
   * 获取比较面板实例（用于调试）
   */
  getComparisonPanel(): ComparisonPanel | null {
    return this.comparisonPanel
  }
}