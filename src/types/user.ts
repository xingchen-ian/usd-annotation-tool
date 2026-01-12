/**
 * 用户身份管理相关接口
 */

// 用户信息接口
export interface User {
  id: string
  username: string
  email?: string
  displayName: string
  createdAt: string
  lastActiveAt: string
}

// 用户会话接口
export interface UserSession {
  userId: string
  username: string
  displayName: string
  sessionId: string
  startTime: string
  isActive: boolean
}

// 用户标注历史接口
export interface UserAnnotationHistory {
  userId: string
  username: string
  totalAnnotations: number
  totalLayers: number
  firstAnnotationDate: string
  lastAnnotationDate: string
  annotationsByDate: { [date: string]: number }
  layersByProject: { [projectId: string]: string[] }
}

// 用户统计信息接口
export interface UserStats {
  userId: string
  username: string
  annotationCount: number
  layerCount: number
  collaborationCount: number // 与其他用户协作的次数
  averageAnnotationsPerSession: number
  mostUsedLabels: { label: string; count: number }[]
}

// 用户认证请求接口
export interface UserLoginRequest {
  username: string
  displayName?: string
  email?: string
}

// 用户认证响应接口
export interface UserLoginResponse {
  user: User
  session: UserSession
  token?: string // 可选的认证令牌
}

// 用户管理器接口
export interface UserManager {
  currentUser: User | null
  currentSession: UserSession | null
  
  // 用户认证
  login(request: UserLoginRequest): Promise<UserLoginResponse>
  logout(): Promise<void>
  
  // 用户信息管理
  getCurrentUser(): User | null
  getCurrentSession(): UserSession | null
  updateUserInfo(updates: Partial<User>): Promise<User>
  
  // 用户历史和统计
  getUserHistory(userId: string): Promise<UserAnnotationHistory>
  getUserStats(userId: string): Promise<UserStats>
  
  // 事件回调
  onUserLogin?: (user: User) => void
  onUserLogout?: () => void
  onSessionUpdate?: (session: UserSession) => void
}