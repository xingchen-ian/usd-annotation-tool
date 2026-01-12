/**
 * 核心数据接口定义
 */

// 3D模型相关接口
export interface Model3D {
  id: string
  name: string
  format: 'gltf' | 'glb' | 'obj'
  faceCount: number
  boundingBox: BoundingBox
  url: string
}

export interface BoundingBox {
  min: Vector3
  max: Vector3
}

export interface Vector3 {
  x: number
  y: number
  z: number
}

// 标注相关接口
export interface Annotation {
  id: string
  label: string
  faces: number[]
  author: string
  timestamp: string
  note?: string
  color?: string
  visible: boolean
  userId?: string // 添加用户ID
  sessionId?: string // 添加会话ID
}

export interface AnnotationLayer {
  id: string
  author: string
  timestamp: string
  annotations: Annotation[]
  visible: boolean
  opacity: number
}

// API通信接口
export interface CreateAnnotationRequest {
  label: string
  faces: number[]
  author: string
  note?: string
  modelId: string
  userId?: string // 添加用户ID支持
  sessionId?: string // 添加会话ID支持
}

export interface CreateAnnotationResponse {
  id: string
  layerId: string
  timestamp: string
}

export interface GetAnnotationsResponse {
  annotations: Annotation[]
  layers: LayerInfo[]
}

export interface LayerInfo {
  id: string
  author: string
  timestamp: string
  annotationCount: number
  visible: boolean
  userId?: string // 添加用户ID
  sessionId?: string // 添加会话ID
}

export interface ModelInfo {
  id: string
  name: string
  format: 'gltf' | 'glb' | 'obj'
  faceCount: number
  boundingBox: BoundingBox
  usdStageUrl: string
}

// 3D查看器接口
export interface Viewer3D {
  loadModel(url: string): Promise<void>
  enableSelection(): void
  disableSelection(): void
  highlightFaces(indices: number[]): void
  clearHighlight(): void
  onFaceClick: (faceIndex: number) => void
}

// 网格选择器接口
export interface MeshSelector {
  selectedFaces: number[]
  addFace(index: number): void
  removeFace(index: number): void
  clearSelection(): void
  getSelectionBounds(): BoundingBox
}

// 标注编辑器接口
export interface AnnotationEditor {
  createAnnotation(faces: number[], label: string, note?: string): Annotation
  editAnnotation(id: string, updates: Partial<Annotation>): void
  deleteAnnotation(id: string): void
  saveAnnotation(annotation: Annotation): Promise<void>
}