import { Annotation, CreateAnnotationRequest, AnnotationEditor as IAnnotationEditor } from '../types/interfaces'
import { APIClient } from '../api/client'

/**
 * 标注编辑器组件
 * 负责标注的创建、编辑和删除功能
 */
export class AnnotationEditor implements IAnnotationEditor {
  private container: HTMLElement
  private apiClient: APIClient
  private currentAnnotation: Annotation | null = null
  private isEditing: boolean = false
  
  // 回调函数
  public onAnnotationSaved: (annotation: Annotation) => void = () => {}
  public onAnnotationDeleted: (annotationId: string) => void = () => {}
  public onCancel: () => void = () => {}

  constructor(container: HTMLElement, apiClient: APIClient) {
    this.container = container
    this.apiClient = apiClient
    this.render()
    this.setupEventListeners()
  }

  /**
   * 渲染标注编辑器界面
   */
  private render(): void {
    this.container.innerHTML = `
      <div class="annotation-editor" style="padding: 1rem; background: #f8f9fa; border-radius: 4px; border: 1px solid #dee2e6;">
        <div class="editor-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h4 style="margin: 0; color: #495057;">
            <span id="editor-title">创建标注</span>
          </h4>
          <button id="close-editor-btn" style="background: none; border: none; font-size: 1.2rem; cursor: pointer; color: #6c757d; padding: 0.25rem;">
            ×
          </button>
        </div>
        
        <form id="annotation-form" style="display: flex; flex-direction: column; gap: 1rem;">
          <!-- 语义标签输入 -->
          <div class="form-group">
            <label for="semantic-label" style="display: block; margin-bottom: 0.5rem; font-weight: 600; color: #495057;">
              语义标签 <span style="color: #dc3545;">*</span>
            </label>
            <input 
              type="text" 
              id="semantic-label" 
              name="label"
              required 
              placeholder="例如: 阳台, 窗户, 门, 屋顶"
              style="width: 100%; padding: 0.75rem; border: 1px solid #ced4da; border-radius: 4px; font-size: 0.9rem; box-sizing: border-box;"
              maxlength="50"
            >
            <small style="color: #6c757d; font-size: 0.8rem;">请输入简洁的语义标签（最多50字符）</small>
          </div>

          <!-- 用户名输入 -->
          <div class="form-group">
            <label for="author-name" style="display: block; margin-bottom: 0.5rem; font-weight: 600; color: #495057;">
              用户名 <span style="color: #dc3545;">*</span>
            </label>
            <input 
              type="text" 
              id="author-name" 
              name="author"
              required 
              placeholder="请输入您的姓名"
              style="width: 100%; padding: 0.75rem; border: 1px solid #ced4da; border-radius: 4px; font-size: 0.9rem; box-sizing: border-box;"
              maxlength="30"
            >
            <small style="color: #6c757d; font-size: 0.8rem;">用于标识标注作者（最多30字符）</small>
          </div>

          <!-- 注释文本区域 -->
          <div class="form-group">
            <label for="annotation-note" style="display: block; margin-bottom: 0.5rem; font-weight: 600; color: #495057;">
              注释 <span style="color: #6c757d; font-weight: normal;">(可选)</span>
            </label>
            <textarea 
              id="annotation-note" 
              name="note"
              placeholder="添加详细描述、观察或备注..."
              style="width: 100%; padding: 0.75rem; border: 1px solid #ced4da; border-radius: 4px; font-size: 0.9rem; resize: vertical; min-height: 80px; box-sizing: border-box;"
              maxlength="500"
            ></textarea>
            <small style="color: #6c757d; font-size: 0.8rem;">可选的详细描述（最多500字符）</small>
          </div>

          <!-- 选择信息显示 -->
          <div class="selection-info" style="padding: 0.75rem; background: #e9ecef; border-radius: 4px; border-left: 4px solid #007bff;">
            <div style="font-weight: 600; color: #495057; margin-bottom: 0.5rem;">选择信息</div>
            <div style="font-size: 0.9rem; color: #6c757d;">
              已选择面数: <span id="selected-faces-count" style="font-weight: 600; color: #007bff;">0</span>
            </div>
            <div id="selection-details" style="font-size: 0.8rem; color: #6c757d; margin-top: 0.25rem;">
              请先在3D模型上选择要标注的面
            </div>
          </div>

          <!-- 操作按钮 -->
          <div class="form-actions" style="display: flex; gap: 0.5rem; margin-top: 0.5rem;">
            <button 
              type="submit" 
              id="save-annotation-btn"
              style="flex: 1; background: #28a745; color: white; border: none; padding: 0.75rem; border-radius: 4px; cursor: pointer; font-weight: 600; font-size: 0.9rem;"
              disabled
            >
              <span id="save-btn-text">保存标注</span>
            </button>
            <button 
              type="button" 
              id="cancel-annotation-btn"
              style="background: #6c757d; color: white; border: none; padding: 0.75rem 1rem; border-radius: 4px; cursor: pointer; font-weight: 600; font-size: 0.9rem;"
            >
              取消
            </button>
          </div>

          <!-- 删除按钮（仅在编辑模式显示） -->
          <div id="delete-section" style="display: none; border-top: 1px solid #dee2e6; padding-top: 1rem; margin-top: 0.5rem;">
            <button 
              type="button" 
              id="delete-annotation-btn"
              style="width: 100%; background: #dc3545; color: white; border: none; padding: 0.75rem; border-radius: 4px; cursor: pointer; font-weight: 600; font-size: 0.9rem;"
            >
              删除标注
            </button>
          </div>
        </form>

        <!-- 加载状态指示器 -->
        <div id="loading-indicator" style="display: none; text-align: center; padding: 1rem; color: #6c757d;">
          <div style="margin-bottom: 0.5rem;">正在保存...</div>
          <div style="width: 100%; height: 4px; background: #e9ecef; border-radius: 2px; overflow: hidden;">
            <div style="width: 0%; height: 100%; background: #007bff; animation: loading 1.5s ease-in-out infinite;" id="progress-bar"></div>
          </div>
        </div>
      </div>

      <style>
        @keyframes loading {
          0% { width: 0%; }
          50% { width: 70%; }
          100% { width: 100%; }
        }
        
        .annotation-editor input:focus,
        .annotation-editor textarea:focus {
          outline: none;
          border-color: #007bff;
          box-shadow: 0 0 0 2px rgba(0, 123, 255, 0.25);
        }
        
        .annotation-editor button:hover:not(:disabled) {
          opacity: 0.9;
          transform: translateY(-1px);
        }
        
        .annotation-editor button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none;
        }
        
        .form-group small {
          display: block;
          margin-top: 0.25rem;
        }
      </style>
    `
  }

  /**
   * 设置事件监听器
   */
  private setupEventListeners(): void {
    const form = this.container.querySelector('#annotation-form') as HTMLFormElement
    const closeBtn = this.container.querySelector('#close-editor-btn') as HTMLButtonElement
    const cancelBtn = this.container.querySelector('#cancel-annotation-btn') as HTMLButtonElement
    const deleteBtn = this.container.querySelector('#delete-annotation-btn') as HTMLButtonElement
    const labelInput = this.container.querySelector('#semantic-label') as HTMLInputElement
    const authorInput = this.container.querySelector('#author-name') as HTMLInputElement

    // 表单提交
    form.addEventListener('submit', (e) => {
      e.preventDefault()
      this.handleSubmit()
    })

    // 关闭按钮
    closeBtn.addEventListener('click', () => {
      this.handleCancel()
    })

    // 取消按钮
    cancelBtn.addEventListener('click', () => {
      this.handleCancel()
    })

    // 删除按钮
    deleteBtn.addEventListener('click', () => {
      this.handleDelete()
    })

    // 输入验证
    labelInput.addEventListener('input', () => {
      this.validateForm()
    })

    authorInput.addEventListener('input', () => {
      this.validateForm()
    })

    // 初始验证
    this.validateForm()
  }

  /**
   * 验证表单并更新保存按钮状态
   */
  private validateForm(): void {
    const labelInput = this.container.querySelector('#semantic-label') as HTMLInputElement
    const authorInput = this.container.querySelector('#author-name') as HTMLInputElement
    const saveBtn = this.container.querySelector('#save-annotation-btn') as HTMLButtonElement
    const facesCount = this.container.querySelector('#selected-faces-count') as HTMLElement

    const hasLabel = labelInput.value.trim().length > 0
    const hasAuthor = authorInput.value.trim().length > 0
    const hasFaces = parseInt(facesCount.textContent || '0') > 0

    const isValid = hasLabel && hasAuthor && hasFaces
    saveBtn.disabled = !isValid

    // 更新保存按钮文本
    const saveBtnText = this.container.querySelector('#save-btn-text') as HTMLElement
    if (this.isEditing) {
      saveBtnText.textContent = '更新标注'
    } else {
      saveBtnText.textContent = '保存标注'
    }
  }

  /**
   * 处理表单提交
   */
  private async handleSubmit(): Promise<void> {
    const formData = new FormData(this.container.querySelector('#annotation-form') as HTMLFormElement)
    const label = (formData.get('label') as string).trim()
    const author = (formData.get('author') as string).trim()
    const note = (formData.get('note') as string).trim()

    if (!label || !author) {
      this.showError('请填写必填字段')
      return
    }

    const facesCount = parseInt(this.container.querySelector('#selected-faces-count')?.textContent || '0')
    if (facesCount === 0) {
      this.showError('请先选择要标注的面')
      return
    }

    try {
      this.showLoading(true)

      if (this.isEditing && this.currentAnnotation) {
        // 编辑现有标注
        const updates: Partial<Annotation> = {
          label,
          note: note || undefined
        }
        await this.editAnnotation(this.currentAnnotation.id, updates)
      } else {
        // 创建新标注
        const faces = this.getSelectedFaces()
        const annotation = this.createAnnotation(faces, label, note || undefined)
        await this.saveAnnotation(annotation)
      }

    } catch (error) {
      console.error('保存标注失败:', error)
      this.showError(error instanceof Error ? error.message : '保存失败')
    } finally {
      this.showLoading(false)
    }
  }

  /**
   * 处理取消操作
   */
  private handleCancel(): void {
    this.resetForm()
    this.onCancel()
  }

  /**
   * 处理删除操作
   */
  private async handleDelete(): Promise<void> {
    if (!this.currentAnnotation) return

    const confirmed = confirm(`确定要删除标注 "${this.currentAnnotation.label}" 吗？此操作不可撤销。`)
    if (!confirmed) return

    try {
      this.showLoading(true)
      await this.deleteAnnotation(this.currentAnnotation.id)
    } catch (error) {
      console.error('删除标注失败:', error)
      this.showError(error instanceof Error ? error.message : '删除失败')
    } finally {
      this.showLoading(false)
    }
  }

  /**
   * 显示/隐藏加载状态
   */
  private showLoading(show: boolean): void {
    const form = this.container.querySelector('#annotation-form') as HTMLElement
    const loading = this.container.querySelector('#loading-indicator') as HTMLElement

    if (show) {
      form.style.display = 'none'
      loading.style.display = 'block'
    } else {
      form.style.display = 'flex'
      loading.style.display = 'none'
    }
  }

  /**
   * 显示错误消息
   */
  private showError(message: string): void {
    // 创建临时错误消息
    const errorDiv = document.createElement('div')
    errorDiv.style.cssText = `
      position: fixed; top: 20px; right: 20px; z-index: 1000;
      background: #dc3545; color: white; padding: 1rem; border-radius: 4px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1); font-weight: 600;
      max-width: 300px;
    `
    errorDiv.textContent = message

    document.body.appendChild(errorDiv)

    // 3秒后自动移除
    setTimeout(() => {
      if (document.body.contains(errorDiv)) {
        document.body.removeChild(errorDiv)
      }
    }, 3000)
  }

  /**
   * 重置表单
   */
  private resetForm(): void {
    const form = this.container.querySelector('#annotation-form') as HTMLFormElement
    form.reset()
    this.currentAnnotation = null
    this.isEditing = false
    
    // 重置界面状态
    const title = this.container.querySelector('#editor-title') as HTMLElement
    title.textContent = '创建标注'
    
    const deleteSection = this.container.querySelector('#delete-section') as HTMLElement
    deleteSection.style.display = 'none'
    
    this.updateSelectionDisplay(0, [])
    this.validateForm()
  }

  /**
   * 更新选择信息显示
   */
  public updateSelectionDisplay(count: number, faces: number[]): void {
    const countElement = this.container.querySelector('#selected-faces-count') as HTMLElement
    const detailsElement = this.container.querySelector('#selection-details') as HTMLElement

    countElement.textContent = count.toString()

    if (count === 0) {
      detailsElement.textContent = '请先在3D模型上选择要标注的面'
      detailsElement.style.color = '#6c757d'
    } else {
      detailsElement.innerHTML = `
        <div style="color: #28a745;">已选择 ${count} 个面</div>
        <div style="font-size: 0.75rem; margin-top: 0.25rem;">
          面索引: ${faces.length <= 10 ? faces.join(', ') : `${faces.slice(0, 5).join(', ')} ... ${faces.slice(-5).join(', ')}`}
        </div>
      `
    }

    this.validateForm()
  }

  /**
   * 获取当前选择的面索引（需要外部提供）
   */
  private getSelectedFaces(): number[] {
    // 这个方法需要与外部的面选择器集成
    // 从选择信息显示中获取当前选择的面数
    const facesCount = parseInt(this.container.querySelector('#selected-faces-count')?.textContent || '0')
    if (facesCount === 0) {
      return []
    }
    
    // 实际项目中，这里应该从MeshSelector获取真实的面索引
    // 暂时使用模拟数据
    return this.currentSelectedFaces || []
  }

  private currentSelectedFaces: number[] = []

  /**
   * 设置选择的面索引（由外部调用）
   */
  public setSelectedFaces(faces: number[]): void {
    this.currentSelectedFaces = [...faces]
    this.updateSelectionDisplay(faces.length, faces)
  }

  /**
   * 开始编辑现有标注
   */
  public startEditing(annotation: Annotation): void {
    this.currentAnnotation = annotation
    this.isEditing = true

    // 填充表单
    const labelInput = this.container.querySelector('#semantic-label') as HTMLInputElement
    const authorInput = this.container.querySelector('#author-name') as HTMLInputElement
    const noteInput = this.container.querySelector('#annotation-note') as HTMLTextAreaElement

    labelInput.value = annotation.label
    authorInput.value = annotation.author
    noteInput.value = annotation.note || ''

    // 更新界面状态
    const title = this.container.querySelector('#editor-title') as HTMLElement
    title.textContent = '编辑标注'

    const deleteSection = this.container.querySelector('#delete-section') as HTMLElement
    deleteSection.style.display = 'block'

    // 更新选择信息
    this.updateSelectionDisplay(annotation.faces.length, annotation.faces)
  }

  // 实现 IAnnotationEditor 接口方法

  /**
   * 创建标注
   */
  createAnnotation(faces: number[], label: string, note?: string): Annotation {
    const now = new Date().toISOString()
    const authorInput = this.container.querySelector('#author-name') as HTMLInputElement
    const author = authorInput.value.trim()

    return {
      id: `ann_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      label: label.trim(),
      faces: [...faces],
      author,
      timestamp: now,
      note: note?.trim(),
      visible: true
    }
  }

  /**
   * 编辑标注
   */
  async editAnnotation(id: string, updates: Partial<Annotation>): Promise<void> {
    if (!this.currentAnnotation) {
      throw new Error('没有正在编辑的标注')
    }

    // 更新本地标注对象
    Object.assign(this.currentAnnotation, updates)

    // 这里应该调用API更新服务器端数据
    // 暂时模拟API调用
    await new Promise(resolve => setTimeout(resolve, 500))

    console.log('标注更新成功:', this.currentAnnotation)
    this.onAnnotationSaved(this.currentAnnotation)
    this.resetForm()
  }

  /**
   * 删除标注
   */
  async deleteAnnotation(id: string): Promise<void> {
    // 这里应该调用API删除服务器端数据
    // 暂时模拟API调用
    await new Promise(resolve => setTimeout(resolve, 500))

    console.log('标注删除成功:', id)
    this.onAnnotationDeleted(id)
    this.resetForm()
  }

  /**
   * 保存标注
   */
  async saveAnnotation(annotation: Annotation): Promise<void> {
    // 这里应该调用API保存到服务器
    // 暂时模拟API调用
    await new Promise(resolve => setTimeout(resolve, 1000))

    console.log('标注保存成功:', annotation)
    this.onAnnotationSaved(annotation)
    this.resetForm()
  }

  /**
   * 显示编辑器
   */
  public show(): void {
    this.container.style.display = 'block'
  }

  /**
   * 隐藏编辑器
   */
  public hide(): void {
    this.container.style.display = 'none'
    this.resetForm()
  }

  /**
   * 获取当前编辑的标注
   */
  public getCurrentAnnotation(): Annotation | null {
    return this.currentAnnotation
  }

  /**
   * 检查是否处于编辑模式
   */
  public isEditingMode(): boolean {
    return this.isEditing
  }
}