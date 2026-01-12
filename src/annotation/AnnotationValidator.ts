import { Annotation, CreateAnnotationRequest } from '../types/interfaces'

/**
 * 标注数据验证器
 * 负责验证标注数据的完整性和有效性
 */
export class AnnotationValidator {
  
  /**
   * 验证标注对象的完整性
   */
  static validateAnnotation(annotation: Annotation): ValidationResult {
    const errors: string[] = []

    // 验证必填字段
    if (!annotation.id || typeof annotation.id !== 'string' || annotation.id.trim().length === 0) {
      errors.push('标注ID不能为空')
    }

    if (!annotation.label || typeof annotation.label !== 'string' || annotation.label.trim().length === 0) {
      errors.push('语义标签不能为空')
    } else if (annotation.label.trim().length > 50) {
      errors.push('语义标签长度不能超过50个字符')
    }

    if (!annotation.author || typeof annotation.author !== 'string' || annotation.author.trim().length === 0) {
      errors.push('作者姓名不能为空')
    } else if (annotation.author.trim().length > 30) {
      errors.push('作者姓名长度不能超过30个字符')
    }

    if (!annotation.timestamp || typeof annotation.timestamp !== 'string') {
      errors.push('时间戳不能为空')
    } else if (!this.isValidISO8601(annotation.timestamp)) {
      errors.push('时间戳格式无效，必须为ISO8601格式')
    }

    // 验证面索引数组
    if (!Array.isArray(annotation.faces)) {
      errors.push('面索引必须为数组')
    } else {
      if (annotation.faces.length === 0) {
        errors.push('面索引数组不能为空')
      }

      // 检查面索引的有效性
      for (let i = 0; i < annotation.faces.length; i++) {
        const faceIndex = annotation.faces[i]
        if (!Number.isInteger(faceIndex) || faceIndex < 0) {
          errors.push(`面索引[${i}]无效: ${faceIndex}，必须为非负整数`)
        }
      }

      // 检查重复的面索引
      const uniqueFaces = new Set(annotation.faces)
      if (uniqueFaces.size !== annotation.faces.length) {
        errors.push('面索引数组包含重复值')
      }
    }

    // 验证可选字段
    if (annotation.note !== undefined) {
      if (typeof annotation.note !== 'string') {
        errors.push('注释必须为字符串类型')
      } else if (annotation.note.length > 500) {
        errors.push('注释长度不能超过500个字符')
      }
    }

    if (annotation.color !== undefined) {
      if (typeof annotation.color !== 'string' || !this.isValidColor(annotation.color)) {
        errors.push('颜色值格式无效')
      }
    }

    if (typeof annotation.visible !== 'boolean') {
      errors.push('可见性标志必须为布尔值')
    }

    // 验证用户ID和会话ID（如果存在）
    if (annotation.userId !== undefined) {
      if (typeof annotation.userId !== 'string' || annotation.userId.trim().length === 0) {
        errors.push('用户ID格式无效')
      }
    }

    if (annotation.sessionId !== undefined) {
      if (typeof annotation.sessionId !== 'string' || annotation.sessionId.trim().length === 0) {
        errors.push('会话ID格式无效')
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  }

  /**
   * 验证创建标注请求的数据
   */
  static validateCreateRequest(request: CreateAnnotationRequest): ValidationResult {
    const errors: string[] = []

    // 验证必填字段
    if (!request.label || typeof request.label !== 'string' || request.label.trim().length === 0) {
      errors.push('语义标签不能为空')
    } else if (request.label.trim().length > 50) {
      errors.push('语义标签长度不能超过50个字符')
    }

    if (!request.author || typeof request.author !== 'string' || request.author.trim().length === 0) {
      errors.push('作者姓名不能为空')
    } else if (request.author.trim().length > 30) {
      errors.push('作者姓名长度不能超过30个字符')
    }

    if (!request.modelId || typeof request.modelId !== 'string' || request.modelId.trim().length === 0) {
      errors.push('模型ID不能为空')
    }

    // 验证面索引数组
    if (!Array.isArray(request.faces)) {
      errors.push('面索引必须为数组')
    } else {
      if (request.faces.length === 0) {
        errors.push('面索引数组不能为空')
      }

      // 检查面索引的有效性
      for (let i = 0; i < request.faces.length; i++) {
        const faceIndex = request.faces[i]
        if (!Number.isInteger(faceIndex) || faceIndex < 0) {
          errors.push(`面索引[${i}]无效: ${faceIndex}，必须为非负整数`)
        }
      }

      // 检查重复的面索引
      const uniqueFaces = new Set(request.faces)
      if (uniqueFaces.size !== request.faces.length) {
        errors.push('面索引数组包含重复值')
      }
    }

    // 验证可选字段
    if (request.note !== undefined) {
      if (typeof request.note !== 'string') {
        errors.push('注释必须为字符串类型')
      } else if (request.note.length > 500) {
        errors.push('注释长度不能超过500个字符')
      }
    }

    if (request.userId !== undefined) {
      if (typeof request.userId !== 'string' || request.userId.trim().length === 0) {
        errors.push('用户ID格式无效')
      }
    }

    if (request.sessionId !== undefined) {
      if (typeof request.sessionId !== 'string' || request.sessionId.trim().length === 0) {
        errors.push('会话ID格式无效')
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  }

  /**
   * 验证面索引数组的有效性
   */
  static validateFaceIndices(faces: number[], maxFaceIndex?: number): ValidationResult {
    const errors: string[] = []

    if (!Array.isArray(faces)) {
      errors.push('面索引必须为数组')
      return { isValid: false, errors }
    }

    if (faces.length === 0) {
      errors.push('面索引数组不能为空')
      return { isValid: false, errors }
    }

    // 检查每个面索引
    for (let i = 0; i < faces.length; i++) {
      const faceIndex = faces[i]
      
      if (!Number.isInteger(faceIndex)) {
        errors.push(`面索引[${i}]必须为整数: ${faceIndex}`)
        continue
      }

      if (faceIndex < 0) {
        errors.push(`面索引[${i}]不能为负数: ${faceIndex}`)
        continue
      }

      if (maxFaceIndex !== undefined && faceIndex >= maxFaceIndex) {
        errors.push(`面索引[${i}]超出范围: ${faceIndex} >= ${maxFaceIndex}`)
      }
    }

    // 检查重复值
    const uniqueFaces = new Set(faces)
    if (uniqueFaces.size !== faces.length) {
      const duplicates = faces.filter((face, index) => faces.indexOf(face) !== index)
      errors.push(`面索引数组包含重复值: [${[...new Set(duplicates)].join(', ')}]`)
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  }

  /**
   * 验证语义标签的有效性
   */
  static validateSemanticLabel(label: string): ValidationResult {
    const errors: string[] = []

    if (typeof label !== 'string') {
      errors.push('语义标签必须为字符串')
      return { isValid: false, errors }
    }

    const trimmedLabel = label.trim()

    if (trimmedLabel.length === 0) {
      errors.push('语义标签不能为空')
    } else if (trimmedLabel.length > 50) {
      errors.push('语义标签长度不能超过50个字符')
    }

    // 检查是否包含特殊字符（可根据需要调整）
    const invalidChars = /[<>\"'&]/
    if (invalidChars.test(trimmedLabel)) {
      errors.push('语义标签不能包含特殊字符: < > " \' &')
    }

    // 检查是否为纯空白字符
    if (trimmedLabel.length > 0 && /^\s+$/.test(label)) {
      errors.push('语义标签不能为纯空白字符')
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  }

  /**
   * 验证作者姓名的有效性
   */
  static validateAuthorName(author: string): ValidationResult {
    const errors: string[] = []

    if (typeof author !== 'string') {
      errors.push('作者姓名必须为字符串')
      return { isValid: false, errors }
    }

    const trimmedAuthor = author.trim()

    if (trimmedAuthor.length === 0) {
      errors.push('作者姓名不能为空')
    } else if (trimmedAuthor.length > 30) {
      errors.push('作者姓名长度不能超过30个字符')
    }

    // 检查是否包含特殊字符
    const invalidChars = /[<>\"'&@#$%^*()+={}[\]|\\:;,.<>?/~`]/
    if (invalidChars.test(trimmedAuthor)) {
      errors.push('作者姓名不能包含特殊字符')
    }

    // 检查是否为纯空白字符
    if (trimmedAuthor.length > 0 && /^\s+$/.test(author)) {
      errors.push('作者姓名不能为纯空白字符')
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  }

  /**
   * 清理和标准化标注数据
   */
  static sanitizeAnnotation(annotation: Partial<Annotation>): Partial<Annotation> {
    const sanitized: Partial<Annotation> = { ...annotation }

    // 清理字符串字段
    if (sanitized.label) {
      sanitized.label = sanitized.label.trim()
    }

    if (sanitized.author) {
      sanitized.author = sanitized.author.trim()
    }

    if (sanitized.note) {
      sanitized.note = sanitized.note.trim()
      // 如果注释为空字符串，设为undefined
      if (sanitized.note.length === 0) {
        sanitized.note = undefined
      }
    }

    // 清理面索引数组
    if (Array.isArray(sanitized.faces)) {
      // 去重并排序
      sanitized.faces = [...new Set(sanitized.faces)].sort((a, b) => a - b)
    }

    // 确保时间戳格式正确
    if (sanitized.timestamp && typeof sanitized.timestamp === 'string') {
      try {
        const date = new Date(sanitized.timestamp)
        sanitized.timestamp = date.toISOString()
      } catch (error) {
        // 如果时间戳无效，使用当前时间
        sanitized.timestamp = new Date().toISOString()
      }
    }

    return sanitized
  }

  /**
   * 生成标注JSON数据
   */
  static generateAnnotationJSON(
    faces: number[],
    label: string,
    author: string,
    note?: string,
    userId?: string,
    sessionId?: string
  ): Annotation {
    const now = new Date().toISOString()
    const id = `ann_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

    const annotation: Annotation = {
      id,
      label: label.trim(),
      faces: [...new Set(faces)].sort((a, b) => a - b), // 去重并排序
      author: author.trim(),
      timestamp: now,
      visible: true
    }

    // 添加可选字段
    if (note && note.trim().length > 0) {
      annotation.note = note.trim()
    }

    if (userId) {
      annotation.userId = userId
    }

    if (sessionId) {
      annotation.sessionId = sessionId
    }

    return annotation
  }

  /**
   * 检查ISO8601时间戳格式
   */
  private static isValidISO8601(timestamp: string): boolean {
    try {
      const date = new Date(timestamp)
      return date.toISOString() === timestamp
    } catch {
      return false
    }
  }

  /**
   * 检查颜色值格式（支持hex和rgb）
   */
  private static isValidColor(color: string): boolean {
    // 支持hex格式 (#RGB, #RRGGBB)
    const hexPattern = /^#([A-Fa-f0-9]{3}|[A-Fa-f0-9]{6})$/
    if (hexPattern.test(color)) {
      return true
    }

    // 支持rgb格式 (rgb(r,g,b))
    const rgbPattern = /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/
    const rgbMatch = color.match(rgbPattern)
    if (rgbMatch) {
      const [, r, g, b] = rgbMatch
      return parseInt(r) <= 255 && parseInt(g) <= 255 && parseInt(b) <= 255
    }

    // 支持rgba格式 (rgba(r,g,b,a))
    const rgbaPattern = /^rgba\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(0|1|0?\.\d+)\s*\)$/
    const rgbaMatch = color.match(rgbaPattern)
    if (rgbaMatch) {
      const [, r, g, b, a] = rgbaMatch
      return parseInt(r) <= 255 && parseInt(g) <= 255 && parseInt(b) <= 255 && parseFloat(a) <= 1
    }

    return false
  }
}

/**
 * 验证结果接口
 */
export interface ValidationResult {
  isValid: boolean
  errors: string[]
}

/**
 * 标注数据工厂类
 * 提供创建标准化标注数据的便捷方法
 */
export class AnnotationFactory {
  
  /**
   * 创建新的标注对象
   */
  static createAnnotation(params: CreateAnnotationParams): Annotation {
    // 验证输入参数
    const validation = AnnotationValidator.validateCreateRequest({
      label: params.label,
      faces: params.faces,
      author: params.author,
      note: params.note,
      modelId: params.modelId || 'default',
      userId: params.userId,
      sessionId: params.sessionId
    })

    if (!validation.isValid) {
      throw new Error(`标注数据验证失败: ${validation.errors.join(', ')}`)
    }

    return AnnotationValidator.generateAnnotationJSON(
      params.faces,
      params.label,
      params.author,
      params.note,
      params.userId,
      params.sessionId
    )
  }

  /**
   * 从JSON数据创建标注对象
   */
  static fromJSON(json: any): Annotation {
    if (typeof json !== 'object' || json === null) {
      throw new Error('无效的JSON数据')
    }

    const annotation: Annotation = {
      id: json.id || '',
      label: json.label || '',
      faces: Array.isArray(json.faces) ? json.faces : [],
      author: json.author || '',
      timestamp: json.timestamp || new Date().toISOString(),
      visible: json.visible !== undefined ? json.visible : true
    }

    // 添加可选字段
    if (json.note) {
      annotation.note = json.note
    }

    if (json.color) {
      annotation.color = json.color
    }

    if (json.userId) {
      annotation.userId = json.userId
    }

    if (json.sessionId) {
      annotation.sessionId = json.sessionId
    }

    // 验证创建的标注对象
    const validation = AnnotationValidator.validateAnnotation(annotation)
    if (!validation.isValid) {
      throw new Error(`标注数据验证失败: ${validation.errors.join(', ')}`)
    }

    return annotation
  }

  /**
   * 将标注对象转换为JSON
   */
  static toJSON(annotation: Annotation): object {
    const validation = AnnotationValidator.validateAnnotation(annotation)
    if (!validation.isValid) {
      throw new Error(`标注数据验证失败: ${validation.errors.join(', ')}`)
    }

    const json: any = {
      id: annotation.id,
      label: annotation.label,
      faces: annotation.faces,
      author: annotation.author,
      timestamp: annotation.timestamp,
      visible: annotation.visible
    }

    // 添加可选字段
    if (annotation.note) {
      json.note = annotation.note
    }

    if (annotation.color) {
      json.color = annotation.color
    }

    if (annotation.userId) {
      json.userId = annotation.userId
    }

    if (annotation.sessionId) {
      json.sessionId = annotation.sessionId
    }

    return json
  }
}

/**
 * 创建标注参数接口
 */
export interface CreateAnnotationParams {
  label: string
  faces: number[]
  author: string
  note?: string
  modelId?: string
  userId?: string
  sessionId?: string
}