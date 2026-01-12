// Simple test runner to verify property test implementation
import { execSync } from 'child_process'
import { readFileSync } from 'fs'

try {
  console.log('Installing fast-check...')
  execSync('npm install fast-check', { cwd: 'frontend', stdio: 'inherit' })
  
  console.log('Running property-based tests...')
  execSync('npx vitest --run src/viewer/Viewer3D.test.ts', { cwd: 'frontend', stdio: 'inherit' })
  
  console.log('Property tests completed successfully!')
} catch (error) {
  console.error('Test execution failed:', error.message)
  process.exit(1)
}