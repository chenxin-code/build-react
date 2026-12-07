# build-react

React 18 + JavaScript + Vite 项目，从 build-vue2 / build-vue3 迁移的 Demo 页面集合。

## 在线演示

访问 https://chenxin-code.github.io/build-react/

## 技术栈

- React 18
- JavaScript
- Vite 6
- React Router 6
- Ant Design 5
- Redux Toolkit
- Mitt
- Axios
- Three.js
- Lodash

## 开发

```bash
npm install
npm run dev
```

访问 `http://localhost:333`

## Demo 页面

| 页面 | 路由 | 说明 |
|------|------|------|
| 百度地图搜索/定位 | `/demo/baiduMap-search-locate` | 地址自动完成搜索 + 地图定位 |
| 水滴 | `/demo/water` | CSS 动画水滴效果 |
| 批量创建计划 | `/demo/batch-create-plan` | 产品计划批量生成 |
| 3D地球 | `/demo/3d-earth` | Three.js 3D 地球，支持拖拽/缩放/自转 |
| 分组排序 | `/demo/group-order` | 数据分组与升/降序排序 |
| 第三方接口测试 | `/demo/test-api` | 百度新闻 / 淘宝搜索提示接口调用与结果展示 |
| 父子组件通信 | `/demo/father-son-component` | props / 回调 / context / ref 四种组件通信方式 |
| 兄弟组件通信 | `/demo/brother-component` | Redux 与 eventBus 两种兄弟组件通信方式 |
| 迷宫 | `/demo/maze` | 嵌套子路由：递归回溯 / 栈 + 生成器两种解法动画 |
| CF轮回抽奖 | `/demo/cf-samsara` | 环形奖池跑马灯抽奖，抽中即出池、次数封顶、顶级奖励自选，钥匙消耗按斐波那契递增 |

## 路由说明

- `/` 根路径自动重定向到 `/demo`
- 未匹配的路由兜底重定向到 `/404` 页面

## 项目结构

```
src/
├── api/              # API 请求封装
├── component/        # 公共组件
├── page/demo/        # Demo 页面
├── res/              # 静态资源
├── router.jsx        # 路由配置
├── App.jsx           # 应用入口
└── main.jsx          # 挂载入口
```

## 自动部署

本项目已配置 GitHub Actions 自动部署到 GitHub Pages：

- **触发条件**: 推送代码到 `master` 分支
- **部署流程**: 自动构建 → 发布到 `gh-pages` 分支 → GitHub Pages 读取
- **访问地址**: https://chenxin-code.github.io/build-react/

### 部署配置

- `.github/workflows/deploy.yml` - GitHub Actions 工作流配置，Node 20 环境，依赖用 `npm ci` 按 `package-lock.json` 锁定安装
- `package-lock.json` - 需提交到仓库，否则 CI 会按 `package.json` 的 `^` 范围重新解析版本，导致线上构建和本地不一致
- `vite.config.js` - `base` 根据环境动态设置：
  - 开发环境: `/`
  - 生产环境: `/build-react/`
