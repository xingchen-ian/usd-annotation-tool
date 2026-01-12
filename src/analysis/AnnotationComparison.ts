import { Annotation, AnnotationLayer } from '../types/interfaces'
import { User } from '../types/user'

/**
 * 标注比较分析接口
 */
export interface ComparisonResult {
  authorA: string
  authorB: string
  totalAnnotationsA: number
  totalAnnotationsB: number
  commonLabels: string[]
  uniqueLabelsA: string[]
  uniqueLabelsB: string[]
  overlappingFaces: number[]
  similarityScore: number
  agreementRate: number
  conflictingAnnotations: ConflictingAnnotation[]
}

export interface ConflictingAnnotation {
  faces: number[]
  labelA: string
  labelB: string
  authorA: string
  authorB: string
  overlapPercentage: number
}

export interface AnnotationStats {
  author: string
  totalAnnotations: number
  totalFaces: number
  averageFacesPerAnnotation: number
  labelDistribution: { [label: string]: number }
  mostUsedLabel: string
  annotationDensity: number
}

/**
 * 标注比较和分析工具
 */
export class AnnotationComparison {
  
  /**
   * 比较两个用户的标注
   */
  static compareUserAnnotations(layerA: AnnotationLayer, layerB: AnnotationLayer): ComparisonResult {
    const annotationsA = layerA.annotations
    const annotationsB = layerB.annotations
    
    // 收集所有标签
    const labelsA = new Set(annotationsA.map(ann => ann.label))
    const labelsB = new Set(annotationsB.map(ann => ann.label))
    
    // 计算共同标签和独有标签
    const commonLabels = Array.from(labelsA).filter(label => labelsB.has(label))
    const uniqueLabelsA = Array.from(labelsA).filter(label => !labelsB.has(label))
    const uniqueLabelsB = Array.from(labelsB).filter(label => !labelsA.has(label))
    
    // 收集所有面索引
    const facesA = new Set<number>()
    const facesB = new Set<number>()
    
    annotationsA.forEach(ann => ann.faces.forEach(face => facesA.add(face)))
    annotationsB.forEach(ann => ann.faces.forEach(face => facesB.add(face)))
    
    // 计算重叠面
    const overlappingFaces = Array.from(facesA).filter(face => facesB.has(face))
    
    // 计算相似度分数
    const totalUniqueFaces = new Set([...facesA, ...facesB]).size
    const similarityScore = totalUniqueFaces > 0 ? overlappingFaces.length / totalUniqueFaces : 0
    
    // 计算一致性率（基于共同标签的使用）
    const agreementRate = (labelsA.size + labelsB.size) > 0 ? 
      (2 * commonLabels.length) / (labelsA.size + labelsB.size) : 0
    
    // 查找冲突标注
    const conflictingAnnotations = this.findConflictingAnnotations(annotationsA, annotationsB)
    
    return {
      authorA: layerA.author,
      authorB: layerB.author,
      totalAnnotationsA: annotationsA.length,
      totalAnnotationsB: annotationsB.length,
      commonLabels,
      uniqueLabelsA,
      uniqueLabelsB,
      overlappingFaces,
      similarityScore,
      agreementRate,
      conflictingAnnotations
    }
  }
  
  /**
   * 查找冲突的标注（相同面但不同标签）
   */
  private static findConflictingAnnotations(
    annotationsA: Annotation[], 
    annotationsB: Annotation[]
  ): ConflictingAnnotation[] {
    const conflicts: ConflictingAnnotation[] = []
    
    for (const annA of annotationsA) {
      for (const annB of annotationsB) {
        if (annA.label !== annB.label) {
          // 计算面重叠
          const facesA = new Set(annA.faces)
          const facesB = new Set(annB.faces)
          const overlapping = annA.faces.filter(face => facesB.has(face))
          
          if (overlapping.length > 0) {
            const overlapPercentage = overlapping.length / Math.min(annA.faces.length, annB.faces.length)
            
            // 只记录显著重叠的冲突（>20%）
            if (overlapPercentage > 0.2) {
              conflicts.push({
                faces: overlapping,
                labelA: annA.label,
                labelB: annB.label,
                authorA: annA.author,
                authorB: annB.author,
                overlapPercentage
              })
            }
          }
        }
      }
    }
    
    return conflicts
  }
  
  /**
   * 计算单个用户的标注统计
   */
  static calculateUserStats(layer: AnnotationLayer): AnnotationStats {
    const annotations = layer.annotations
    
    if (annotations.length === 0) {
      return {
        author: layer.author,
        totalAnnotations: 0,
        totalFaces: 0,
        averageFacesPerAnnotation: 0,
        labelDistribution: {},
        mostUsedLabel: '',
        annotationDensity: 0
      }
    }
    
    // 计算总面数
    const allFaces = new Set<number>()
    annotations.forEach(ann => ann.faces.forEach(face => allFaces.add(face)))
    const totalFaces = allFaces.size
    
    // 计算标签分布
    const labelDistribution: { [label: string]: number } = {}
    annotations.forEach(ann => {
      labelDistribution[ann.label] = (labelDistribution[ann.label] || 0) + 1
    })
    
    // 找到最常用标签
    const mostUsedLabel = Object.entries(labelDistribution)
      .sort(([,a], [,b]) => b - a)[0]?.[0] || ''
    
    // 计算平均每个标注的面数
    const totalAnnotationFaces = annotations.reduce((sum, ann) => sum + ann.faces.length, 0)
    const averageFacesPerAnnotation = totalAnnotationFaces / annotations.length
    
    // 计算标注密度（标注数/总面数）
    const annotationDensity = totalFaces > 0 ? annotations.length / totalFaces : 0
    
    return {
      author: layer.author,
      totalAnnotations: annotations.length,
      totalFaces,
      averageFacesPerAnnotation,
      labelDistribution,
      mostUsedLabel,
      annotationDensity
    }
  }
  
  /**
   * 计算多个用户的协作统计
   */
  static calculateCollaborationStats(layers: AnnotationLayer[]): {
    totalUsers: number
    totalAnnotations: number
    totalUniqueFaces: number
    labelConsensus: { [label: string]: number }
    mostActiveUser: string
    averageAnnotationsPerUser: number
    coverageOverlap: number
  } {
    if (layers.length === 0) {
      return {
        totalUsers: 0,
        totalAnnotations: 0,
        totalUniqueFaces: 0,
        labelConsensus: {},
        mostActiveUser: '',
        averageAnnotationsPerUser: 0,
        coverageOverlap: 0
      }
    }
    
    const allFaces = new Set<number>()
    const labelConsensus: { [label: string]: number } = {}
    const userAnnotationCounts: { [author: string]: number } = {}
    let totalAnnotations = 0
    
    // 收集所有数据
    layers.forEach(layer => {
      layer.annotations.forEach(ann => {
        // 收集面
        ann.faces.forEach(face => allFaces.add(face))
        
        // 统计标签使用
        labelConsensus[ann.label] = (labelConsensus[ann.label] || 0) + 1
        
        // 统计用户标注数
        userAnnotationCounts[layer.author] = (userAnnotationCounts[layer.author] || 0) + 1
        
        totalAnnotations++
      })
    })
    
    // 找到最活跃用户
    const mostActiveUser = Object.entries(userAnnotationCounts)
      .sort(([,a], [,b]) => b - a)[0]?.[0] || ''
    
    // 计算平均每用户标注数
    const averageAnnotationsPerUser = totalAnnotations / layers.length
    
    // 计算覆盖重叠度（简化计算）
    const totalFacesFromAllLayers = layers.reduce((sum, layer) => {
      const layerFaces = new Set<number>()
      layer.annotations.forEach(ann => ann.faces.forEach(face => layerFaces.add(face)))
      return sum + layerFaces.size
    }, 0)
    
    const coverageOverlap = allFaces.size > 0 ? 
      (totalFacesFromAllLayers - allFaces.size) / allFaces.size : 0
    
    return {
      totalUsers: layers.length,
      totalAnnotations,
      totalUniqueFaces: allFaces.size,
      labelConsensus,
      mostActiveUser,
      averageAnnotationsPerUser,
      coverageOverlap
    }
  }
  
  /**
   * 生成标注质量评分
   */
  static calculateQualityScore(layer: AnnotationLayer): {
    score: number
    factors: {
      completeness: number
      consistency: number
      detail: number
      coverage: number
    }
  } {
    const annotations = layer.annotations
    
    if (annotations.length === 0) {
      return {
        score: 0,
        factors: { completeness: 0, consistency: 0, detail: 0, coverage: 0 }
      }
    }
    
    // 完整性：基于标注数量和面覆盖
    const allFaces = new Set<number>()
    annotations.forEach(ann => ann.faces.forEach(face => allFaces.add(face)))
    const completeness = Math.min(1, annotations.length / 10) * 0.5 + 
                        Math.min(1, allFaces.size / 1000) * 0.5
    
    // 一致性：基于标签的重复使用
    const labelCounts = annotations.reduce((acc, ann) => {
      acc[ann.label] = (acc[ann.label] || 0) + 1
      return acc
    }, {} as { [label: string]: number })
    
    const uniqueLabels = Object.keys(labelCounts).length
    const avgLabelUsage = annotations.length / uniqueLabels
    const consistency = Math.min(1, avgLabelUsage / 3) // 理想情况下每个标签使用2-3次
    
    // 详细程度：基于注释的使用
    const annotationsWithNotes = annotations.filter(ann => ann.note && ann.note.trim().length > 0)
    const detail = annotationsWithNotes.length / annotations.length
    
    // 覆盖度：基于面的分布
    const avgFacesPerAnnotation = allFaces.size / annotations.length
    const coverage = Math.min(1, avgFacesPerAnnotation / 50) // 理想情况下每个标注覆盖适中数量的面
    
    // 综合评分
    const score = (completeness * 0.3 + consistency * 0.3 + detail * 0.2 + coverage * 0.2)
    
    return {
      score,
      factors: {
        completeness,
        consistency,
        detail,
        coverage
      }
    }
  }
}