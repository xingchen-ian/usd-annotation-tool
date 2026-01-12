import { AnnotationComparison } from './AnnotationComparison'
import { AnnotationLayer, Annotation } from '../types/interfaces'

/**
 * 标注比较功能测试
 */

// 创建测试数据
function createTestAnnotation(id: string, label: string, faces: number[], author: string): Annotation {
  return {
    id,
    label,
    faces,
    author,
    timestamp: new Date().toISOString(),
    visible: true
  }
}

function createTestLayer(id: string, author: string, annotations: Annotation[]): AnnotationLayer {
  return {
    id,
    author,
    timestamp: new Date().toISOString(),
    annotations,
    visible: true,
    opacity: 1.0
  }
}

// 测试用户标注比较
function testUserAnnotationComparison() {
  console.log('测试用户标注比较功能...')
  
  // 创建用户A的标注
  const annotationsA = [
    createTestAnnotation('ann1', '阳台', [1, 2, 3, 4], '张三'),
    createTestAnnotation('ann2', '窗户', [10, 11, 12], '张三'),
    createTestAnnotation('ann3', '门', [20, 21], '张三')
  ]
  
  // 创建用户B的标注
  const annotationsB = [
    createTestAnnotation('ann4', '阳台', [2, 3, 4, 5], '李四'), // 部分重叠
    createTestAnnotation('ann5', '窗户', [10, 11], '李四'), // 部分重叠
    createTestAnnotation('ann6', '屋顶', [30, 31, 32], '李四'), // 独有
    createTestAnnotation('ann7', '楼梯', [20, 21], '李四') // 冲突：相同面，不同标签
  ]
  
  const layerA = createTestLayer('layer1', '张三', annotationsA)
  const layerB = createTestLayer('layer2', '李四', annotationsB)
  
  const comparison = AnnotationComparison.compareUserAnnotations(layerA, layerB)
  
  console.log('比较结果:', {
    相似度分数: (comparison.similarityScore * 100).toFixed(1) + '%',
    一致性率: (comparison.agreementRate * 100).toFixed(1) + '%',
    共同标签: comparison.commonLabels,
    张三独有标签: comparison.uniqueLabelsA,
    李四独有标签: comparison.uniqueLabelsB,
    重叠面数: comparison.overlappingFaces.length,
    冲突数: comparison.conflictingAnnotations.length
  })
  
  // 验证预期结果
  const expectedCommonLabels = ['阳台', '窗户']
  const actualCommonLabels = comparison.commonLabels.sort()
  const expectedCommonLabelsSort = expectedCommonLabels.sort()
  
  if (JSON.stringify(actualCommonLabels) === JSON.stringify(expectedCommonLabelsSort)) {
    console.log('✅ 共同标签检测正确')
  } else {
    console.log('❌ 共同标签检测错误', { expected: expectedCommonLabelsSort, actual: actualCommonLabels })
  }
  
  if (comparison.conflictingAnnotations.length > 0) {
    console.log('✅ 冲突检测正确，发现冲突:', comparison.conflictingAnnotations.length)
  } else {
    console.log('❌ 冲突检测错误，应该发现冲突')
  }
}

// 测试用户统计
function testUserStats() {
  console.log('测试用户统计功能...')
  
  const annotations = [
    createTestAnnotation('ann1', '阳台', [1, 2, 3, 4, 5], '张三'),
    createTestAnnotation('ann2', '阳台', [6, 7, 8], '张三'),
    createTestAnnotation('ann3', '窗户', [10, 11], '张三'),
    createTestAnnotation('ann4', '门', [20], '张三')
  ]
  
  const layer = createTestLayer('layer1', '张三', annotations)
  const stats = AnnotationComparison.calculateUserStats(layer)
  
  console.log('用户统计:', {
    作者: stats.author,
    总标注数: stats.totalAnnotations,
    总面数: stats.totalFaces,
    平均面每标注: stats.averageFacesPerAnnotation.toFixed(1),
    最常用标签: stats.mostUsedLabel,
    标注密度: stats.annotationDensity.toFixed(3)
  })
  
  // 验证预期结果
  if (stats.totalAnnotations === 4) {
    console.log('✅ 总标注数正确')
  } else {
    console.log('❌ 总标注数错误', { expected: 4, actual: stats.totalAnnotations })
  }
  
  if (stats.mostUsedLabel === '阳台') {
    console.log('✅ 最常用标签正确')
  } else {
    console.log('❌ 最常用标签错误', { expected: '阳台', actual: stats.mostUsedLabel })
  }
}

// 测试协作统计
function testCollaborationStats() {
  console.log('测试协作统计功能...')
  
  const layerA = createTestLayer('layer1', '张三', [
    createTestAnnotation('ann1', '阳台', [1, 2, 3], '张三'),
    createTestAnnotation('ann2', '窗户', [10, 11], '张三')
  ])
  
  const layerB = createTestLayer('layer2', '李四', [
    createTestAnnotation('ann3', '阳台', [4, 5, 6], '李四'),
    createTestAnnotation('ann4', '门', [20, 21], '李四')
  ])
  
  const layerC = createTestLayer('layer3', '王五', [
    createTestAnnotation('ann5', '屋顶', [30, 31], '王五')
  ])
  
  const layers = [layerA, layerB, layerC]
  const collabStats = AnnotationComparison.calculateCollaborationStats(layers)
  
  console.log('协作统计:', {
    总用户数: collabStats.totalUsers,
    总标注数: collabStats.totalAnnotations,
    总覆盖面数: collabStats.totalUniqueFaces,
    最活跃用户: collabStats.mostActiveUser,
    平均标注每用户: collabStats.averageAnnotationsPerUser.toFixed(1),
    覆盖重叠度: (collabStats.coverageOverlap * 100).toFixed(1) + '%'
  })
  
  // 验证预期结果
  if (collabStats.totalUsers === 3) {
    console.log('✅ 总用户数正确')
  } else {
    console.log('❌ 总用户数错误', { expected: 3, actual: collabStats.totalUsers })
  }
  
  if (collabStats.totalAnnotations === 5) {
    console.log('✅ 总标注数正确')
  } else {
    console.log('❌ 总标注数错误', { expected: 5, actual: collabStats.totalAnnotations })
  }
}

// 测试质量评分
function testQualityScore() {
  console.log('测试质量评分功能...')
  
  // 创建高质量标注层（有注释、标签一致、覆盖适中）
  const highQualityAnnotations = [
    { ...createTestAnnotation('ann1', '阳台', [1, 2, 3, 4, 5], '张三'), note: '二楼半开放阳台' },
    { ...createTestAnnotation('ann2', '阳台', [6, 7, 8, 9], '张三'), note: '三楼封闭阳台' },
    { ...createTestAnnotation('ann3', '窗户', [10, 11, 12], '张三'), note: '客厅大窗' },
    { ...createTestAnnotation('ann4', '窗户', [13, 14], '张三'), note: '卧室小窗' }
  ]
  
  // 创建低质量标注层（无注释、标签混乱、覆盖不均）
  const lowQualityAnnotations = [
    createTestAnnotation('ann5', '标签1', [1], '李四'),
    createTestAnnotation('ann6', '标签2', [2], '李四'),
    createTestAnnotation('ann7', '标签3', [3], '李四')
  ]
  
  const highQualityLayer = createTestLayer('layer1', '张三', highQualityAnnotations)
  const lowQualityLayer = createTestLayer('layer2', '李四', lowQualityAnnotations)
  
  const highQuality = AnnotationComparison.calculateQualityScore(highQualityLayer)
  const lowQuality = AnnotationComparison.calculateQualityScore(lowQualityLayer)
  
  console.log('高质量层评分:', {
    总分: (highQuality.score * 100).toFixed(1) + '%',
    完整性: (highQuality.factors.completeness * 100).toFixed(1) + '%',
    一致性: (highQuality.factors.consistency * 100).toFixed(1) + '%',
    详细程度: (highQuality.factors.detail * 100).toFixed(1) + '%',
    覆盖度: (highQuality.factors.coverage * 100).toFixed(1) + '%'
  })
  
  console.log('低质量层评分:', {
    总分: (lowQuality.score * 100).toFixed(1) + '%',
    完整性: (lowQuality.factors.completeness * 100).toFixed(1) + '%',
    一致性: (lowQuality.factors.consistency * 100).toFixed(1) + '%',
    详细程度: (lowQuality.factors.detail * 100).toFixed(1) + '%',
    覆盖度: (lowQuality.factors.coverage * 100).toFixed(1) + '%'
  })
  
  // 验证高质量层应该比低质量层得分更高
  if (highQuality.score > lowQuality.score) {
    console.log('✅ 质量评分正确，高质量层得分更高')
  } else {
    console.log('❌ 质量评分错误', { 
      highQuality: highQuality.score, 
      lowQuality: lowQuality.score 
    })
  }
  
  // 验证详细程度评分
  if (highQuality.factors.detail > lowQuality.factors.detail) {
    console.log('✅ 详细程度评分正确')
  } else {
    console.log('❌ 详细程度评分错误')
  }
}

// 运行所有测试
export function runAnnotationComparisonTests() {
  console.log('=== 开始标注比较功能测试 ===')
  
  try {
    testUserAnnotationComparison()
    console.log('')
    
    testUserStats()
    console.log('')
    
    testCollaborationStats()
    console.log('')
    
    testQualityScore()
    console.log('')
    
    console.log('=== 标注比较功能测试完成 ===')
    return true
    
  } catch (error) {
    console.error('测试过程中发生错误:', error)
    return false
  }
}

// 如果直接运行此文件，执行测试
if (typeof window !== 'undefined') {
  // 在浏览器环境中，将测试函数暴露到全局
  (window as any).runAnnotationComparisonTests = runAnnotationComparisonTests
}