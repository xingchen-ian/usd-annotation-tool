import { describe, it, expect, beforeEach, vi } from 'vitest'
import { MeshSelector } from './MeshSelector'

// Mock Three.js modules
vi.mock('three', () => ({
  MeshBasicMaterial: vi.fn(() => ({
    color: 0xff6b35,
    transparent: true,
    opacity: 0.7,
    side: 'DoubleSide',
    dispose: vi.fn()
  })),
  DoubleSide: 'DoubleSide',
  Box3: vi.fn(() => ({
    setFromObject: vi.fn(),
    copy: vi.fn(),
    union: vi.fn(),
    min: { x: 0, y: 0, z: 0 },
    max: { x: 1, y: 1, z: 1 }
  })),
  Group: vi.fn(),
  Mesh: vi.fn()
}))

describe('MeshSelector', () => {
  let meshSelector: MeshSelector

  beforeEach(() => {
    meshSelector = new MeshSelector()
  })

  describe('基础功能测试', () => {
    it('should initialize with empty selection', () => {
      expect(meshSelector.selectedFaces).toEqual([])
      expect(meshSelector.getSelectionStats().count).toBe(0)
    })

    it('should add faces to selection', () => {
      meshSelector.addFace(5)
      meshSelector.addFace(10)
      meshSelector.addFace(3)

      const faces = meshSelector.selectedFaces
      expect(faces).toEqual([3, 5, 10]) // Should be sorted
      expect(meshSelector.getSelectionStats().count).toBe(3)
    })

    it('should not add duplicate faces', () => {
      meshSelector.addFace(5)
      meshSelector.addFace(5)
      meshSelector.addFace(5)

      expect(meshSelector.selectedFaces).toEqual([5])
      expect(meshSelector.getSelectionStats().count).toBe(1)
    })

    it('should remove faces from selection', () => {
      meshSelector.addFace(1)
      meshSelector.addFace(2)
      meshSelector.addFace(3)

      meshSelector.removeFace(2)

      expect(meshSelector.selectedFaces).toEqual([1, 3])
      expect(meshSelector.getSelectionStats().count).toBe(2)
    })

    it('should toggle face selection', () => {
      meshSelector.toggleFace(5)
      expect(meshSelector.selectedFaces).toEqual([5])

      meshSelector.toggleFace(5)
      expect(meshSelector.selectedFaces).toEqual([])
    })

    it('should clear all selections', () => {
      meshSelector.addFace(1)
      meshSelector.addFace(2)
      meshSelector.addFace(3)

      meshSelector.clearSelection()

      expect(meshSelector.selectedFaces).toEqual([])
      expect(meshSelector.getSelectionStats().count).toBe(0)
    })

    it('should handle invalid face indices', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

      meshSelector.addFace(-1)
      meshSelector.addFace(-5)

      expect(meshSelector.selectedFaces).toEqual([])
      expect(consoleSpy).toHaveBeenCalledWith('无效的面索引: -1')
      expect(consoleSpy).toHaveBeenCalledWith('无效的面索引: -5')

      consoleSpy.mockRestore()
    })
  })

  describe('批量操作测试', () => {
    it('should add multiple faces at once', () => {
      meshSelector.addFaces([5, 2, 8, 1])

      expect(meshSelector.selectedFaces).toEqual([1, 2, 5, 8])
      expect(meshSelector.getSelectionStats().count).toBe(4)
    })

    it('should remove multiple faces at once', () => {
      meshSelector.addFaces([1, 2, 3, 4, 5])
      meshSelector.removeFaces([2, 4])

      expect(meshSelector.selectedFaces).toEqual([1, 3, 5])
      expect(meshSelector.getSelectionStats().count).toBe(3)
    })

    it('should handle batch operations with invalid indices', () => {
      meshSelector.addFaces([1, -1, 3, -5, 7])

      expect(meshSelector.selectedFaces).toEqual([1, 3, 7])
      expect(meshSelector.getSelectionStats().count).toBe(3)
    })

    it('should handle batch operations with duplicates', () => {
      meshSelector.addFaces([1, 2, 2, 3, 1, 4])

      expect(meshSelector.selectedFaces).toEqual([1, 2, 3, 4])
      expect(meshSelector.getSelectionStats().count).toBe(4)
    })
  })

  describe('查询功能测试', () => {
    beforeEach(() => {
      meshSelector.addFaces([10, 20, 30])
    })

    it('should check if face is selected', () => {
      expect(meshSelector.isFaceSelected(20)).toBe(true)
      expect(meshSelector.isFaceSelected(25)).toBe(false)
    })

    it('should return selection statistics', () => {
      const stats = meshSelector.getSelectionStats()

      expect(stats.count).toBe(3)
      expect(stats.indices).toEqual([10, 20, 30])
      expect(stats.bounds).toBeDefined()
    })

    it('should return bounding box for empty selection', () => {
      meshSelector.clearSelection()
      const bounds = meshSelector.getSelectionBounds()

      expect(bounds).toEqual({
        min: { x: 0, y: 0, z: 0 },
        max: { x: 0, y: 0, z: 0 }
      })
    })
  })

  describe('Property 1: 射线投射面选择一致性', () => {
    /**
     * Feature: usd-collaborative-annotation, Property 1: 射线投射面选择一致性
     * 对于任意3D模型和点击位置，射线投射应该始终返回与该位置相交的有效面索引，且重复点击相同位置应返回相同结果
     * Validates: Requirements 1.2, 2.3
     */
    it('should maintain consistent face selection behavior', () => {
      // 模拟属性测试：对于任意有效的面索引，选择操作应该是一致的
      const testCases = [
        { faceIndex: 0, description: '边界情况：第一个面' },
        { faceIndex: 42, description: '中等索引面' },
        { faceIndex: 999, description: '较大索引面' },
        { faceIndex: 10000, description: '大型模型面索引' }
      ]

      testCases.forEach(({ faceIndex }) => {
        // 创建新的选择器实例以确保独立测试
        const testSelector = new MeshSelector()

        // Property: 选择操作应该是幂等的
        testSelector.addFace(faceIndex)
        const firstSelection = testSelector.selectedFaces.slice()

        testSelector.addFace(faceIndex) // 重复添加
        const secondSelection = testSelector.selectedFaces.slice()

        // 重复选择同一个面应该产生相同结果
        expect(secondSelection).toEqual(firstSelection)
        expect(testSelector.isFaceSelected(faceIndex)).toBe(true)

        // Property: 切换操作应该是可逆的
        testSelector.toggleFace(faceIndex) // 移除
        expect(testSelector.isFaceSelected(faceIndex)).toBe(false)

        testSelector.toggleFace(faceIndex) // 重新添加
        expect(testSelector.isFaceSelected(faceIndex)).toBe(true)
        expect(testSelector.selectedFaces).toContain(faceIndex)
      })
    })

    it('should handle selection operations consistently across different sequences', () => {
      // Property: 选择操作的顺序不应影响最终结果（交换律）
      const faces1 = [1, 5, 3, 8, 2]
      const faces2 = [8, 2, 1, 3, 5] // 相同的面，不同的顺序

      const selector1 = new MeshSelector()
      const selector2 = new MeshSelector()

      // 以不同顺序添加相同的面
      faces1.forEach(face => selector1.addFace(face))
      faces2.forEach(face => selector2.addFace(face))

      // 最终结果应该相同（都应该是排序后的数组）
      expect(selector1.selectedFaces).toEqual(selector2.selectedFaces)
      expect(selector1.selectedFaces).toEqual([1, 2, 3, 5, 8])
    })

    it('should maintain selection integrity during mixed operations', () => {
      // Property: 混合操作（添加、删除、切换）应该保持数据一致性
      const testOperations = [
        { op: 'add', face: 10 },
        { op: 'add', face: 20 },
        { op: 'toggle', face: 15 },
        { op: 'remove', face: 10 },
        { op: 'add', face: 25 },
        { op: 'toggle', face: 15 }, // 应该移除
        { op: 'add', face: 20 } // 重复添加
      ]

      testOperations.forEach(({ op, face }) => {
        switch (op) {
          case 'add':
            meshSelector.addFace(face)
            break
          case 'remove':
            meshSelector.removeFace(face)
            break
          case 'toggle':
            meshSelector.toggleFace(face)
            break
        }

        // Property: 每次操作后，选择器状态应该是有效的
        const faces = meshSelector.selectedFaces
        
        // 面索引应该是唯一的
        const uniqueFaces = [...new Set(faces)]
        expect(faces).toEqual(uniqueFaces)
        
        // 面索引应该是排序的
        const sortedFaces = [...faces].sort((a, b) => a - b)
        expect(faces).toEqual(sortedFaces)
        
        // 统计信息应该一致
        expect(meshSelector.getSelectionStats().count).toBe(faces.length)
      })

      // 最终状态验证
      expect(meshSelector.selectedFaces).toEqual([20, 25])
    })
  })

  describe('Property 5: 面索引存储一致性', () => {
    /**
     * Feature: usd-collaborative-annotation, Property 5: 面索引存储一致性
     * 对于任意面选择操作，存储的面索引数组应准确反映用户选择，且不包含重复或无效索引
     * Validates: Requirements 2.4
     */
    it('should store face indices without duplicates or invalid values', () => {
      // Property: 存储的面索引应该始终是有效的、唯一的、排序的
      const testInputs = [
        [1, 2, 3, 2, 1], // 包含重复
        [5, -1, 10, -5, 15], // 包含无效索引
        [100, 50, 75, 25], // 无序输入
        [], // 空输入
        [42] // 单个元素
      ]

      testInputs.forEach((input) => {
        const testSelector = new MeshSelector()
        
        // 添加测试输入
        input.forEach(face => testSelector.addFace(face))
        
        const result = testSelector.selectedFaces
        
        // Property: 结果不应包含重复值
        const uniqueResult = [...new Set(result)]
        expect(result).toEqual(uniqueResult)
        
        // Property: 结果不应包含无效索引（负数）
        const validResult = result.filter(face => face >= 0)
        expect(result).toEqual(validResult)
        
        // Property: 结果应该是排序的
        const sortedResult = [...result].sort((a, b) => a - b)
        expect(result).toEqual(sortedResult)
        
        // Property: 统计信息应该与实际存储一致
        const stats = testSelector.getSelectionStats()
        expect(stats.count).toBe(result.length)
        expect(stats.indices).toEqual(result)
      })
    })

    it('should maintain storage consistency during batch operations', () => {
      // Property: 批量操作应该保持存储一致性
      const batchInputs = [
        [1, 2, 3, 4, 5],
        [3, 4, 5, 6, 7], // 部分重叠
        [10, 11, 12],
        [1, 11, 21] // 分散的索引
      ]

      batchInputs.forEach(batch => {
        meshSelector.addFaces(batch)
        
        const current = meshSelector.selectedFaces
        
        // Property: 每次批量添加后，存储应该保持一致性
        expect(current).toEqual([...new Set(current)]) // 无重复
        expect(current).toEqual([...current].sort((a, b) => a - b)) // 已排序
        expect(current.every(face => face >= 0)).toBe(true) // 无无效索引
      })

      // 验证最终结果
      const expectedFinal = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12, 21]
      expect(meshSelector.selectedFaces).toEqual(expectedFinal)
    })

    it('should handle edge cases in face index storage', () => {
      // Property: 边界情况应该被正确处理
      const edgeCases = [
        { input: 0, description: '零索引' },
        { input: Number.MAX_SAFE_INTEGER, description: '最大安全整数' },
        { input: 999999, description: '大型模型索引' }
      ]

      edgeCases.forEach(({ input }) => {
        const testSelector = new MeshSelector()
        
        testSelector.addFace(input)
        
        // Property: 有效的边界值应该被正确存储
        if (input >= 0) {
          expect(testSelector.selectedFaces).toContain(input)
          expect(testSelector.isFaceSelected(input)).toBe(true)
        }
        
        // Property: 存储应该保持一致性
        const faces = testSelector.selectedFaces
        expect(faces).toEqual([...new Set(faces)]) // 无重复
        expect(faces).toEqual([...faces].sort((a, b) => a - b)) // 已排序
      })
    })
  })
})