import { 
  User, 
  UserSession, 
  UserAnnotationHistory, 
  UserStats, 
  UserLoginRequest, 
  UserLoginResponse,
  UserManager as IUserManager
} from '../types/user'
import { APIClient } from '../api/client'

/**
 * 用户身份管理器
 * 负责用户认证、会话管理和用户数据跟踪
 */
export class UserManager implements IUserManager {
  private _currentUser: User | null = null
  private _currentSession: UserSession | null = null
  private apiClient: APIClient
  private storageKey = 'usd-annotation-user'
  private sessionKey = 'usd-annotation-session'

  // 事件回调
  public onUserLogin?: (user: User) => void
  public onUserLogout?: () => void
  public onSessionUpdate?: (session: UserSession) => void

  constructor(apiClient: APIClient) {
    this.apiClient = apiClient
    this.loadFromStorage()
  }

  get currentUser(): User | null {
    return this._currentUser
  }

  get currentSession(): UserSession | null {
    return this._currentSession
  }

  /**
   * 用户登录/识别
   */
  async login(request: UserLoginRequest): Promise<UserLoginResponse> {
    try {
      // 生成用户ID（简单实现，实际项目中应该由后端生成）
      const userId = this.generateUserId(request.username)
      
      // 创建用户对象
      const user: User = {
        id: userId,
        username: request.username,
        email: request.email,
        displayName: request.displayName || request.username,
        createdAt: new Date().toISOString(),
        lastActiveAt: new Date().toISOString()
      }

      // 创建会话对象
      const session: UserSession = {
        userId: user.id,
        username: user.username,
        displayName: user.displayName,
        sessionId: this.generateSessionId(),
        startTime: new Date().toISOString(),
        isActive: true
      }

      // 保存到本地存储
      this._currentUser = user
      this._currentSession = session
      this.saveToStorage()

      // 通知后端用户登录（如果需要）
      try {
        await this.apiClient.post('/users/login', {
          user,
          session
        })
      } catch (error) {
        console.warn('后端用户登录通知失败:', error)
        // 不阻止前端登录流程
      }

      // 触发登录回调
      if (this.onUserLogin) {
        this.onUserLogin(user)
      }

      const response: UserLoginResponse = {
        user,
        session
      }

      console.log('用户登录成功:', user.username)
      return response

    } catch (error) {
      console.error('用户登录失败:', error)
      throw new Error(`登录失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  /**
   * 用户登出
   */
  async logout(): Promise<void> {
    try {
      // 通知后端用户登出
      if (this._currentSession) {
        try {
          await this.apiClient.post('/users/logout', {
            sessionId: this._currentSession.sessionId
          })
        } catch (error) {
          console.warn('后端用户登出通知失败:', error)
        }
      }

      // 清除本地数据
      this._currentUser = null
      this._currentSession = null
      this.clearStorage()

      // 触发登出回调
      if (this.onUserLogout) {
        this.onUserLogout()
      }

      console.log('用户已登出')

    } catch (error) {
      console.error('用户登出失败:', error)
      throw new Error(`登出失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  /**
   * 获取当前用户
   */
  getCurrentUser(): User | null {
    return this._currentUser
  }

  /**
   * 获取当前会话
   */
  getCurrentSession(): UserSession | null {
    return this._currentSession
  }

  /**
   * 更新用户信息
   */
  async updateUserInfo(updates: Partial<User>): Promise<User> {
    if (!this._currentUser) {
      throw new Error('没有当前用户')
    }

    try {
      // 更新本地用户信息
      const updatedUser: User = {
        ...this._currentUser,
        ...updates,
        lastActiveAt: new Date().toISOString()
      }

      this._currentUser = updatedUser
      this.saveToStorage()

      // 通知后端更新
      try {
        await this.apiClient.put(`/users/${updatedUser.id}`, updatedUser)
      } catch (error) {
        console.warn('后端用户信息更新失败:', error)
      }

      console.log('用户信息已更新:', updatedUser.username)
      return updatedUser

    } catch (error) {
      console.error('更新用户信息失败:', error)
      throw new Error(`更新失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  /**
   * 获取用户标注历史
   */
  async getUserHistory(userId: string): Promise<UserAnnotationHistory> {
    try {
      const response = await this.apiClient.get(`/users/${userId}/history`)
      return response.data as UserAnnotationHistory
    } catch (error) {
      console.error('获取用户历史失败:', error)
      
      // 返回默认历史数据
      return {
        userId,
        username: this._currentUser?.username || 'Unknown',
        totalAnnotations: 0,
        totalLayers: 0,
        firstAnnotationDate: new Date().toISOString(),
        lastAnnotationDate: new Date().toISOString(),
        annotationsByDate: {},
        layersByProject: {}
      }
    }
  }

  /**
   * 获取用户统计信息
   */
  async getUserStats(userId: string): Promise<UserStats> {
    try {
      const response = await this.apiClient.get(`/users/${userId}/stats`)
      return response.data as UserStats
    } catch (error) {
      console.error('获取用户统计失败:', error)
      
      // 返回默认统计数据
      return {
        userId,
        username: this._currentUser?.username || 'Unknown',
        annotationCount: 0,
        layerCount: 0,
        collaborationCount: 0,
        averageAnnotationsPerSession: 0,
        mostUsedLabels: []
      }
    }
  }

  /**
   * 更新会话活动时间
   */
  updateSessionActivity(): void {
    if (this._currentSession && this._currentUser) {
      this._currentUser.lastActiveAt = new Date().toISOString()
      this.saveToStorage()

      if (this.onSessionUpdate) {
        this.onSessionUpdate(this._currentSession)
      }
    }
  }

  /**
   * 检查用户是否已登录
   */
  isLoggedIn(): boolean {
    return this._currentUser !== null && this._currentSession !== null
  }

  /**
   * 获取用户显示名称
   */
  getUserDisplayName(): string {
    return this._currentUser?.displayName || this._currentUser?.username || '匿名用户'
  }

  /**
   * 生成用户ID
   */
  private generateUserId(username: string): string {
    const timestamp = Date.now()
    const hash = this.simpleHash(username)
    return `user_${hash}_${timestamp}`
  }

  /**
   * 生成会话ID
   */
  private generateSessionId(): string {
    const timestamp = Date.now()
    const random = Math.random().toString(36).substring(2)
    return `session_${timestamp}_${random}`
  }

  /**
   * 简单哈希函数
   */
  private simpleHash(str: string): string {
    let hash = 0
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash // 转换为32位整数
    }
    return Math.abs(hash).toString(36)
  }

  /**
   * 保存到本地存储
   */
  private saveToStorage(): void {
    try {
      if (this._currentUser) {
        localStorage.setItem(this.storageKey, JSON.stringify(this._currentUser))
      }
      if (this._currentSession) {
        localStorage.setItem(this.sessionKey, JSON.stringify(this._currentSession))
      }
    } catch (error) {
      console.warn('保存用户数据到本地存储失败:', error)
    }
  }

  /**
   * 从本地存储加载
   */
  private loadFromStorage(): void {
    try {
      const userStr = localStorage.getItem(this.storageKey)
      const sessionStr = localStorage.getItem(this.sessionKey)

      if (userStr) {
        this._currentUser = JSON.parse(userStr)
      }
      if (sessionStr) {
        this._currentSession = JSON.parse(sessionStr)
      }

      // 验证会话是否仍然有效（例如，检查是否过期）
      if (this._currentSession && this._currentUser) {
        const sessionAge = Date.now() - new Date(this._currentSession.startTime).getTime()
        const maxSessionAge = 24 * 60 * 60 * 1000 // 24小时

        if (sessionAge > maxSessionAge) {
          console.log('会话已过期，清除用户数据')
          this.clearStorage()
        } else {
          console.log('从本地存储恢复用户会话:', this._currentUser.username)
        }
      }
    } catch (error) {
      console.warn('从本地存储加载用户数据失败:', error)
      this.clearStorage()
    }
  }

  /**
   * 清除本地存储
   */
  private clearStorage(): void {
    try {
      localStorage.removeItem(this.storageKey)
      localStorage.removeItem(this.sessionKey)
    } catch (error) {
      console.warn('清除本地存储失败:', error)
    }
  }
}