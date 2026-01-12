/**
 * 标注模块导出
 * 提供标注创建、编辑和验证的完整功能
 */

export { AnnotationEditor } from './AnnotationEditor'
export { 
  AnnotationValidator, 
  AnnotationFactory,
  type ValidationResult,
  type CreateAnnotationParams 
} from './AnnotationValidator'

// 重新导出相关类型接口
export type { 
  Annotation, 
  CreateAnnotationRequest, 
  AnnotationEditor as IAnnotationEditor 
} from '../types/interfaces'