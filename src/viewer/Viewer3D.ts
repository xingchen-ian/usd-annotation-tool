import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { Viewer3D as IViewer3D } from '../types/interfaces'
import { MeshSelector } from './MeshSelector'

/**
 * Three.js 3D查看器组件
 * 负责3D模型的加载、显示和基础交互
 */
export class Viewer3D implements IViewer3D {
  private scene!: THREE.Scene
  private camera!: THREE.PerspectiveCamera
  private renderer!: THREE.WebGLRenderer
  private controls!: OrbitControls
  private container: HTMLElement
  private gltfLoader: GLTFLoader
  private currentModel: THREE.Group | null = null
  private selectionEnabled: boolean = false
  private meshSelector: MeshSelector
  
  // 回调函数
  public onFaceClick: (faceIndex: number) => void = () => {}

  constructor(container: HTMLElement) {
    this.container = container
    this.gltfLoader = new GLTFLoader()
    this.meshSelector = new MeshSelector()
    
    this.initializeScene()
    this.initializeCamera()
    this.initializeRenderer()
    this.initializeLighting()
    this.initializeControls()
    this.setupEventListeners()
    
    this.animate()
  }

  /**
   * 初始化Three.js场景
   */
  private initializeScene(): void {
    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(0x2c3e50)
    
    // 添加网格辅助线（可选，用于调试）
    const gridHelper = new THREE.GridHelper(20, 20, 0x444444, 0x444444)
    gridHelper.visible = false // 默认隐藏
    this.scene.add(gridHelper)
  }

  /**
   * 初始化相机
   */
  private initializeCamera(): void {
    const aspect = this.container.clientWidth / this.container.clientHeight
    this.camera = new THREE.PerspectiveCamera(75, aspect, 0.1, 1000)
    this.camera.position.set(10, 10, 10)
    this.camera.lookAt(0, 0, 0)
  }

  /**
   * 初始化渲染器
   */
  private initializeRenderer(): void {
    this.renderer = new THREE.WebGLRenderer({ 
      antialias: true,
      alpha: true 
    })
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    
    // 清空容器并添加渲染器
    this.container.innerHTML = ''
    this.container.appendChild(this.renderer.domElement)
  }

  /**
   * 初始化光照
   */
  private initializeLighting(): void {
    // 环境光 - 提供基础照明
    const ambientLight = new THREE.AmbientLight(0x404040, 0.6)
    this.scene.add(ambientLight)

    // 主方向光 - 模拟太阳光
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.0)
    directionalLight.position.set(10, 10, 5)
    directionalLight.castShadow = true
    directionalLight.shadow.mapSize.width = 2048
    directionalLight.shadow.mapSize.height = 2048
    directionalLight.shadow.camera.near = 0.5
    directionalLight.shadow.camera.far = 50
    directionalLight.shadow.camera.left = -20
    directionalLight.shadow.camera.right = 20
    directionalLight.shadow.camera.top = 20
    directionalLight.shadow.camera.bottom = -20
    this.scene.add(directionalLight)

    // 补充光源 - 减少阴影过暗
    const fillLight = new THREE.DirectionalLight(0xffffff, 0.3)
    fillLight.position.set(-5, 5, -5)
    this.scene.add(fillLight)
  }

  /**
   * 初始化相机控制器
   */
  private initializeControls(): void {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    
    // 配置控制器参数
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.05
    this.controls.screenSpacePanning = false
    this.controls.minDistance = 1
    this.controls.maxDistance = 100
    this.controls.maxPolarAngle = Math.PI / 2 * 1.8 // 允许从下方观察
    
    // 设置合理的旋转和缩放速度
    this.controls.rotateSpeed = 1.0
    this.controls.zoomSpeed = 1.2
    this.controls.panSpeed = 0.8
  }

  /**
   * 设置事件监听器
   */
  private setupEventListeners(): void {
    // 窗口大小调整
    window.addEventListener('resize', this.onWindowResize.bind(this))
    
    // 鼠标点击事件（用于面选择）
    this.renderer.domElement.addEventListener('click', this.onMouseClick.bind(this))
  }

  /**
   * 窗口大小调整处理
   */
  private onWindowResize(): void {
    const width = this.container.clientWidth
    const height = this.container.clientHeight
    
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    
    this.renderer.setSize(width, height)
  }

  /**
   * 鼠标点击处理（射线投射面选择）
   */
  private onMouseClick(event: MouseEvent): void {
    if (!this.selectionEnabled || !this.currentModel) {
      return
    }

    // 防止在拖拽操作时触发选择
    if (this.controls.getDistance && this.controls.getDistance() !== this.controls.getDistance()) {
      return
    }

    // 计算鼠标在标准化设备坐标中的位置
    const rect = this.renderer.domElement.getBoundingClientRect()
    const mouse = new THREE.Vector2()
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

    // 创建射线投射器
    const raycaster = new THREE.Raycaster()
    raycaster.setFromCamera(mouse, this.camera)

    // 获取所有可交互的网格对象
    const meshes: THREE.Mesh[] = []
    this.currentModel.traverse((child) => {
      if (child instanceof THREE.Mesh && child.geometry) {
        meshes.push(child)
      }
    })

    if (meshes.length === 0) {
      console.warn('模型中没有找到可选择的网格对象')
      return
    }

    // 执行射线投射
    const intersects = raycaster.intersectObjects(meshes)
    
    if (intersects.length > 0) {
      const intersection = intersects[0]
      const mesh = intersection.object as THREE.Mesh
      
      if (intersection.face && intersection.faceIndex !== undefined) {
        // 获取精确的面索引
        const faceIndex = intersection.faceIndex
        
        // 计算全局面索引（考虑多个网格的情况）
        const globalFaceIndex = this.calculateGlobalFaceIndex(mesh, faceIndex)
        
        console.log(`射线投射命中:`)
        console.log(`  - 网格: ${mesh.name || '未命名'}`)
        console.log(`  - 局部面索引: ${faceIndex}`)
        console.log(`  - 全局面索引: ${globalFaceIndex}`)
        console.log(`  - 交点坐标: (${intersection.point.x.toFixed(3)}, ${intersection.point.y.toFixed(3)}, ${intersection.point.z.toFixed(3)})`)
        
        // 添加面到选择集合
        this.meshSelector.toggleFace(globalFaceIndex)
        
        // 触发回调
        this.onFaceClick(globalFaceIndex)
        
        // 更新高亮显示
        this.updateHighlightDisplay()
      } else {
        console.warn('射线投射命中但没有面信息')
      }
    } else {
      console.log('射线投射未命中任何对象')
    }
  }

  /**
   * 计算全局面索引
   * 在多网格模型中，需要将局部面索引转换为全局索引
   */
  private calculateGlobalFaceIndex(targetMesh: THREE.Mesh, localFaceIndex: number): number {
    if (!this.currentModel) return localFaceIndex

    let globalIndex = 0
    let found = false

    this.currentModel.traverse((child) => {
      if (child instanceof THREE.Mesh && child.geometry) {
        if (child === targetMesh) {
          globalIndex += localFaceIndex
          found = true
          return // 找到目标网格，停止遍历
        }
        
        // 累加之前网格的面数
        const geometry = child.geometry
        if (geometry.index) {
          globalIndex += geometry.index.count / 3 // 三角面
        } else if (geometry.attributes.position) {
          globalIndex += geometry.attributes.position.count / 3 // 非索引几何体
        }
      }
    })

    if (!found) {
      console.warn('未找到目标网格，使用局部索引')
      return localFaceIndex
    }

    return globalIndex
  }

  /**
   * 更新高亮显示
   */
  private updateHighlightDisplay(): void {
    const stats = this.meshSelector.getSelectionStats()
    console.log(`当前选择统计: ${stats.count} 个面`)
  }

  /**
   * 动画循环
   */
  private animate(): void {
    requestAnimationFrame(this.animate.bind(this))
    
    // 更新控制器
    this.controls.update()
    
    // 渲染场景
    this.renderer.render(this.scene, this.camera)
  }

  /**
   * 加载3D模型
   */
  async loadModel(url: string): Promise<void> {
    try {
      console.log(`开始加载模型: ${url}`)
      
      const gltf = await new Promise<any>((resolve, reject) => {
        this.gltfLoader.load(
          url,
          (gltf) => resolve(gltf),
          (progress) => {
            const percent = (progress.loaded / progress.total) * 100
            console.log(`加载进度: ${percent.toFixed(1)}%`)
          },
          (error) => reject(error)
        )
      })

      // 移除之前的模型
      if (this.currentModel) {
        this.scene.remove(this.currentModel)
      }

      // 添加新模型到场景
      this.currentModel = gltf.scene
      if (this.currentModel) {
        this.scene.add(this.currentModel)
        
        // 设置网格选择器的模型引用
        this.meshSelector.setModel(this.currentModel)
      }

      // 设置模型属性
      if (this.currentModel) {
        this.currentModel.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = true
            child.receiveShadow = true
            
            // 确保材质正确设置
            if (child.material) {
              if (Array.isArray(child.material)) {
                child.material.forEach(mat => {
                  if (mat instanceof THREE.MeshStandardMaterial) {
                    mat.needsUpdate = true
                  }
                })
              } else if (child.material instanceof THREE.MeshStandardMaterial) {
                child.material.needsUpdate = true
              }
            }
          }
        })

        // 自动调整相机位置以适应模型
        this.fitCameraToModel()
      }
      
      console.log('模型加载完成')
      
    } catch (error) {
      console.error('模型加载失败:', error)
      throw new Error(`无法加载模型 ${url}: ${error}`)
    }
  }

  /**
   * 调整相机位置以适应模型
   */
  private fitCameraToModel(): void {
    if (!this.currentModel) return

    const box = new THREE.Box3()
    box.setFromObject(this.currentModel)
    const size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())

    // 计算合适的相机距离
    const maxDim = Math.max(size.x, size.y, size.z)
    const fov = this.camera.fov * (Math.PI / 180)
    const cameraDistance = Math.abs(maxDim / (2 * Math.tan(fov / 2))) * 1.5

    // 设置相机位置
    this.camera.position.copy(center)
    this.camera.position.x += cameraDistance
    this.camera.position.y += cameraDistance * 0.5
    this.camera.position.z += cameraDistance

    // 更新控制器目标
    this.controls.target.copy(center)
    this.controls.update()

    console.log(`模型边界框: ${size.x.toFixed(2)} x ${size.y.toFixed(2)} x ${size.z.toFixed(2)}`)
    console.log(`相机距离: ${cameraDistance.toFixed(2)}`)
  }

  /**
   * 启用面选择功能
   */
  enableSelection(): void {
    this.selectionEnabled = true
    this.renderer.domElement.style.cursor = 'crosshair'
    console.log('面选择功能已启用')
  }

  /**
   * 禁用面选择功能
   */
  disableSelection(): void {
    this.selectionEnabled = false
    this.renderer.domElement.style.cursor = 'default'
    console.log('面选择功能已禁用')
  }

  /**
   * 高亮显示指定面
   */
  highlightFaces(indices: number[]): void {
    // 清除之前的选择
    this.meshSelector.clearSelection()
    
    // 添加新的面选择
    this.meshSelector.addFaces(indices)
    
    console.log(`高亮面索引: [${indices.join(', ')}]`)
  }

  /**
   * 清除高亮显示
   */
  clearHighlight(): void {
    const previousCount = this.meshSelector.selectedFaces.length
    this.meshSelector.clearSelection()
    
    console.log(`已清除 ${previousCount} 个高亮显示`)
  }

  /**
   * 获取网格选择器实例
   */
  getMeshSelector(): MeshSelector {
    return this.meshSelector
  }

  /**
   * 获取当前加载的模型
   */
  getCurrentModel(): THREE.Group | null {
    return this.currentModel
  }

  /**
   * 获取场景对象（用于调试）
   */
  getScene(): THREE.Scene {
    return this.scene
  }

  /**
   * 获取相机对象（用于调试）
   */
  getCamera(): THREE.PerspectiveCamera {
    return this.camera
  }

  /**
   * 获取渲染器对象（用于调试）
   */
  getRenderer(): THREE.WebGLRenderer {
    return this.renderer
  }

  /**
   * 销毁查看器，释放资源
   */
  dispose(): void {
    // 停止动画循环
    // 注意：这里需要在实际项目中实现动画循环的停止机制
    
    // 移除事件监听器
    window.removeEventListener('resize', this.onWindowResize.bind(this))
    this.renderer.domElement.removeEventListener('click', this.onMouseClick.bind(this))
    
    // 释放Three.js资源
    this.meshSelector.dispose()
    this.controls.dispose()
    this.renderer.dispose()
    
    // 清理场景中的对象
    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose()
        if (Array.isArray(object.material)) {
          object.material.forEach(material => material.dispose())
        } else {
          object.material.dispose()
        }
      }
    })
    
    console.log('3D查看器已销毁')
  }
}