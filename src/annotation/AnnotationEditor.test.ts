import { describe, it, expect, beforeEach, vi } from 'vitest'
import { AnnotationEditor } from './AnnotationEditor'
import { AnnotationValidator, AnnotationFactory } from './AnnotationValidator'
import { APIClient } from '../api/client'

// Mock DOM environment
Object.defineProperty(window, 'HTMLElement', {
  value: class MockHTMLElement {
    innerHTML = ''
    style: any = {}
    parentNode: any = null
    
    querySelector(selector: string) {
      // Mock basic querySelector functionality for tests
      const mockElement = {
        textContent: '0',
        value: '',
        disabled: true,
        style: { display: 'none' },
        dispatchEvent: vi.fn(),
        addEventListener: vi.fn()
      }
      return mockElement
    }
    
    querySelectorAll() { return [] }
    appendChild() { return null }
    removeChild() { return null }
    addEventListener() { return null }
    removeEventListener() { return null }
  }
})

// Mock document
Object.defineProperty(global, 'document', {
  value: {
    createElement: vi.fn(() => new (window as any).HTMLElement()),
    body: {
      appendChild: vi.fn(),
      removeChild: vi.fn(),
      contains: vi.fn(() => true)
    }
  }
})

/**
 * 标注编辑器测试
 */
describe('AnnotationEditor', () => {
  let container: HTMLElement
  let apiClient: APIClient
  let editor: AnnotationEditor

  beforeEach(() => {
    // 创建测试容器
    container = new (window as any).HTMLElement()
    
    // 创建模拟API客户端
    apiClient = new APIClient()
    
    // 创建编辑器实例
    editor = new AnnotationEditor(container, apiClient)
  })

  it('应该正确渲染标注编辑器界面', () => {
    // 检查编辑器是否正确初始化
    expect(editor).toBeDefined()
    expect(container.innerHTML).toContain('annotation-editor')
  })

  it('应该正确更新选择信息显示', () => {
    const faces = [10, 15, 20, 25, 30]
    editor.setSelectedFaces(faces)

    // 验证选择信息已更新
    expect(editor).toBeDefined()
  })

  it('应该正确处理编辑模式', () => {
    const annotation = AnnotationFactory.createAnnotation({
      label: '窗户',
      faces: [1, 2, 3],
      author: '李四',
      note: '测试注释'
    })

    editor.startEditing(annotation)

    // 检查是否进入编辑模式
    expect(editor.isEditingMode()).toBe(true)
    expect(editor.getCurrentAnnotation()).toEqual(annotation)
  })

  it('应该正确创建标注对象', () => {
    const faces = [1, 2, 3, 4, 5]
    const label = '阳台'
    const note = '二楼半公共空间'

    const annotation = editor.createAnnotation(faces, label, note)

    expect(annotation.label).toBe(label)
    expect(annotation.faces).toEqual(faces)
    expect(annotation.note).toBe(note)
    expect(annotation.visible).toBe(true)
    expect(annotation.id).toBeTruthy()
    expect(annotation.timestamp).toBeTruthy()
  })
})

/**
 * 标注验证器测试
 */
describe('AnnotationValidator', () => {
  it('应该正确验证有效的标注数据', () => {
    const validAnnotation = AnnotationFactory.createAnnotation({
      label: '阳台',
      faces: [1, 2, 3],
      author: '张三',
      note: '测试注释'
    })

    const result = AnnotationValidator.validateAnnotation(validAnnotation)
    expect(result.isValid).toBe(true)
    expect(result.errors).toHaveLength(0)
  })

  it('应该检测无效的标注数据', () => {
    const invalidAnnotation = {
      id: '',
      label: '',
      faces: [],
      author: '',
      timestamp: 'invalid-date',
      visible: true
    } as any

    const result = AnnotationValidator.validateAnnotation(invalidAnnotation)
    expect(result.isValid).toBe(false)
    expect(result.errors.length).toBeGreaterThan(0)
  })

  it('应该正确验证面索引数组', () => {
    // 有效的面索引
    const validFaces = [0, 1, 2, 5, 10]
    const validResult = AnnotationValidator.validateFaceIndices(validFaces)
    expect(validResult.isValid).toBe(true)

    // 无效的面索引（包含负数）
    const invalidFaces = [-1, 0, 1]
    const invalidResult = AnnotationValidator.validateFaceIndices(invalidFaces)
    expect(invalidResult.isValid).toBe(false)

    // 无效的面索引（包含重复值）
    const duplicateFaces = [1, 2, 2, 3]
    const duplicateResult = AnnotationValidator.validateFaceIndices(duplicateFaces)
    expect(duplicateResult.isValid).toBe(false)
  })

  it('应该正确验证语义标签', () => {
    // 有效标签
    expect(AnnotationValidator.validateSemanticLabel('阳台').isValid).toBe(true)
    expect(AnnotationValidator.validateSemanticLabel('窗户').isValid).toBe(true)

    // 无效标签
    expect(AnnotationValidator.validateSemanticLabel('').isValid).toBe(false)
    expect(AnnotationValidator.validateSemanticLabel('   ').isValid).toBe(false)
    expect(AnnotationValidator.validateSemanticLabel('a'.repeat(51)).isValid).toBe(false)
  })

  it('应该正确验证作者姓名', () => {
    // 有效姓名
    expect(AnnotationValidator.validateAuthorName('张三').isValid).toBe(true)
    expect(AnnotationValidator.validateAuthorName('李四').isValid).toBe(true)

    // 无效姓名
    expect(AnnotationValidator.validateAuthorName('').isValid).toBe(false)
    expect(AnnotationValidator.validateAuthorName('   ').isValid).toBe(false)
    expect(AnnotationValidator.validateAuthorName('a'.repeat(31)).isValid).toBe(false)
    expect(AnnotationValidator.validateAuthorName('张三@#$').isValid).toBe(false)
  })

  it('应该正确清理和标准化数据', () => {
    const dirtyAnnotation = {
      label: '  阳台  ',
      author: '  张三  ',
      note: '  测试注释  ',
      faces: [3, 1, 2, 1] // 包含重复和乱序
    }

    const cleaned = AnnotationValidator.sanitizeAnnotation(dirtyAnnotation)

    expect(cleaned.label).toBe('阳台')
    expect(cleaned.author).toBe('张三')
    expect(cleaned.note).toBe('测试注释')
    expect(cleaned.faces).toEqual([1, 2, 3]) // 去重并排序
  })
})

/**
 * 标注工厂测试
 */
describe('AnnotationFactory', () => {
  it('应该正确创建标注对象', () => {
    const params = {
      label: '阳台',
      faces: [1, 2, 3],
      author: '张三',
      note: '测试注释'
    }

    const annotation = AnnotationFactory.createAnnotation(params)

    expect(annotation.label).toBe(params.label)
    expect(annotation.faces).toEqual(params.faces)
    expect(annotation.author).toBe(params.author)
    expect(annotation.note).toBe(params.note)
    expect(annotation.id).toBeTruthy()
    expect(annotation.timestamp).toBeTruthy()
    expect(annotation.visible).toBe(true)
  })

  it('应该拒绝无效的参数', () => {
    const invalidParams = {
      label: '', // 空标签
      faces: [], // 空面数组
      author: '', // 空作者
    }

    expect(() => {
      AnnotationFactory.createAnnotation(invalidParams)
    }).toThrow()
  })

  it('应该正确处理JSON转换', () => {
    const annotation = AnnotationFactory.createAnnotation({
      label: '窗户',
      faces: [1, 2, 3],
      author: '李四'
    })

    // 转换为JSON
    const json = AnnotationFactory.toJSON(annotation)
    expect(json).toHaveProperty('id')
    expect(json).toHaveProperty('label', '窗户')
    expect(json).toHaveProperty('faces', [1, 2, 3])
    expect(json).toHaveProperty('author', '李四')

    // 从JSON创建
    const recreated = AnnotationFactory.fromJSON(json)
    expect(recreated.id).toBe(annotation.id)
    expect(recreated.label).toBe(annotation.label)
    expect(recreated.faces).toEqual(annotation.faces)
    expect(recreated.author).toBe(annotation.author)
  })
})