# 农业诊断应用 (Agricultural Diagnostic App)

一个基于React Native开发的智能农业诊断应用，帮助农民快速识别和诊断农作物病害。

## 功能特点

- 🔐 用户认证系统
- 📱 病害智能诊断
- 📚 病害百科知识库
- 👤 个人诊断历史记录
- 💬 用户反馈系统
- ⚙️ 系统设置

## 技术栈

- React Native 0.77.1
- TypeScript
- Redux Toolkit
- React Navigation
- Gluestack UI
- NativeWind (TailwindCSS)
- React Hook Form
- Axios

## 开始使用

### 环境要求

- Node.js >= 18
- React Native CLI
- Android Studio (Android开发)
- Xcode (iOS开发)

### 安装步骤

1. 克隆项目

```bash
git clone [项目地址]
cd AgriculturalDiagnosticApp
```

2. 安装依赖

```bash
# 使用npm
npm install

# 或使用yarn
yarn install
```

3. iOS额外设置

```bash
# 安装CocoaPods依赖
cd ios
bundle install
bundle exec pod install
cd ..
```

### 运行项目

1. 启动Metro服务器

```bash
# 使用npm
npm start

# 或使用yarn
yarn start
```

2. 运行应用

Android:

```bash
npm run android
# 或
yarn android
```

iOS:

```bash
npm run ios
# 或
yarn ios
```

## 项目结构

```
src/
├── screens/          # 页面组件
├── components/       # 可复用组件
├── routes/          # 导航配置
├── store/           # Redux状态管理
├── services/        # API服务
├── hooks/           # 自定义Hooks
├── utils/           # 工具函数
└── assets/          # 静态资源
```

## 主要功能模块

### 认证模块

- 登录/注册
- 忘记密码
- 创建密码

### 首页模块

- 快速诊断
- 诊断历史
- 功能导航

### 百科模块

- 病害列表
- 病害详情
- 搜索功能

### 个人中心

- 用户信息
- 诊断历史
- 反馈历史
- 系统设置

## 开发指南

### 代码规范

- 使用ESLint进行代码检查
- 使用Prettier进行代码格式化
- 遵循TypeScript类型定义

### 提交规范

- feat: 新功能
- fix: 修复bug
- docs: 文档更新
- style: 代码格式
- refactor: 重构
- test: 测试
- chore: 构建过程或辅助工具的变动

## 贡献指南

1. Fork 项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 提交Pull Request

## 许可证

[添加许可证信息]

## 联系方式

[添加联系方式]


## 2026-10-14 dependency security backports

Use Node 22.23.3 and `npm ci` with the committed lockfile. Peer-dependency bypass is disabled in `.npmrc`; RNEUI base/themed use the matching official 5.0.0 release and their published testing peers are explicit. Normal clean installation and the real ListItem/SearchBar APIs are regression-tested. Legacy vector-icon fallback remains available; its deprecation warning is not suppressed.

`image-size` is pinned to the official fixed 2.0.4 release, and `fast-xml-parser` to 5.11.2. Metro's actual asset reader is adapted to the 2.x buffer API while retaining file-path reads. `npm run postinstall` automatically applies seven exact-source security/compatibility edits from `scripts/security-patches.json`; SHA256 preflight rejects changed sources before writing. `npm run security:verify` checks that every required patch is present, and repeated application is idempotent.

The reviewed backports cover braces deep recursion, node-forge's nested DigestAlgorithm element count/NULL content, and sprintf-js numeric precision/field-width bounds. Brace nesting beyond the supported bound raises a controlled SyntaxError; sprintf normalizes unsupported numeric precision and limits individual field width to 10000. Ordinary glob expansion, legitimate signatures and normal formatting remain tested. Upstream package names, versions and licenses are retained, so npm audit will still flag versions with no official fixed release; do not suppress or reinterpret those alerts as zero vulnerabilities.

Run `npm test -- --runInBand` (22 tests) and `npm run test:security` (13 tests, including isolated demonstrations of the original flaws, malformed image/XML inputs, real Metro asset reads and manifest parsing). Clean install reproduces the source patches automatically. Android emulator and intranet ARM64 builds must also pass; physical-device and complete real weak-network coverage remain separate verification requirements.

References: https://github.com/advisories/GHSA-vfj7-8cjw-p6xm ; https://github.com/advisories/GHSA-86w9-cpqp-85rv ; https://github.com/advisories/GHSA-hp3w-g68c-fv3c ; https://github.com/advisories/GHSA-5p2g-fcmc-qvqq ; https://github.com/advisories/GHSA-gh4j-gqv2-49f6 .

The emulator UI check also exposed a pre-existing encyclopedia search focus loss: a nested Header component remounted on each character. Its content now renders within the stable parent tree. The page regression checks native TextInput identity through multiple characters, complete query submission and clearing the applied filter. Search/clear symbols use the existing SVG icons, and empty search results are explicit.

Final version-based audit on 2026-10-14: all dependencies 68 alerts (62 high/6 moderate); omit=dev 51 (45 high/6 moderate). Only braces, node-forge and sprintf-js are root advisories; the explicit testing peers of RNEUI5 increase the production graph paths. Both raw audit scopes are retained, and reviewed source mitigations are not an official zero-alert audit.
