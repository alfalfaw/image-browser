# 图片浏览器 (image-browser)

一个基于 **Express + React** 的 Web 图片管理与浏览应用。以「文件夹」为单位组织图片，支持拖拽/批量上传、文件夹与图片的增删改、以及文件夹内图片的拖拽排序与持久化。

## 功能特性

- **图片上传**
  - 支持**拖拽上传**与**勾选多张图片**上传
  - 单次最多上传 20 张，文件名自动追加时间戳避免冲突
  - 可指定上传到某个已存在的文件夹
- **文件夹管理**
  - 新建文件夹、重命名文件夹、删除文件夹
- **图片批量操作**
  - 勾选多张图片后**批量移动到**其他文件夹（弹窗选择目标文件夹）
  - 勾选多张图片后**批量删除**
- **图片管理**
  - 单张/批量**重命名**（采用临时文件名机制避免相互覆盖冲突）
  - 点击图片**放大查看**
- **排序**
  - 进入文件夹后可**拖拽图片重新排序**
  - 排序结果持久化保存到该文件夹的 `order.json`，刷新后保持
- **部署友好**
  - 前端构建产物由后端 Express 直接托管，单端口访问

## 技术栈

| 层 | 技术 |
|----|------|
| 前端 | React 19、react-router-dom、@dnd-kit（拖拽）、axios、Create React App |
| 后端 | Node.js、Express、Multer（文件上传）、CORS |
| 存储 | 本地文件系统（图片存于磁盘，排序记录存于 `order.json`） |

## 目录结构

```
image-browser/
├── server/                # 后端服务
│   ├── app.js             # Express 入口（路由、静态托管、端口 21865）
│   ├── svc.js             # 注册为 Windows 服务（node-windows）
│   ├── models/            # 数据模型
│   ├── public/            # 前端构建产物（由 web 构建生成，被后端托管）
│   ├── uploads/           # 运行时用户上传图片（由 baseDir/uploads 软链/映射）
│   └── package.json
├── web/                   # 前端（Create React App）
│   ├── src/               # 源码（components / App / index）
│   ├── public/
│   ├── .env               # REACT_APP_API_URL 等前端环境变量
│   └── package.json
└── package.json
```

## 环境要求

- Node.js ≥ 14（推荐 18+）
- 包管理器：npm 或 pnpm（项目同时包含 `package-lock.json` 与 `pnpm-lock.yaml`）

## 快速开始

> 默认数据根目录为 `D:\素材`（可在 `server/app.js` 的 `baseDir` 修改），
> 后端默认端口 `21865`。

### 方式一：开发模式（前后端分离，支持热更新）

开两个终端：

```bash
# 终端 1：启动后端
cd server
npm install
npm start            # 或 node app.js，监听 http://localhost:21865

# 终端 2：启动前端开发服务器
cd web
npm install
npm start            # Create React App，默认 http://localhost:3000
```

前端通过 `web/.env` 中的 `REACT_APP_API_URL=http://localhost:21865` 调用后端接口，
后端已开启 CORS，因此开发模式下前后端可跨端口直接通信。打开
**http://localhost:3000** 即可使用。

### 方式二：生产模式（构建后由后端统一托管）

```bash
# 1. 构建前端（输出到 server/public，由 BUILD_PATH=../server/public 指定）
cd web
npm install
npm run build

# 2. 启动后端，后端会托管 server/public 内的页面并同时提供 API
cd ../server
npm install
npm start
```

打开 **http://localhost:21865** 即可访问完整应用。

### 注册为 Windows 服务（可选）

`server/svc.js` 使用 `node-windows` 将服务注册为 Windows 后台服务（需先安装 `node-windows`）：

```bash
cd server
npm install node-windows   # 若未安装
npm run service install    # 安装并启动服务
npm run service            # 卸载服务
```

## 配置说明

| 配置项 | 位置 | 默认值 | 说明 |
|--------|------|--------|------|
| 数据根目录 | `server/app.js` → `baseDir` | `D:\素材` | 图片实际存储于 `<baseDir>/uploads`，静态资源通过 `/uploads` 暴露 |
| 服务端口 | `server/app.js` → `port` | `21865` | Express 监听端口 |
| 前端 API 地址 | `web/.env` → `REACT_APP_API_URL` | `http://localhost:21865` | 前端请求后端的基础地址 |
| 构建输出路径 | `web/.env` → `BUILD_PATH` | `../server/public` | `npm run build` 产物目标目录 |

## 主要 API

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/upload` | 上传图片（字段 `images`，可选 `folder`） |
| GET | `/folders` | 列出所有文件夹 |
| POST | `/folders` | 新建文件夹（`name`） |
| PUT | `/folders/:oldName` | 重命名文件夹（`newName`） |
| DELETE | `/folders/:name` | 删除文件夹 |
| GET | `/folders/:folderName/images` | 列出文件夹内图片（按 `order.json` 排序） |
| POST | `/images/move` | 批量移动图片（`images`, `targetFolder`） |
| DELETE | `/images` | 批量删除图片（`images`） |
| PUT | `/images/rename` | 批量重命名（`renames: [{image, newName}]`） |
| PUT | `/folders/:folderName/reorder` | 保存排序（`order: [...]`） |

> 注意：以上接口未做鉴权，请勿直接暴露于公网；生产环境请补充权限与安全处理。

## 备注

- `server/uploads/` 为运行时上传目录，已被 `.gitignore` 忽略（保留 `.gitkeep`）。
- `web/.env`、`web/.env.production` 含环境配置，已被 `.gitignore` 忽略，请勿提交敏感信息。
