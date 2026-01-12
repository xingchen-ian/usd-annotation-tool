# USD协作式空间标注工具

一个基于Web的3D模型语义标注系统，支持面选择、标注创建和协作功能。

## 🚀 快速开始

### 方式1: 在线演示 (最简单)

直接在浏览器中打开以下文件：
- `frontend/simple_annotation_demo.html` - 完整标注演示（无需后端）
- `frontend/face_selection_test.html` - 面选择测试

### 方式2: 本地运行完整版

1. **启动后端**
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```

2. **打开前端**
在浏览器中打开 `frontend/demo_fixed.html`

## 🌐 部署到网上

### 选项1: GitHub Pages (免费)

1. 上传到GitHub仓库
2. 启用GitHub Pages
3. 访问: `https://你的用户名.github.io/仓库名/frontend/simple_annotation_demo.html`

### 选项2: Netlify (免费)

1. 访问 [netlify.com](https://netlify.com)
2. 拖拽 `frontend` 文件夹到部署区域
3. 获得部署地址

### 选项3: 完整部署 (前后端)

**后端部署 (Railway):**
1. 注册 [railway.app](https://railway.app)
2. 连接GitHub，选择 `backend` 文件夹
3. 获得API地址

**前端部署:**
1. 修改 `demo_fixed.html` 中的API地址
2. 部署到Netlify/Vercel

## 📁 项目结构

```
├── frontend/                    # 前端文件
│   ├── simple_annotation_demo.html  # 简化演示（推荐）
│   ├── demo_fixed.html             # 完整演示（需要后端）
│   └── face_selection_test.html    # 面选择测试
├── backend/                     # Python后端
│   ├── main.py                     # FastAPI服务器
│   ├── requirements.txt            # 依赖列表
│   └── services/                   # 后端服务
└── DEPLOYMENT_GUIDE.md         # 详细部署指南
```

## ✨ 功能特点

- 🎯 **3D面选择**: 点击选择模型面，支持多选
- 🏷️ **语义标注**: 为选中面添加语义标签和注释
- 👥 **用户系统**: 支持用户登录和标注归属
- 📊 **标注管理**: 查看、编辑和删除标注
- 🔄 **实时预览**: 即时显示标注效果
- 💾 **数据持久化**: 标注数据保存和加载

## 🎮 使用方法

1. **选择面**: 点击3D模型上的面进行选择
2. **添加标注**: 填写语义标签（如"阳台"、"窗户"）
3. **保存标注**: 点击保存按钮
4. **查看标注**: 在标注列表中查看已保存的标注

## 🛠️ 技术栈

- **前端**: HTML5, JavaScript, Three.js
- **后端**: Python, FastAPI, USD Python API
- **3D渲染**: Three.js WebGL
- **数据格式**: USD (Universal Scene Description)

## 📖 详细文档

- [部署指南](DEPLOYMENT_GUIDE.md) - 完整的部署说明
- [需求文档](.kiro/specs/usd-collaborative-annotation/requirements.md)
- [设计文档](.kiro/specs/usd-collaborative-annotation/design.md)

## 🆘 常见问题

**Q: 如何快速体验标注功能？**
A: 直接打开 `frontend/simple_annotation_demo.html`

**Q: 为什么看不到标注界面？**
A: 在完整版中需要先登录，或使用简化版演示

**Q: 如何部署到网上？**
A: 最简单的方式是上传到GitHub并启用GitHub Pages

**Q: 后端部署失败怎么办？**
A: 可以先使用纯前端版本，或查看部署指南的故障排除部分

## 📄 许可证

MIT License - 详见 LICENSE 文件

## 🤝 贡献

欢迎提交Issue和Pull Request！

---

**快速链接:**
- 🌟 [在线演示](frontend/simple_annotation_demo.html)
- 📚 [部署指南](DEPLOYMENT_GUIDE.md)
- 🐛 [报告问题](https://github.com/你的用户名/usd-annotation-tool/issues)