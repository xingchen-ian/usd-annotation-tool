# 标注模块

本模块提供完整的标注创建、编辑和验证功能，符合需求1.3、2.5和2.6的要求。

## 组件概述

### AnnotationEditor
标注编辑器UI组件，提供：
- 语义标签输入框
- 用户名输入（简单文本输入）
- 可选注释文本区域
- 保存和取消按钮
- 编辑和删除现有标注的功能

### AnnotationValidator
标注数据验证器，提供：
- 完整的标注数据验证
- 面索引数组验证
- 语义标签和作者姓名验证
- 数据清理和标准化功能

### AnnotationFactory
标注数据工厂，提供：
- 创建标准化标注对象
- JSON序列化和反序列化
- 参数验证和错误处理

## 使用示例

### 基本使用

```typescript
import { AnnotationEditor, AnnotationValidator, AnnotationFactory } from './annotation'
import { APIClient } from './api/client'

// 创建标注编辑器
const container = document.getElementById('annotation-editor-container')!
const apiClient = new APIClient()
const editor = new AnnotationEditor(container, apiClient)

// 设置回调函数
editor.onAnnotationSaved = (annotation) => {
  console.log('标注已保存:', annotation)
}

editor.onAnnotationDeleted = (annotationId) => {
  console.log('标注已删除:', annotationId)
}

editor.onCancel = () => {
  console.log('用户取消了标注编辑')
}

// 更新选择的面
editor.setSelectedFaces([1, 2, 3, 4, 5])

// 显示编辑器
editor.show()
```

### 编辑现有标注

```typescript
// 创建一个标注对象
const annotation = AnnotationFactory.createAnnotation({
  label: '阳台',
  faces: [10, 11, 12],
  author: '张三',
  note: '二楼半公共空间'
})

// 开始编辑
editor.startEditing(annotation)
```

### 数据验证

```typescript
// 验证标注数据
const validation = AnnotationValidator.validateAnnotation(annotation)
if (!validation.isValid) {
  console.error('验证失败:', validation.errors)
}

// 验证面索引
const faceValidation = AnnotationValidator.validateFaceIndices([1, 2, 3], 1000)
if (!faceValidation.isValid) {
  console.error('面索引无效:', faceValidation.errors)
}

// 清理数据
const cleanedData = AnnotationValidator.sanitizeAnnotation({
  label: '  阳台  ',
  author: '  张三  ',
  faces: [3, 1, 2, 1] // 包含重复和乱序
})
// 结果: { label: '阳台', author: '张三', faces: [1, 2, 3] }
```

### 与App.ts集成

```typescript
// 在App.ts中集成标注编辑器
import { AnnotationEditor } from './annotation/AnnotationEditor'

class App {
  private annotationEditor: AnnotationEditor | null = null

  private initializeAnnotationEditor(): void {
    const container = document.getElementById('annotation-editor-container')!
    this.annotationEditor = new AnnotationEditor(container, this.apiClient)
    
    // 设置回调
    this.annotationEditor.onAnnotationSaved = (annotation) => {
      this.handleAnnotationSaved(annotation)
    }
    
    // 与3D查看器集成
    if (this.viewer3D) {
      this.viewer3D.onFaceClick = (faceIndex: number) => {
        this.handleFaceClick(faceIndex)
        // 更新编辑器的选择信息
        const selector = this.viewer3D!.getMeshSelector()
        const stats = selector.getSelectionStats()
        this.annotationEditor!.setSelectedFaces(stats.indices)
      }
    }
  }
  
  private handleAnnotationSaved(annotation: Annotation): void {
    // 处理保存的标注
    console.log('新标注已保存:', annotation)
    
    // 可以添加到层管理器
    if (this.layerManager) {
      // 添加标注到当前层或创建新层
    }
    
    // 清除3D查看器的选择
    if (this.viewer3D) {
      this.viewer3D.clearHighlight()
    }
  }
}
```

## 数据结构

### Annotation接口
```typescript
interface Annotation {
  id: string              // 唯一标识符
  label: string           // 语义标签（必填，最多50字符）
  faces: number[]         // 面索引数组（必填，不能为空）
  author: string          // 作者姓名（必填，最多30字符）
  timestamp: string       // ISO8601时间戳（必填）
  note?: string           // 注释（可选，最多500字符）
  color?: string          // 颜色值（可选）
  visible: boolean        // 可见性（必填）
  userId?: string         // 用户ID（可选）
  sessionId?: string      // 会话ID（可选）
}
```

### CreateAnnotationRequest接口
```typescript
interface CreateAnnotationRequest {
  label: string           // 语义标签
  faces: number[]         // 面索引数组
  author: string          // 作者姓名
  note?: string           // 注释（可选）
  modelId: string         // 模型ID
  userId?: string         // 用户ID（可选）
  sessionId?: string      // 会话ID（可选）
}
```

## 验证规则

### 必填字段验证
- `id`: 非空字符串
- `label`: 非空字符串，最多50字符，不能包含特殊字符
- `author`: 非空字符串，最多30字符，不能包含特殊字符
- `faces`: 非空数组，包含非负整数，不能有重复值
- `timestamp`: 有效的ISO8601格式时间戳
- `visible`: 布尔值

### 可选字段验证
- `note`: 字符串，最多500字符
- `color`: 有效的颜色值（hex、rgb、rgba格式）
- `userId`: 非空字符串
- `sessionId`: 非空字符串

### 面索引验证
- 必须为整数数组
- 所有值必须为非负整数
- 不能包含重复值
- 可以指定最大索引值进行范围检查

## 错误处理

所有验证方法返回`ValidationResult`对象：
```typescript
interface ValidationResult {
  isValid: boolean        // 验证是否通过
  errors: string[]        // 错误信息数组
}
```

验证失败时，`errors`数组包含具体的错误描述，便于调试和用户反馈。

## 测试

模块包含完整的单元测试，覆盖：
- UI组件渲染和交互
- 数据验证逻辑
- 标注对象创建和编辑
- JSON序列化和反序列化
- 错误处理和边界情况

运行测试：
```bash
npm run test src/annotation/
```

## 需求映射

- **需求1.3**: 标注编辑器提供语义标签分配界面 ✅
- **需求2.5**: UI控件支持语义标签输入 ✅  
- **需求2.6**: 生成包含所有必需字段的JSON数据 ✅
- **需求2.6**: 数据验证确保标注完整性 ✅