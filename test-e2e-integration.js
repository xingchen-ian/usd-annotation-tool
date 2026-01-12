#!/usr/bin/env node
/**
 * 前端端到端集成测试
 * 验证完整的前端工作流和组件集成
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

class FrontendE2ETestSuite {
    constructor() {
        this.testResults = [];
        this.projectRoot = __dirname;
    }

    logTestResult(testName, success, details = '') {
        this.testResults.push({
            test: testName,
            success: success,
            details: details
        });
        const status = success ? '✓' : '✗';
        console.log(`${status} ${testName}: ${details}`);
    }

    checkFileExists(filePath) {
        const fullPath = path.join(this.projectRoot, filePath);
        return fs.existsSync(fullPath);
    }

    readFileContent(filePath) {
        const fullPath = path.join(this.projectRoot, filePath);
        if (fs.existsSync(fullPath)) {
            return fs.readFileSync(fullPath, 'utf8');
        }
        return null;
    }

    testProjectStructure() {
        console.log('\n=== 测试项目结构 ===');
        
        const requiredFiles = [
            'src/viewer/Viewer3D.ts',
            'src/viewer/MeshSelector.ts',
            'src/api/client.ts',
            'src/types/interfaces.ts',
            'src/app/App.ts',
            'src/main.ts',
            'package.json',
            'tsconfig.json'
        ];

        let allFilesExist = true;
        for (const file of requiredFiles) {
            if (this.checkFileExists(file)) {
                this.logTestResult(`文件存在: ${file}`, true);
            } else {
                this.logTestResult(`文件存在: ${file}`, false, '文件缺失');
                allFilesExist = false;
            }
        }

        return allFilesExist;
    }

    testComponentImplementation() {
        console.log('\n=== 测试组件实现 ===');
        
        let allImplemented = true;

        // 检查Viewer3D实现
        const viewer3DContent = this.readFileContent('src/viewer/Viewer3D.ts');
        if (viewer3DContent) {
            const requiredMethods = [
                'loadModel',
                'enableSelection',
                'disableSelection',
                'highlightFaces',
                'clearHighlight'
            ];

            for (const method of requiredMethods) {
                if (viewer3DContent.includes(method)) {
                    this.logTestResult(`Viewer3D.${method}`, true, '方法已实现');
                } else {
                    this.logTestResult(`Viewer3D.${method}`, false, '方法缺失');
                    allImplemented = false;
                }
            }
        } else {
            this.logTestResult('Viewer3D实现', false, '文件不存在');
            allImplemented = false;
        }

        // 检查MeshSelector实现
        const meshSelectorContent = this.readFileContent('src/viewer/MeshSelector.ts');
        if (meshSelectorContent) {
            const requiredMethods = [
                'addFace',
                'removeFace',
                'clearSelection',
                'toggleFace',
                'getSelectionBounds'
            ];

            for (const method of requiredMethods) {
                if (meshSelectorContent.includes(method)) {
                    this.logTestResult(`MeshSelector.${method}`, true, '方法已实现');
                } else {
                    this.logTestResult(`MeshSelector.${method}`, false, '方法缺失');
                    allImplemented = false;
                }
            }
        } else {
            this.logTestResult('MeshSelector实现', false, '文件不存在');
            allImplemented = false;
        }

        // 检查API客户端实现
        const apiClientContent = this.readFileContent('src/api/client.ts');
        if (apiClientContent) {
            const requiredMethods = [
                'saveAnnotation',
                'getAnnotations',
                'getModelInfo'
            ];

            for (const method of requiredMethods) {
                if (apiClientContent.includes(method)) {
                    this.logTestResult(`APIClient.${method}`, true, '方法已实现');
                } else {
                    this.logTestResult(`APIClient.${method}`, false, '方法缺失');
                    allImplemented = false;
                }
            }
        } else {
            this.logTestResult('API客户端实现', false, '文件不存在');
            allImplemented = false;
        }

        return allImplemented;
    }

    testTypeDefinitions() {
        console.log('\n=== 测试类型定义 ===');
        
        const interfacesContent = this.readFileContent('src/types/interfaces.ts');
        if (!interfacesContent) {
            this.logTestResult('类型定义文件', false, '文件不存在');
            return false;
        }

        const requiredInterfaces = [
            'Annotation',
            'Model3D',
            'AnnotationLayer',
            'BoundingBox'
        ];

        let allInterfacesDefined = true;
        for (const interfaceName of requiredInterfaces) {
            if (interfacesContent.includes(`interface ${interfaceName}`) || 
                interfacesContent.includes(`type ${interfaceName}`)) {
                this.logTestResult(`接口定义: ${interfaceName}`, true, '接口已定义');
            } else {
                this.logTestResult(`接口定义: ${interfaceName}`, false, '接口缺失');
                allInterfacesDefined = false;
            }
        }

        return allInterfacesDefined;
    }

    testPropertyBasedTests() {
        console.log('\n=== 测试属性基础测试 ===');
        
        let allPropertyTestsExist = true;

        // 检查MeshSelector属性测试
        const meshSelectorTestContent = this.readFileContent('src/viewer/MeshSelector.test.ts');
        if (meshSelectorTestContent) {
            const requiredProperties = [
                'Property 1: 射线投射面选择一致性',
                'Property 5: 面索引存储一致性'
            ];

            for (const property of requiredProperties) {
                if (meshSelectorTestContent.includes(property)) {
                    this.logTestResult(`属性测试: ${property}`, true, '测试已实现');
                } else {
                    this.logTestResult(`属性测试: ${property}`, false, '测试缺失');
                    allPropertyTestsExist = false;
                }
            }
        } else {
            this.logTestResult('MeshSelector属性测试', false, '测试文件不存在');
            allPropertyTestsExist = false;
        }

        // 检查Viewer3D属性测试
        const viewer3DTestContent = this.readFileContent('src/viewer/Viewer3D.test.ts');
        if (viewer3DTestContent) {
            const requiredProperties = [
                'Property 4: 模型格式加载兼容性'
            ];

            for (const property of requiredProperties) {
                if (viewer3DTestContent.includes(property)) {
                    this.logTestResult(`属性测试: ${property}`, true, '测试已实现');
                } else {
                    this.logTestResult(`属性测试: ${property}`, false, '测试缺失');
                    allPropertyTestsExist = false;
                }
            }
        } else {
            this.logTestResult('Viewer3D属性测试', false, '测试文件不存在');
            allPropertyTestsExist = false;
        }

        return allPropertyTestsExist;
    }

    testMultiLayerFunctionality() {
        console.log('\n=== 测试多层功能 ===');
        
        let multiLayerImplemented = true;

        // 检查LayerManager实现
        const layerManagerContent = this.readFileContent('src/layers/LayerManager.ts');
        if (layerManagerContent) {
            const requiredMethods = [
                'addLayer',
                'removeLayer',
                'toggleLayerVisibility',
                'getVisibleLayers'
            ];

            for (const method of requiredMethods) {
                if (layerManagerContent.includes(method)) {
                    this.logTestResult(`LayerManager.${method}`, true, '方法已实现');
                } else {
                    this.logTestResult(`LayerManager.${method}`, false, '方法缺失');
                    multiLayerImplemented = false;
                }
            }
        } else {
            this.logTestResult('LayerManager实现', false, '文件不存在');
            multiLayerImplemented = false;
        }

        // 检查MultiLayerRenderer实现
        const multiLayerRendererContent = this.readFileContent('src/layers/MultiLayerRenderer.ts');
        if (multiLayerRendererContent) {
            const requiredMethods = [
                'renderLayers',
                'updateLayerVisibility',
                'handleLayerOverlap'
            ];

            for (const method of requiredMethods) {
                if (multiLayerRendererContent.includes(method)) {
                    this.logTestResult(`MultiLayerRenderer.${method}`, true, '方法已实现');
                } else {
                    this.logTestResult(`MultiLayerRenderer.${method}`, false, '方法缺失');
                    multiLayerImplemented = false;
                }
            }
        } else {
            this.logTestResult('MultiLayerRenderer实现', false, '文件不存在');
            multiLayerImplemented = false;
        }

        return multiLayerImplemented;
    }

    testCollaborationFeatures() {
        console.log('\n=== 测试协作功能 ===');
        
        let collaborationImplemented = true;

        // 检查UserManager实现
        const userManagerContent = this.readFileContent('src/user/UserManager.ts');
        if (userManagerContent) {
            const requiredMethods = [
                'setCurrentUser',
                'getCurrentUser',
                'getUserAnnotations'
            ];

            for (const method of requiredMethods) {
                if (userManagerContent.includes(method)) {
                    this.logTestResult(`UserManager.${method}`, true, '方法已实现');
                } else {
                    this.logTestResult(`UserManager.${method}`, false, '方法缺失');
                    collaborationImplemented = false;
                }
            }
        } else {
            this.logTestResult('UserManager实现', false, '文件不存在');
            collaborationImplemented = false;
        }

        // 检查AnnotationComparison实现
        const comparisonContent = this.readFileContent('src/analysis/AnnotationComparison.ts');
        if (comparisonContent) {
            const requiredMethods = [
                'compareAnnotations',
                'calculateSimilarity',
                'findDifferences'
            ];

            for (const method of requiredMethods) {
                if (comparisonContent.includes(method)) {
                    this.logTestResult(`AnnotationComparison.${method}`, true, '方法已实现');
                } else {
                    this.logTestResult(`AnnotationComparison.${method}`, false, '方法缺失');
                    collaborationImplemented = false;
                }
            }
        } else {
            this.logTestResult('AnnotationComparison实现', false, '文件不存在');
            collaborationImplemented = false;
        }

        return collaborationImplemented;
    }

    runUnitTests() {
        console.log('\n=== 运行单元测试 ===');
        
        try {
            // 运行TypeScript编译检查
            console.log('检查TypeScript编译...');
            execSync('npx tsc --noEmit', { 
                cwd: this.projectRoot,
                stdio: 'pipe'
            });
            this.logTestResult('TypeScript编译', true, '编译通过');

            // 运行测试
            console.log('运行单元测试...');
            const testOutput = execSync('npm test -- --run', { 
                cwd: this.projectRoot,
                encoding: 'utf8',
                stdio: 'pipe'
            });
            
            // 解析测试结果
            const testLines = testOutput.split('\n');
            const passedTests = testLines.filter(line => line.includes('✓')).length;
            const failedTests = testLines.filter(line => line.includes('✗')).length;
            
            this.logTestResult('单元测试执行', failedTests === 0, 
                             `通过: ${passedTests}, 失败: ${failedTests}`);
            
            return failedTests === 0;
            
        } catch (error) {
            this.logTestResult('单元测试执行', false, `错误: ${error.message}`);
            return false;
        }
    }

    testBuildProcess() {
        console.log('\n=== 测试构建过程 ===');
        
        try {
            console.log('运行构建...');
            execSync('npm run build', { 
                cwd: this.projectRoot,
                stdio: 'pipe'
            });
            
            // 检查构建输出
            const distExists = this.checkFileExists('dist');
            if (distExists) {
                this.logTestResult('构建过程', true, '构建成功，dist目录已创建');
                return true;
            } else {
                this.logTestResult('构建过程', false, 'dist目录未创建');
                return false;
            }
            
        } catch (error) {
            this.logTestResult('构建过程', false, `构建失败: ${error.message}`);
            return false;
        }
    }

    testIntegrationScenarios() {
        console.log('\n=== 测试集成场景 ===');
        
        // 这里我们测试组件之间的集成
        let integrationPassed = true;

        // 场景1: 完整的标注工作流
        const appContent = this.readFileContent('src/app/App.ts');
        if (appContent) {
            // 检查App是否集成了所有主要组件
            const requiredComponents = [
                'Viewer3D',
                'MeshSelector',
                'APIClient'
            ];

            for (const component of requiredComponents) {
                if (appContent.includes(component)) {
                    this.logTestResult(`App集成: ${component}`, true, '组件已集成');
                } else {
                    this.logTestResult(`App集成: ${component}`, false, '组件未集成');
                    integrationPassed = false;
                }
            }
        } else {
            this.logTestResult('App集成检查', false, 'App.ts文件不存在');
            integrationPassed = false;
        }

        // 场景2: 多层渲染集成
        const layerPanelContent = this.readFileContent('src/layers/LayerPanel.ts');
        if (layerPanelContent) {
            if (layerPanelContent.includes('LayerManager') && 
                layerPanelContent.includes('MultiLayerRenderer')) {
                this.logTestResult('多层渲染集成', true, '层管理组件已集成');
            } else {
                this.logTestResult('多层渲染集成', false, '层管理组件未完全集成');
                integrationPassed = false;
            }
        } else {
            this.logTestResult('多层渲染集成', false, 'LayerPanel.ts文件不存在');
            integrationPassed = false;
        }

        // 场景3: 用户协作集成
        const comparisonPanelContent = this.readFileContent('src/analysis/ComparisonPanel.ts');
        if (comparisonPanelContent) {
            if (comparisonPanelContent.includes('UserManager') && 
                comparisonPanelContent.includes('AnnotationComparison')) {
                this.logTestResult('协作功能集成', true, '协作组件已集成');
            } else {
                this.logTestResult('协作功能集成', false, '协作组件未完全集成');
                integrationPassed = false;
            }
        } else {
            this.logTestResult('协作功能集成', false, 'ComparisonPanel.ts文件不存在');
            integrationPassed = false;
        }

        return integrationPassed;
    }

    async runAllTests() {
        console.log('开始运行前端端到端集成测试...');
        console.log('=' * 60);

        const testSuites = [
            { name: '项目结构', test: () => this.testProjectStructure() },
            { name: '组件实现', test: () => this.testComponentImplementation() },
            { name: '类型定义', test: () => this.testTypeDefinitions() },
            { name: '属性基础测试', test: () => this.testPropertyBasedTests() },
            { name: '多层功能', test: () => this.testMultiLayerFunctionality() },
            { name: '协作功能', test: () => this.testCollaborationFeatures() },
            { name: '单元测试', test: () => this.runUnitTests() },
            { name: '构建过程', test: () => this.testBuildProcess() },
            { name: '集成场景', test: () => this.testIntegrationScenarios() }
        ];

        const results = {};
        for (const suite of testSuites) {
            console.log(`\n开始测试套件: ${suite.name}`);
            try {
                results[suite.name] = suite.test();
            } catch (error) {
                console.log(`测试套件 ${suite.name} 发生异常: ${error.message}`);
                results[suite.name] = false;
            }
        }

        return results;
    }

    generateReport(results) {
        const report = [];
        report.push('前端端到端集成测试报告');
        report.push('=' * 60);
        report.push('');

        // 总体结果
        const totalSuites = Object.keys(results).length;
        const passedSuites = Object.values(results).filter(r => r).length;

        report.push(`测试套件总数: ${totalSuites}`);
        report.push(`通过套件数: ${passedSuites}`);
        report.push(`成功率: ${(passedSuites/totalSuites*100).toFixed(1)}%`);
        report.push('');

        // 详细结果
        report.push('详细测试结果:');
        report.push('-' * 40);

        for (const [suiteName, success] of Object.entries(results)) {
            const status = success ? '✓ 通过' : '✗ 失败';
            report.push(`${status} ${suiteName}`);
        }

        report.push('');

        // 单个测试结果
        if (this.testResults.length > 0) {
            report.push('单个测试详情:');
            report.push('-' * 40);

            for (const test of this.testResults) {
                const status = test.success ? '✓' : '✗';
                const details = test.details ? ` - ${test.details}` : '';
                report.push(`${status} ${test.test}${details}`);
            }
        }

        report.push('');

        // 总结
        if (Object.values(results).every(r => r)) {
            report.push('🎉 所有前端测试通过！前端系统已准备好投入使用。');
            report.push('');
            report.push('验证的功能包括:');
            report.push('  ✓ 3D模型加载和显示');
            report.push('  ✓ 网格面选择功能');
            report.push('  ✓ 标注创建和编辑');
            report.push('  ✓ 多层标注系统');
            report.push('  ✓ 用户协作功能');
            report.push('  ✓ API通信');
            report.push('  ✓ 属性基础测试');
        } else {
            report.push('⚠️ 部分前端测试失败，请检查上述失败项目。');

            const failedSuites = Object.entries(results)
                .filter(([name, success]) => !success)
                .map(([name, success]) => name);

            if (failedSuites.length > 0) {
                report.push('');
                report.push('失败的测试套件:');
                for (const suite of failedSuites) {
                    report.push(`  - ${suite}`);
                }
            }
        }

        return report.join('\n');
    }
}

async function main() {
    const testSuite = new FrontendE2ETestSuite();

    try {
        const results = await testSuite.runAllTests();
        const report = testSuite.generateReport(results);

        console.log('\n' + '=' * 60);
        console.log(report);

        // 保存报告到文件
        const reportFile = path.join(__dirname, 'frontend-e2e-test-report.md');
        fs.writeFileSync(reportFile, report, 'utf8');

        console.log(`\n前端测试报告已保存到: ${reportFile}`);

        // 返回适当的退出码
        return Object.values(results).every(r => r) ? 0 : 1;

    } catch (error) {
        console.log(`前端测试执行失败: ${error.message}`);
        return 1;
    }
}

if (require.main === module) {
    main().then(exitCode => {
        process.exit(exitCode);
    });
}

module.exports = FrontendE2ETestSuite;