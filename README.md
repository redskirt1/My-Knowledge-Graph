# My Knowledge Graph

[中文](#中文说明) | [English](#english)

## 中文说明

`My Knowledge Graph` 是一个完全本地运行的知识图谱网页应用，帮助你把知识体系拆成层级结构，查看知识缺口，并用可视化方式追踪学习进度。

### 功能特性

- 支持创建多棵知识树
- 用天体轨道的视觉方式展示知识层级
- 节点状态支持 `未学习 / 学习中 / 已学完`
- 子节点状态变化后，父节点状态自动汇总
- 支持快速切换节点状态，减少逐个编辑的操作成本
- 支持导入 AI 生成的 JSON，快速创建新知识树
- 支持上传本地 JSON 文件导入
- 支持导出全部数据为 JSON
- 应用数据自动读写本地文件，而不是浏览器 `localStorage`
- 支持通过桌面启动脚本一键打开

### 本地数据文件

应用默认读写这个文件：

- `data/knowledge-graph-data.json`

你可以：

- 在应用界面里直接修改，内容会自动写回本地文件
- 直接用编辑器手动修改这个 JSON 文件
- 修改后点击“从文件重载”刷新到界面
- 在不同电脑之间直接复制这个文件来同步数据

如果这个文件不存在，启动时会基于 `sample-data.json` 自动生成。

### 数据结构

每个节点遵循以下结构：

```json
{
  "title": "知识点名称",
  "description": "知识点说明",
  "status": "not_started",
  "children": []
}
```

`status` 可用值：

- `not_started`
- `learning`
- `mastered`

### 启动方式

1. 双击 `launch.command`
2. 浏览器会自动打开本地地址
3. 保持终端窗口开启，关闭窗口则停止应用

如果浏览器没有自动打开，也可以手动访问终端里打印的本地地址。

### 项目结构

- `index.html`: 页面结构
- `styles.css`: 科技感视觉样式
- `app.js`: 前端交互、状态逻辑与数据处理
- `prompt-template.md`: AI 生成知识树的提示词模板
- `sample-data.json`: 示例数据
- `data/knowledge-graph-data.json`: 实际读写的数据文件
- `scripts/launch.py`: 本地启动与文件 API
- `launch.command`: 桌面可双击的启动入口

## English

`My Knowledge Graph` is a fully local web app for building personal knowledge maps. It helps you break a domain into hierarchical topics, identify knowledge gaps, and track learning progress through a sci-fi orbital visualization.

### Features

- Create and manage multiple knowledge trees
- Visualize topic hierarchies as planets and orbital nodes
- Track progress with `not_started / learning / mastered`
- Automatically derive parent status from child nodes
- Quick status updates to reduce repetitive left-panel editing
- Import AI-generated JSON to create new trees quickly
- Upload local JSON files for import
- Export all data as JSON
- Persist data to a local file instead of browser `localStorage`
- Launch locally with a desktop-friendly startup script

### Local Data File

The app reads from and writes to:

- `data/knowledge-graph-data.json`

You can:

- edit data directly in the app and have it saved back to disk
- edit the JSON file manually in your editor
- click `Reload From File` in the app after manual edits
- move the data file between computers to sync your graph

If the file does not exist, it will be created automatically from `sample-data.json` on startup.

### Data Shape

Each node uses this structure:

```json
{
  "title": "Topic name",
  "description": "Topic description",
  "status": "not_started",
  "children": []
}
```

Supported `status` values:

- `not_started`
- `learning`
- `mastered`

### Run Locally

1. Double-click `launch.command`
2. Your browser will open the local app URL automatically
3. Keep the terminal window open while using the app

If the browser does not open automatically, visit the local URL printed in the terminal.

### Project Structure

- `index.html`: page structure
- `styles.css`: visual styling
- `app.js`: frontend behavior, status logic, and data handling
- `prompt-template.md`: AI prompt template for generating trees
- `sample-data.json`: sample data
- `data/knowledge-graph-data.json`: primary persisted data file
- `scripts/launch.py`: local launcher and file API
- `launch.command`: double-clickable launcher
