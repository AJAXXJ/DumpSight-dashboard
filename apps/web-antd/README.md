# DPDK-AI 监控分析系统 (Web Antd)

> **基于 [Vue Vben Admin](https://vben.pro) 5.x 构建的 DPDK-AI 监控分析前端应用**

[![Vue](https://img.shields.io/badge/Vue-3.5-4FC08D?logo=vuedotjson&logoColor=white)](https://vuejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vitejs.dev)
[![Ant Design Vue](https://img.shields.io/badge/Ant%20Design%20Vue-4-0170FE?logo=antdesign&logoColor=white)](https://antdv.com)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## 目录

- [项目概述](#项目概述)
- [技术栈](#技术栈)
- [环境要求](#环境要求)
- [快速开始](#快速开始)
- [项目结构](#项目结构)
- [功能模块](#功能模块)
  - [仪表盘](#仪表盘)
  - [实例监控](#实例监控)
  - [告警中心](#告警中心)
  - [案例库](#案例库)
  - [知识库](#知识库)
  - [AI 智能助手](#ai-智能助手)
- [环境变量](#环境变量)
- [构建部署](#构建部署)
- [许可协议](#许可协议)

---

## 项目概述

本项目是 **DPDK-AI 监控分析系统** 的前端界面，提供对 DPDK (Data Plane Development Kit) 数据面开发套件运行状态的实时监控、崩溃分析、告警管理、案例知识库等功能。

应用基于 [Vue Vben Admin](https://vben.pro) 5.x 企业级后台管理框架，采用 **Ant Design Vue** 作为 UI 组件库，并深度集成了 DPDK 监控数据的可视化能力。

### 主要能力

- **DPDK 节点管理**：实时监控 DPDK 客户端节点和进程实例状态
- **时序指标可视化**：通过 ECharts 展示流量带宽、包速率、CPU 使用率、内存池等时序数据
- **崩溃分析**：调用栈图谱 (Vue Flow) 与多线程时间线 (SVG) 可视化，辅助快速定位崩溃根因
- **智能告警**：支持告警规则配置、邮件 SMTP 配置、通知模板管理和邮件发送记录追踪
- **AI 智能问答**：集成流式 AI 对话，支持故障分析和修复建议
- **案例库**：DPDK 崩溃案例归档、检索和管理
- **知识库**：支持文件上传、管理和检索
- **国际化**：支持中文 (zh-CN) 和英文 (en-US)

---

## 技术栈

| 类别       | 技术                                                                                     |
| ---------- | ---------------------------------------------------------------------------------------- |
| 框架       | [Vue 3](https://vuejs.org) + [TypeScript](https://www.typescriptlang.org)                |
| 构建工具   | [Vite](https://vitejs.dev) 6                                                             |
| UI 组件库  | [Ant Design Vue](https://antdv.com) 4                                                    |
| 状态管理   | [Pinia](https://pinia.vuejs.org)                                                         |
| 路由       | [Vue Router](https://router.vuejs.org)                                                   |
| 图表       | [ECharts](https://echarts.apache.org) (`@vben/plugins/echarts`)                          |
| 流程图     | [Vue Flow](https://vueflow.dev) (`@vue-flow/core`)                                       |
| 时间线     | 纯 SVG 自定义组件                                                                        |
| 国际化     | 自建 i18n 方案 (`#/locales`)                                                             |
| CSS 方案   | [Tailwind CSS](https://tailwindcss.com) + Scoped CSS                                     |
| HTTP 客户端| [Axios](https://axios-http.com) (`@vben/request`)                                        |
| 日期处理   | [Day.js](https://day.js.org)                                                             |
| 编辑器     | [md-editor-v3](https://github.com/imzbf/md-editor-v3) (Markdown)                        |

---

## 环境要求

- **Node.js** >= 18.x (推荐 20.x)
- **pnpm** >= 9.x
- 如需本地开发 Mock 服务，需配合后端或 Nitro Mock 服务

---

## 快速开始

```bash
# 1. 安装依赖（在项目根目录执行）
pnpm install

# 2. 启动开发服务器
pnpm --filter @vben/web-antd dev

# 或进入子目录
cd apps/web-antd
pnpm dev
```

启动后默认访问地址：`http://localhost:5666`

---

## 项目结构

```
apps/web-antd/
├── .env                       # 公共环境变量
├── .env.analyze               # 分析构建环境变量
├── .env.development           # 开发环境变量
├── .env.production            # 生产环境变量
├── index.html                 # HTML 入口
├── package.json               # 项目配置
├── postcss.config.mjs         # PostCSS 配置
├── tailwind.config.mjs        # Tailwind CSS 配置
├── tsconfig.json              # TypeScript 配置
├── tsconfig.node.json         # Node TypeScript 配置
├── vite.config.mts            # Vite 构建配置
├── public/                    # 静态资源
│   └── favicon.ico
└── src/
    ├── main.ts                # 应用入口
    ├── bootstrap.ts           # 应用启动引导
    ├── app.vue                # 根组件
    ├── preferences.ts         # 偏好设置覆盖
    ├── adapter/               # 组件适配器
    │   ├── form.ts            # 表单适配
    │   ├── vxe-table.ts       # 表格适配
    │   └── component/         # 组件适配器入口
    ├── api/                   # API 请求层
    │   ├── request.ts         # HTTP 客户端配置 (含 Token 刷新)
    │   ├── index.ts           # API 统一导出
    │   ├── core/              # 核心 API (认证/菜单/用户)
    │   ├── dashboard/         # 仪表盘 API
    │   │   ├── client.ts      # 客户端与实例列表
    │   │   ├── crash.ts       # 崩溃报告
    │   │   ├── statics.ts     # 全局统计
    │   │   └── timeseries.ts  # 时序指标
    │   ├── alert.ts           # 告警中心 API
    │   ├── case.ts            # 案例库 API
    │   ├── chat.ts            # AI 对话 API (流式)
    │   └── knowledge.ts       # 知识库 API
    ├── components/            # 公共组件
    │   ├── AgentChat/         # AI 智能助手组件
    │   │   ├── ChatPanel.vue
    │   │   ├── FloatingButton.vue
    │   │   └── useChat.ts     # 对话状态管理
    │   ├── CallGraph/         # 调用栈图谱组件
    │   │   ├── index.vue
    │   │   ├── NormalNode.vue
    │   │   ├── CrashNode.vue
    │   │   └── useGraphLayout.ts
    │   └── CrashTimeline/     # 崩溃时间线组件
    │       └── index.vue
    ├── layouts/               # 布局组件
    │   ├── auth.vue
    │   └── basic.vue
    ├── locales/               # 国际化配置
    │   ├── index.ts
    │   └── langs/
    │       ├── en-US/
    │       └── zh-CN/
    ├── router/                # 路由配置
    │   ├── index.ts
    │   ├── guard.ts           # 路由守卫
    │   ├── access.ts          # 权限控制
    │   └── routes/
    │       ├── core.ts        # 核心路由 (登录/404/关于等)
    │       └── modules/       # 功能模块路由
    │           ├── dashboard.ts
    │           ├── alert.ts
    │           ├── case.ts
    │           ├── knowledge.ts
    │           ├── instance.ts
    │           └── timeseries.ts
    ├── store/                 # 状态管理
    │   ├── index.ts
    │   └── auth.ts            # 认证状态
    └── views/                 # 页面视图
        ├── _core/             # 核心页面
        │   ├── about/
        │   ├── authentication/  (登录/注册/找回密码)
        │   ├── fallback/        (404/403/500/维护中)
        │   └── profile/         (个人设置)
        ├── dashboard/
        │   └── workspace/       # 仪表盘工作台
        │       ├── index.vue
        │       ├── workspace-client-card.vue
        │       └── instance/    # 实例列表
        │           ├── index.vue
        │           ├── workspace-instance-card.vue
        │           └── timeseries/  # 实例监控 (时序指标)
        │               └── index.vue
        ├── alert-center/        # 告警中心
        │   ├── rules/           # 告警规则
        │   ├── smtp/            # SMTP 配置
        │   ├── templates/       # 通知模板
        │   └── logs/            # 邮件记录
        ├── case/                # 案例库
        └── knowledge/           # 知识库
```

---

## 功能模块

### 仪表盘

仪表盘工作台展示所有 DPDK 客户端节点的运行状态，包括：

- 客户端列表卡片（主机名、操作系统、DPDK 版本、运行实例数、活跃状态）
- 全局统计概览（客户端数、进程数、核心数、案例数）
- 点击客户端进入实例列表页面
- 点击实例进入实时监控详情页

### 实例监控

针对单个 DPDK 进程实例提供全面的实时监控能力：

- **端口状态**：链路状态、双工模式、RX/TX 速率、包大小、错误统计
- **内存池**：Mempool 使用率、池大小、元素大小、缓存压力
- **lcore CPU 状态**：实时 & 5s 统计，活跃核心数、平均/最大使用率、最热核心
- **队列状态**：活跃队列数、不均衡率、各队列包分布柱状图
- **进程信息**：PID、存活状态、采样次数、时间窗口

**ECharts 时序图表（5 秒自动轮询）**：

| 图表名称     | 指标说明                 |
| ------------ | ------------------------ |
| 流量带宽     | RX bps / TX bps          |
| 包速率       | RX pps / TX pps          |
| lcore CPU 使用率 | 各核心使用率趋势     |
| Mempool 使用率   | 各内存池使用率趋势   |
| 错误统计     | RX ierrors / RX nombuf   |
| 队列分布     | 各队列包数量趋势         |

### 崩溃分析

崩溃报告详情页提供两种可视化分析工具：

1. **调用栈图谱** (`CallGraph`)：基于 Vue Flow 的交互式有向图
   - 支持缩放、拖拽、平移
   - 区分入口帧、普通帧、崩溃帧（颜色标记）
   - 点击节点展示详细信息面板

2. **多线程时间线** (`CrashTimeline`)：基于 SVG 的自定义泳道图
   - 多线程并行事件展示
   - 崩溃帧菱形高亮标记
   - 同线程事件连线 + 时间轴刻度
   - Hover 弹出函数详情 tooltip

### 告警中心

完整的告警通知管理系统：

| 功能           | 说明                                                         |
| -------------- | ------------------------------------------------------------ |
| **告警规则**   | 管理告警触发规则，支持类型 (realtime_threshold / crash_event / trend_anomaly)、严重级别 (critical / warning / info)、触发条件、收件人、关联通知模板 |
| **SMTP 配置**  | 配置邮件服务器 (Host/Port/SSL/认证)，支持连接测试             |
| **通知模板**   | 自定义邮件通知模板，支持字段排序 (告警摘要、故障报告、调用链、日志内容、修复建议、指标快照) |
| **邮件记录**   | 追踪邮件发送状态 (成功/失败)、告警等级 (P1/P2/P3)            |

**告警模板字段**：

| 字段名           | 类型           | 说明                   |
| ---------------- | -------------- | ---------------------- |
| `alert_summary`  | 告警摘要       | 触发概览与基础信息     |
| `crash_report`   | 故障报告       | 崩溃原因与影响范围     |
| `call_chain`     | 调用链信息     | 故障调用路径           |
| `log_excerpt`    | 日志内容       | 故障前后关键日志片段   |
| `fix_suggestion` | 修复建议       | 系统生成的处置建议     |
| `metric_snapshot`| 指标快照       | CPU/内存/错误率快照    |

### 案例库

DPDK 崩溃案例归档管理：

- 案例列表分页展示
- 案例详情包含：崩溃函数、崩溃类型、信号名称、根因分析、DPDK 子系统、缺失库文件、修复步骤、异常标志等
- 支持案例的增删查操作

### 知识库

文件知识库管理：

- 支持文件上传（通过预签名 URL 上传到对象存储）
- 文件列表分页展示（文件名、类型、大小、上传时间）
- 支持文件删除

### AI 智能助手

浮动在界面右下角的 AI 对话助手：

- **流式对话**：基于 Server-Sent Events (SSE) 实现实时流式响应
- **对话持久化**：自动保存到 localStorage，刷新不丢失
- **可取消**：支持中断正在进行的请求
- **清空历史**：一键清空对话记录
- 适用于 DPDK 故障诊断、修复建议等场景

---

## 环境变量

| 变量名                      | 默认值                | 说明                              |
| --------------------------- | --------------------- | --------------------------------- |
| `VITE_APP_TITLE`            | DPDK-AI监控分析系统   | 应用标题                          |
| `VITE_APP_NAMESPACE`        | vben-web-antd         | 缓存/Store 命名空间               |
| `VITE_APP_STORE_SECURE_KEY` | -                     | Store 加密密钥                    |
| `VITE_PORT`                 | 5666                  | 开发服务器端口                    |
| `VITE_BASE`                 | `/`                   | 基础路径                          |
| `VITE_GLOB_API_URL`         | `/api`                | 后端 API 地址                     |
| `VITE_GLOB_DPDK_URL`        | `/dpdk`               | DPDK 数据 API 地址                |
| `VITE_NITRO_MOCK`           | true                  | 是否开启 Nitro Mock 服务 (开发)   |
| `VITE_DEVTOOLS`             | true                  | 是否开启 DevTools (开发)          |
| `VITE_COMPRESS`             | none                  | 构建压缩方式 (none/brotli/gzip)   |
| `VITE_ROUTER_HISTORY`       | hash                  | 路由模式 (hash/history)           |
| `VITE_INJECT_APP_LOADING`   | true                  | 是否注入全局 loading              |
| `VITE_PWA`                  | false                 | 是否开启 PWA                      |
| `VITE_ARCHIVER`             | true                  | 是否生成 dist.zip                 |

---

## 构建部署

```bash
# 生产构建
pnpm --filter @vben/web-antd build

# 构建产物输出到 apps/web-antd/dist/

# 分析构建 (含 Bundle Visualizer)
pnpm build:analyze

# 预览构建产物
pnpm preview
```

构建产物为纯静态文件，可部署到任意 Web 服务器 (Nginx / Apache / CDN)。

### Nginx 配置参考

```nginx
server {
    listen       80;
    server_name  your-domain.com;

    location / {
        root   /path/to/dist;
        try_files $uri $uri/ /index.html;
        index  index.html;
    }

    location /api/ {
        proxy_pass http://your-backend:port/;
    }

    location /dpdk/ {
        proxy_pass http://your-dpdk-backend:5000/dpdk/;
    }
}
```

---

## 许可协议

[MIT License](../../LICENSE)

Copyright (c) 2026 XUT CV
