# 3D查看器组件

## 概述

`Viewer3D` 是基于 Three.js 的 3D 模型查看器组件，专为 USD 协作式空间标注工具设计。

## 功能特性

### 基础功能
- ✅ Three.js 场景初始化（相机、光照、渲染器）
- ✅ GLTF/GLB 模型加载和显示
- ✅ 基础相机控制（旋转、缩放、平移）
- ✅ 射线投射面选择
- ✅ 面高亮显示（接口已实现，渲染逻辑待后续任务）

### 相机控制
- **旋转**: 鼠标左键拖拽
- **缩放**: 鼠标滚轮
- **平移**: 鼠标右键拖拽
- **阻尼**: 启用平滑阻尼效果
- **限制**: 最小/最大距离限制，极角限制

### 光照系统
- **环境光**: 提供基础照明 (强度: 0.6)
- **主方向光**: 模拟太阳光 (强度: 1.0, 位置: 10,10,5)
- **补充光**: 减少阴影过暗 (强度: 0.3, 位置: -5,5,-5)
- **阴影**: 启用 PCF 软阴影

## 使用方法

### 基础初始化

```typescript
import { Viewer3D } from './viewer/Viewer3D'

// 创建查看器
const container = document.getElementById('viewer-container')
const viewer = new Viewer3D(container)

// 设置面点击回调
viewer.onFaceClick = (faceIndex: number) => {
  console.log(`点击了面: ${faceIndex}`)
}
```

### 加载模型

```typescript
try {
  await viewer.loadModel('/models/sanlin-street.glb')
  console.log('模型加载成功')
} catch (error) {
  console.error('模型加载失败:', error)
}
```

### 面选择功能

```typescript
// 启用面选择
viewer.enableSelection()

// 禁用面选择
viewer.disableSelection()

// 高亮指定面
viewer.highlightFaces([1, 2, 3, 4])

// 清除高亮
viewer.clearHighlight()
```

### 获取内部对象（调试用）

```typescript
const scene = viewer.getScene()
const camera = viewer.getCamera()
const renderer = viewer.getRenderer()
const currentModel = viewer.getCurrentModel()
```

## 接口定义

### Viewer3D 接口

```typescript
interface Viewer3D {
  loadModel(url: string): Promise<void>
  enableSelection(): void
  disableSelection(): void
  highlightFaces(indices: number[]): void
  clearHighlight(): void
  onFaceClick: (faceIndex: number) => void
}
```

### 回调函数

- `onFaceClick`: 当用户点击模型面时触发，参数为面索引

## 技术实现

### 射线投射

使用 Three.js 的 `Raycaster` 实现精确的面选择：

1. 监听鼠标点击事件
2. 将屏幕坐标转换为标准化设备坐标
3. 创建射线投射器
4. 检测与网格的交集
5. 返回面索引

### 自动相机适配

模型加载后自动调整相机位置：

1. 计算模型边界框
2. 根据模型尺寸计算合适的相机距离
3. 设置相机位置和目标点
4. 更新轨道控制器

### 性能优化

- 启用阴影映射优化
- 设置合理的像素比例
- 使用阻尼减少计算量
- 材质自动更新优化

## 依赖项

- `three`: Three.js 核心库
- `three/examples/jsm/loaders/GLTFLoader.js`: GLTF 模型加载器
- `three/examples/jsm/controls/OrbitControls.js`: 轨道相机控制器

## 已知限制

1. **面高亮渲染**: 当前版本只记录高亮面索引，具体的高亮渲染效果需要在后续任务中实现
2. **面索引映射**: 简化版本的面索引计算，实际项目中需要更复杂的映射逻辑
3. **模型格式**: 当前主要支持 GLTF/GLB，OBJ 支持需要额外的加载器

## 后续任务

- [ ] 实现面高亮的视觉渲染效果
- [ ] 完善面索引到几何体的精确映射
- [ ] 添加多选面的支持
- [ ] 实现标注的可视化显示
- [ ] 优化大模型的加载性能

## 测试

运行测试：

```bash
npm test
```

查看演示：

```bash
# 启动开发服务器
npm run dev

# 访问演示页面
open http://localhost:3000/demo.html
```

## 故障排除

### 模型加载失败

1. 检查模型文件路径是否正确
2. 确认模型文件格式为 GLTF/GLB
3. 检查网络连接和服务器配置
4. 查看浏览器控制台错误信息

### 面选择不工作

1. 确认已调用 `enableSelection()`
2. 检查模型是否已成功加载
3. 确认鼠标事件没有被其他元素拦截
4. 检查 `onFaceClick` 回调是否正确设置

### 性能问题

1. 检查模型面数是否过多（建议 < 100K 面）
2. 降低阴影贴图分辨率
3. 禁用不必要的后处理效果
4. 使用 LOD（细节层次）优化