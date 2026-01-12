# USD协作式空间标注工具 - 部署指南

## 项目结构概览

```
项目根目录/
├── frontend/           # 前端文件
│   ├── demo_fixed.html            # 完整演示（需要后端）
│   ├── simple_annotation_demo.html # 简化演示（纯前端）
│   ├── face_selection_test.html   # 面选择测试
│   └── src/                       # TypeScript源码
└── backend/            # Python后端
    ├── main.py                    # FastAPI服务器
    ├── requirements.txt           # Python依赖
    └── services/                  # 后端服务
```

## 部署方案

### 方案1: 纯前端部署（推荐新手）

**适用场景**: 快速演示、测试面选择和标注功能
**优点**: 简单、免费、无需服务器
**缺点**: 数据不持久化、无协作功能

#### 1.1 GitHub Pages 部署

1. **创建GitHub仓库**
```bash
# 在GitHub上创建新仓库，然后：
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/你的用户名/usd-annotation-tool.git
git push -u origin main
```

2. **启用GitHub Pages**
- 进入仓库设置 → Pages
- Source选择 "Deploy from a branch"
- Branch选择 "main"，文件夹选择 "/ (root)"
- 保存后等待几分钟

3. **访问地址**
```
https://你的用户名.github.io/usd-annotation-tool/frontend/simple_annotation_demo.html
```

#### 1.2 Netlify 部署

1. **准备部署文件**
```bash
# 创建netlify.toml配置文件
```

2. **拖拽部署**
- 访问 [netlify.com](https://netlify.com)
- 直接拖拽 `frontend` 文件夹到部署区域
- 获得类似 `https://amazing-name-123456.netlify.app` 的地址

#### 1.3 Vercel 部署

1. **安装Vercel CLI**
```bash
npm i -g vercel
```

2. **部署**
```bash
cd frontend
vercel --prod
```

### 方案2: 前后端分离部署

**适用场景**: 完整功能、用户登录、数据持久化
**优点**: 功能完整、可扩展
**缺点**: 需要两个服务

#### 2.1 后端部署 (Railway/Render)

**使用Railway部署后端:**

1. **准备后端文件**
```bash
# 在backend目录创建Procfile
echo "web: uvicorn main:app --host 0.0.0.0 --port \$PORT" > backend/Procfile
```

2. **部署到Railway**
- 访问 [railway.app](https://railway.app)
- 连接GitHub仓库
- 选择backend文件夹
- 自动部署，获得API地址如: `https://your-app.railway.app`

**使用Render部署后端:**

1. **创建render.yaml**
```yaml
services:
  - type: web
    name: usd-annotation-backend
    env: python
    buildCommand: "pip install -r requirements.txt"
    startCommand: "uvicorn main:app --host 0.0.0.0 --port $PORT"
    envVars:
      - key: PYTHON_VERSION
        value: 3.11.0
```

#### 2.2 前端部署并连接后端

1. **修改前端API地址**
```javascript
// 在demo_fixed.html中修改APIClient的baseUrl
class APIClient {
    constructor(baseUrl = 'https://your-backend.railway.app/api') {
        this.baseUrl = baseUrl
    }
}
```

2. **部署前端到Netlify/Vercel**

### 方案3: 一体化部署 (Docker)

**适用场景**: 生产环境、完全控制
**优点**: 环境一致、易于管理
**缺点**: 需要服务器知识

#### 3.1 创建Docker配置

**后端Dockerfile:**
```dockerfile
# backend/Dockerfile
FROM python:3.11-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt

COPY . .
EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

**前端Dockerfile:**
```dockerfile
# frontend/Dockerfile
FROM nginx:alpine

COPY . /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf

EXPOSE 80
```

**Docker Compose:**
```yaml
# docker-compose.yml
version: '3.8'

services:
  backend:
    build: ./backend
    ports:
      - "8000:8000"
    environment:
      - CORS_ORIGINS=http://localhost:3000
    
  frontend:
    build: ./frontend
    ports:
      - "3000:80"
    depends_on:
      - backend
```

#### 3.2 部署到云服务器

```bash
# 在服务器上
git clone https://github.com/你的用户名/usd-annotation-tool.git
cd usd-annotation-tool
docker-compose up -d
```

## 快速开始指南

### 最简单的方式 (5分钟部署)

1. **上传到GitHub**
```bash
git init
git add .
git commit -m "USD annotation tool"
git remote add origin https://github.com/你的用户名/usd-annotation-tool.git
git push -u origin main
```

2. **启用GitHub Pages**
- 仓库设置 → Pages → 选择main分支

3. **访问演示**
```
https://你的用户名.github.io/usd-annotation-tool/frontend/simple_annotation_demo.html
```

### 完整功能部署 (15分钟)

1. **后端部署到Railway**
- 注册 [railway.app](https://railway.app)
- 连接GitHub，选择backend文件夹
- 获得后端URL

2. **修改前端配置**
```javascript
// 在demo_fixed.html中修改
const apiClient = new APIClient('https://你的后端地址.railway.app/api')
```

3. **前端部署到Netlify**
- 拖拽frontend文件夹到 [netlify.com](https://netlify.com)

## 环境变量配置

### 后端环境变量
```bash
# .env文件
CORS_ORIGINS=https://你的前端域名.netlify.app
DATABASE_URL=sqlite:///./annotations.db
SECRET_KEY=your-secret-key-here
```

### 前端环境变量
```javascript
// config.js
const CONFIG = {
    API_BASE_URL: process.env.NODE_ENV === 'production' 
        ? 'https://你的后端域名.railway.app/api'
        : 'http://localhost:8000/api'
}
```

## 域名和HTTPS配置

### 自定义域名
1. **购买域名** (如 annotation-tool.com)
2. **配置DNS**
   - Netlify: 添加CNAME记录指向netlify域名
   - Railway: 添加CNAME记录指向railway域名
3. **启用HTTPS** (平台自动提供)

### SSL证书
- GitHub Pages: 自动HTTPS
- Netlify: 自动HTTPS
- Railway: 自动HTTPS
- 自建服务器: 使用Let's Encrypt

## 性能优化

### 前端优化
```html
<!-- 启用CDN -->
<script src="https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js"></script>

<!-- 启用压缩 -->
<script>
// 压缩几何体
geometry.computeBoundingSphere()
geometry.computeBoundingBox()
</script>
```

### 后端优化
```python
# 启用缓存
from fastapi_cache import FastAPICache
from fastapi_cache.backends.redis import RedisBackend

# 数据库连接池
from sqlalchemy.pool import StaticPool
```

## 监控和日志

### 前端监控
```javascript
// 错误监控
window.addEventListener('error', (e) => {
    console.error('Frontend error:', e.error)
    // 发送到监控服务
})
```

### 后端监控
```python
# 日志配置
import logging
logging.basicConfig(level=logging.INFO)

# 健康检查端点
@app.get("/health")
async def health_check():
    return {"status": "healthy"}
```

## 故障排除

### 常见问题

1. **CORS错误**
```python
# backend/main.py
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://你的前端域名"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

2. **Three.js加载失败**
```html
<!-- 使用备用CDN -->
<script src="https://unpkg.com/three@0.160.0/build/three.min.js"></script>
```

3. **Python依赖问题**
```bash
# 更新requirements.txt
pip freeze > requirements.txt
```

## 成本估算

### 免费方案
- GitHub Pages: 免费
- Netlify: 免费 (100GB带宽/月)
- Railway: 免费 (500小时/月)
- **总成本: $0/月**

### 付费方案
- Netlify Pro: $19/月
- Railway Pro: $5/月
- 自定义域名: $10-15/年
- **总成本: ~$25/月**

## 下一步

1. **选择部署方案** - 推荐从方案1开始
2. **测试功能** - 确保所有功能正常
3. **配置域名** - 使用自定义域名
4. **添加监控** - 监控应用性能
5. **用户反馈** - 收集用户使用反馈

需要帮助？请查看各平台的官方文档或联系技术支持。