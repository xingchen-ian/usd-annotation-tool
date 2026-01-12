import { App } from './app/App'

// Initialize the application
async function initializeApp() {
  try {
    const app = new App()
    await app.initialize()
    console.log('USD协作式空间标注工具已启动')
  } catch (error) {
    console.error('应用初始化失败:', error)
  }
}

initializeApp()