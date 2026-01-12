import { UserManager } from './UserManager'
import { User } from '../types/user'

/**
 * 用户登录面板组件
 * 提供简单的用户身份识别界面
 */
export class UserLoginPanel {
  private container: HTMLElement
  private userManager: UserManager
  private isVisible: boolean = false

  constructor(container: HTMLElement, userManager: UserManager) {
    this.container = container
    this.userManager = userManager
    this.initialize()
  }

  /**
   * 初始化登录面板
   */
  private initialize(): void {
    this.render()
    this.setupEventHandlers()

    // 监听用户登录/登出事件
    this.userManager.onUserLogin = (user: User) => {
      this.onUserLogin(user)
    }

    this.userManager.onUserLogout = () => {
      this.onUserLogout()
    }

    // 如果用户已登录，显示用户信息
    if (this.userManager.isLoggedIn()) {
      this.showUserInfo()
    } else {
      this.showLoginForm()
    }
  }

  /**
   * 渲染登录面板
   */
  private render(): void {
    this.container.innerHTML = `
      <div id="user-login-panel" style="background: white; border: 1px solid #ddd; border-radius: 8px; padding: 1rem; margin-bottom: 1rem;">
        <div id="login-content">
          <!-- 登录内容将在这里动态生成 -->
        </div>
      </div>
    `
  }

  /**
   * 显示登录表单
   */
  private showLoginForm(): void {
    const loginContent = document.getElementById('login-content')!
    loginContent.innerHTML = `
      <h4 style="margin: 0 0 1rem 0; color: #2c3e50;">用户身份识别</h4>
      <form id="login-form">
        <div style="margin-bottom: 1rem;">
          <label for="username" style="display: block; margin-bottom: 0.5rem; font-weight: bold; color: #555;">
            用户名 <span style="color: #e74c3c;">*</span>
          </label>
          <input 
            type="text" 
            id="username" 
            name="username" 
            required 
            placeholder="请输入您的用户名"
            style="width: 100%; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px; font-size: 0.9rem;"
          />
        </div>
        
        <div style="margin-bottom: 1rem;">
          <label for="displayName" style="display: block; margin-bottom: 0.5rem; font-weight: bold; color: #555;">
            显示名称
          </label>
          <input 
            type="text" 
            id="displayName" 
            name="displayName" 
            placeholder="可选，用于显示的名称"
            style="width: 100%; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px; font-size: 0.9rem;"
          />
        </div>
        
        <div style="margin-bottom: 1rem;">
          <label for="email" style="display: block; margin-bottom: 0.5rem; font-weight: bold; color: #555;">
            邮箱
          </label>
          <input 
            type="email" 
            id="email" 
            name="email" 
            placeholder="可选，用于联系"
            style="width: 100%; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px; font-size: 0.9rem;"
          />
        </div>
        
        <button 
          type="submit" 
          id="login-btn"
          style="width: 100%; background: #3498db; color: white; border: none; padding: 0.75rem; border-radius: 4px; cursor: pointer; font-size: 0.9rem; font-weight: bold;"
        >
          开始标注
        </button>
      </form>
      
      <div id="login-error" style="margin-top: 1rem; padding: 0.5rem; background: #f8d7da; color: #721c24; border-radius: 4px; display: none;">
        <!-- 错误信息将在这里显示 -->
      </div>
      
      <div style="margin-top: 1rem; padding: 0.75rem; background: #e8f4f8; border-radius: 4px; font-size: 0.8rem; color: #2c3e50;">
        <strong>说明：</strong> 这是一个简单的身份识别系统，用于区分不同用户的标注。您的信息将保存在本地浏览器中。
      </div>
    `
  }

  /**
   * 显示用户信息
   */
  private showUserInfo(): void {
    const user = this.userManager.getCurrentUser()
    const session = this.userManager.getCurrentSession()
    
    if (!user || !session) {
      this.showLoginForm()
      return
    }

    const loginContent = document.getElementById('login-content')!
    loginContent.innerHTML = `
      <h4 style="margin: 0 0 1rem 0; color: #2c3e50;">当前用户</h4>
      
      <div style="background: #e8f5e8; border: 1px solid #c3e6c3; border-radius: 4px; padding: 1rem; margin-bottom: 1rem;">
        <div style="display: flex; align-items: center; margin-bottom: 0.5rem;">
          <div style="width: 40px; height: 40px; background: #27ae60; color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; margin-right: 1rem;">
            ${user.displayName.charAt(0).toUpperCase()}
          </div>
          <div>
            <div style="font-weight: bold; color: #2c3e50;">${user.displayName}</div>
            <div style="font-size: 0.8rem; color: #666;">@${user.username}</div>
          </div>
        </div>
        
        ${user.email ? `<div style="font-size: 0.8rem; color: #666; margin-bottom: 0.5rem;">📧 ${user.email}</div>` : ''}
        
        <div style="font-size: 0.8rem; color: #666;">
          <div>会话开始: ${new Date(session.startTime).toLocaleString('zh-CN')}</div>
          <div>最后活动: ${new Date(user.lastActiveAt).toLocaleString('zh-CN')}</div>
        </div>
      </div>
      
      <div style="display: flex; gap: 0.5rem;">
        <button 
          id="view-history-btn"
          style="flex: 1; background: #9b59b6; color: white; border: none; padding: 0.5rem; border-radius: 4px; cursor: pointer; font-size: 0.8rem;"
        >
          查看历史
        </button>
        <button 
          id="logout-btn"
          style="flex: 1; background: #e74c3c; color: white; border: none; padding: 0.5rem; border-radius: 4px; cursor: pointer; font-size: 0.8rem;"
        >
          切换用户
        </button>
      </div>
      
      <div id="user-stats" style="margin-top: 1rem; padding: 0.75rem; background: #f8f9fa; border-radius: 4px; font-size: 0.8rem;">
        <div style="font-weight: bold; margin-bottom: 0.5rem;">快速统计</div>
        <div id="stats-content">正在加载统计信息...</div>
      </div>
    `

    // 加载用户统计信息
    this.loadUserStats(user.id)
  }

  /**
   * 设置事件处理器
   */
  private setupEventHandlers(): void {
    // 使用事件委托处理动态生成的元素
    this.container.addEventListener('submit', (e) => {
      if ((e.target as HTMLElement).id === 'login-form') {
        e.preventDefault()
        this.handleLogin()
      }
    })

    this.container.addEventListener('click', (e) => {
      const target = e.target as HTMLElement
      
      if (target.id === 'logout-btn') {
        this.handleLogout()
      } else if (target.id === 'view-history-btn') {
        this.showUserHistory()
      }
    })
  }

  /**
   * 处理用户登录
   */
  private async handleLogin(): Promise<void> {
    const form = document.getElementById('login-form') as HTMLFormElement
    const formData = new FormData(form)
    const errorDiv = document.getElementById('login-error')!
    const loginBtn = document.getElementById('login-btn') as HTMLButtonElement

    try {
      // 显示加载状态
      loginBtn.textContent = '正在登录...'
      loginBtn.disabled = true
      errorDiv.style.display = 'none'

      // 验证输入
      const username = formData.get('username') as string
      if (!username || username.trim().length === 0) {
        throw new Error('请输入用户名')
      }

      if (username.trim().length < 2) {
        throw new Error('用户名至少需要2个字符')
      }

      // 执行登录
      await this.userManager.login({
        username: username.trim(),
        displayName: (formData.get('displayName') as string)?.trim() || undefined,
        email: (formData.get('email') as string)?.trim() || undefined
      })

    } catch (error) {
      console.error('登录失败:', error)
      
      // 显示错误信息
      errorDiv.textContent = error instanceof Error ? error.message : '登录失败，请重试'
      errorDiv.style.display = 'block'
      
      // 恢复按钮状态
      loginBtn.textContent = '开始标注'
      loginBtn.disabled = false
    }
  }

  /**
   * 处理用户登出
   */
  private async handleLogout(): Promise<void> {
    try {
      await this.userManager.logout()
    } catch (error) {
      console.error('登出失败:', error)
      // 即使登出失败，也强制显示登录表单
      this.showLoginForm()
    }
  }

  /**
   * 用户登录成功回调
   */
  private onUserLogin(user: User): void {
    console.log('用户登录成功，更新UI:', user.username)
    this.showUserInfo()
  }

  /**
   * 用户登出回调
   */
  private onUserLogout(): void {
    console.log('用户已登出，显示登录表单')
    this.showLoginForm()
  }

  /**
   * 加载用户统计信息
   */
  private async loadUserStats(userId: string): Promise<void> {
    const statsContent = document.getElementById('stats-content')
    if (!statsContent) return

    try {
      const stats = await this.userManager.getUserStats(userId)
      
      statsContent.innerHTML = `
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem;">
          <div>标注数: <strong>${stats.annotationCount}</strong></div>
          <div>层数: <strong>${stats.layerCount}</strong></div>
          <div>协作次数: <strong>${stats.collaborationCount}</strong></div>
          <div>平均标注: <strong>${stats.averageAnnotationsPerSession.toFixed(1)}</strong></div>
        </div>
        ${stats.mostUsedLabels.length > 0 ? `
          <div style="margin-top: 0.5rem;">
            <div style="font-weight: bold;">常用标签:</div>
            <div style="margin-top: 0.25rem;">
              ${stats.mostUsedLabels.slice(0, 3).map(item => 
                `<span style="background: #e3f2fd; padding: 0.2rem 0.4rem; border-radius: 3px; font-size: 0.7rem; margin-right: 0.25rem;">${item.label} (${item.count})</span>`
              ).join('')}
            </div>
          </div>
        ` : ''}
      `
    } catch (error) {
      console.error('加载用户统计失败:', error)
      statsContent.innerHTML = '<div style="color: #666;">统计信息暂不可用</div>'
    }
  }

  /**
   * 显示用户历史
   */
  private async showUserHistory(): Promise<void> {
    const user = this.userManager.getCurrentUser()
    if (!user) return

    try {
      const history = await this.userManager.getUserHistory(user.id)
      
      // 创建历史弹窗
      const modal = document.createElement('div')
      modal.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
        background: rgba(0,0,0,0.5); z-index: 1000; 
        display: flex; align-items: center; justify-content: center;
      `
      
      modal.innerHTML = `
        <div style="background: white; border-radius: 8px; padding: 2rem; max-width: 500px; max-height: 80vh; overflow-y: auto;">
          <h3 style="margin: 0 0 1rem 0;">标注历史 - ${user.displayName}</h3>
          
          <div style="margin-bottom: 1rem;">
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem;">
              <div style="text-align: center; padding: 1rem; background: #f8f9fa; border-radius: 4px;">
                <div style="font-size: 1.5rem; font-weight: bold; color: #3498db;">${history.totalAnnotations}</div>
                <div style="font-size: 0.8rem; color: #666;">总标注数</div>
              </div>
              <div style="text-align: center; padding: 1rem; background: #f8f9fa; border-radius: 4px;">
                <div style="font-size: 1.5rem; font-weight: bold; color: #27ae60;">${history.totalLayers}</div>
                <div style="font-size: 0.8rem; color: #666;">总层数</div>
              </div>
            </div>
            
            <div style="font-size: 0.8rem; color: #666;">
              <div>首次标注: ${new Date(history.firstAnnotationDate).toLocaleString('zh-CN')}</div>
              <div>最近标注: ${new Date(history.lastAnnotationDate).toLocaleString('zh-CN')}</div>
            </div>
          </div>
          
          ${Object.keys(history.annotationsByDate).length > 0 ? `
            <div style="margin-bottom: 1rem;">
              <h4 style="margin: 0 0 0.5rem 0;">每日标注统计</h4>
              <div style="max-height: 200px; overflow-y: auto; border: 1px solid #ddd; border-radius: 4px;">
                ${Object.entries(history.annotationsByDate)
                  .sort(([a], [b]) => b.localeCompare(a))
                  .slice(0, 10)
                  .map(([date, count]) => `
                    <div style="padding: 0.5rem; border-bottom: 1px solid #eee; display: flex; justify-content: space-between;">
                      <span>${new Date(date).toLocaleDateString('zh-CN')}</span>
                      <span style="font-weight: bold;">${count} 个标注</span>
                    </div>
                  `).join('')}
              </div>
            </div>
          ` : ''}
          
          <div style="text-align: right;">
            <button id="close-history-btn" style="background: #95a5a6; color: white; border: none; padding: 0.5rem 1rem; border-radius: 4px; cursor: pointer;">
              关闭
            </button>
          </div>
        </div>
      `
      
      document.body.appendChild(modal)
      
      // 关闭按钮事件
      modal.querySelector('#close-history-btn')?.addEventListener('click', () => {
        document.body.removeChild(modal)
      })
      
      // 点击背景关闭
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          document.body.removeChild(modal)
        }
      })
      
    } catch (error) {
      console.error('显示用户历史失败:', error)
      alert('无法加载用户历史，请稍后重试')
    }
  }

  /**
   * 获取当前用户信息（供外部调用）
   */
  getCurrentUser(): User | null {
    return this.userManager.getCurrentUser()
  }

  /**
   * 检查是否已登录（供外部调用）
   */
  isLoggedIn(): boolean {
    return this.userManager.isLoggedIn()
  }
}