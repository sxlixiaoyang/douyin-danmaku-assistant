# Douyin Danmaku Assistant (抖音弹幕助手)

[English](#english) | [中文](#中文)

---

## English

### Overview

**Douyin Danmaku Assistant** is a Chrome browser extension that captures danmaku (live stream comments) from Douyin (TikTok's Chinese version) live streams and automatically generates intelligent replies using AI.

### Features

- **Real-time Danmaku Capture**: Uses MutationObserver to monitor DOM changes and capture danmaku in real-time
- **AI-Powered Replies**: Leverages any OpenAI-compatible API to generate contextually relevant responses
- **Smart Filtering**: Automatically filters system messages (user join notifications, like notifications, etc.)
- **Configurable Settings**: Customize AI model, system prompts, and reply interval
- **Easy Installation**: No server required, works directly in the browser

### Technical Principles

#### 1. Danmaku Capture Mechanism
The extension uses a **Content Script** that runs on Douyin live stream pages. It employs the `MutationObserver` API to monitor DOM changes in the danmaku container:

```javascript
// Key selectors for Douyin danmaku container
const DANMAKU_SELECTOR = '[class*="webcast-chatroom___list"]';
const ITEM_SELECTOR = '[class*="webcast-chatroom___item"]';

// Using MutationObserver to detect new danmaku
const observer = new MutationObserver((mutations) => {
  mutations.forEach((mutation) => {
    mutation.addedNodes.forEach((node) => {
      if (node.nodeType === 1 && isDanmakuElement(node)) {
        processNewDanmaku(node);
      }
    });
  });
});
```

#### 2. Message Passing Architecture
The extension follows Chrome's MV3 architecture:
- **Content Script**: Captures danmaku from page DOM
- **Background Script**: Routes messages between components
- **Popup**: User interface for status and controls
- **Settings Page**: Configuration management

```
┌─────────────────┐     chrome.runtime.sendMessage     ┌─────────────────┐
│  Content Script │ ──────────────────────────────────▶ │  Popup/Badge    │
│ (Danmaku Parse) │                                    │   (UI Layer)    │
└─────────────────┘                                    └─────────────────┘
          │                                                      │
          │ chrome.runtime.sendMessage                           │
          ▼                                                      ▼
┌─────────────────┐                                    ┌─────────────────┐
│ Background JS   │ ◀───────────────────────────────────│  Settings Page  │
│ (Message Route) │                                    │ (Configuration) │
└─────────────────┘                                    └─────────────────┘
```

#### 3. AI Reply Generation
- Extracts latest danmaku from captured list
- Sends to user-configured AI API (OpenAI-compatible)
- Parses AI response and injects reply into Douyin input box

#### 4. Reply Injection
Uses `dispatchEvent` with `MouseEvent` to click the SVG send button:

```javascript
const clickEvent = new MouseEvent('click', {
  bubbles: true,
  cancelable: true,
  view: window
});
sendBtn.dispatchEvent(clickEvent);
```

### Installation

1. Download or clone this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" (top right corner)
4. Click "Load unpacked" and select the `douyin-danmaku-plugin` folder
5. The extension icon will appear in your Chrome toolbar

### Configuration

1. Click the extension icon in Chrome toolbar
2. Click "Settings" button to open settings page
3. Configure the following:
   - **API Address**: Your OpenAI-compatible API endpoint (e.g., `http://192.168.10.18:10030/v1`)
   - **API Key**: Your API authentication key
   - **Model ID**: AI model identifier (e.g., `stepfun-ai/step-3.5-flash`)
   - **System Prompt**: Custom instructions for AI reply style

### Usage

1. Open a Douyin live stream (e.g., `https://live.douyin.com/xxxxx`)
2. Click the extension icon
3. Enable "Auto Reply" toggle
4. Set reply interval (default: 10 seconds)
5. The extension will automatically capture danmaku and reply

### Important Notes

- **Login Required**: You must be logged into Douyin to send comments
- **API Configuration**: Ensure your API endpoint is accessible and correctly configured
- **Rate Limiting**: Avoid setting interval too low to prevent API rate limiting

### File Structure

```
douyin-danmaku-plugin/
├── manifest.json          # Extension configuration
├── content-script.js     # Danmaku capture & reply injection
├── background.js         # Message routing
├── popup.html/js         # Main popup UI
├── settings.html/js      # Settings page
├── content-style.css     # UI styles
└── icons/                # Extension icons
```

### License

MIT License

---

## 中文

### 简介

**抖音弹幕助手** 是一款 Chrome 浏览器插件，能够实时捕获抖音直播间的弹幕内容，并通过 AI 自动生成回复。

### 功能特点

- **实时弹幕捕获**：使用 MutationObserver 监听 DOM 变化，实时获取弹幕
- **AI 智能回复**：调用任意 OpenAI兼容 API 生成合适的回复内容
- **智能过滤**：自动过滤系统消息（如"xxx来了"、"为主播点赞了"等）
- **灵活配置**：可自定义 AI 模型、系统提示词、回复间隔等参数
- **即装即用**：无需服务器，直接在浏览器中运行

### 技术原理

#### 1. 弹幕捕获机制
插件通过 **Content Script** 运行在抖音直播间页面，利用 `MutationObserver` API 监听弹幕容器的 DOM 变化：

```javascript
// 抖音弹幕容器选择器
const DANMAKU_SELECTOR = '[class*="webcast-chatroom___list"]';
const ITEM_SELECTOR = '[class*="webcast-chatroom___item"]';

// 使用 MutationObserver 监听新增弹幕
const observer = new MutationObserver((mutations) => {
  mutations.forEach((mutation) => {
    mutation.addedNodes.forEach((node) => {
      if (node.nodeType === 1 && isDanmakuElement(node)) {
        processNewDanmaku(node);
      }
    });
  });
});
```

#### 2. 消息传递架构
插件遵循 Chrome MV3 扩展架构：

```
┌─────────────────┐     chrome.runtime.sendMessage     ┌─────────────────┐
│  Content Script │ ──────────────────────────────────▶ │  Popup/Badge    │
│ (弹幕解析/注入)  │                                    │   (用户界面)     │
└─────────────────┘                                    └─────────────────┘
          │                                                      │
          │ chrome.runtime.sendMessage                           │
          ▼                                                      ▼
┌─────────────────┐                                    ┌─────────────────┐
│ Background JS   │ ◀───────────────────────────────────│  Settings Page  │
│ (消息路由)      │                                    │ (设置页面)      │
└─────────────────┘                                    └─────────────────┘
```

#### 3. AI 回复生成流程
1. 从捕获的弹幕列表中提取最新弹幕
2. 发送到用户配置的 AI API（OpenAI 兼容格式）
3. 解析 AI 返回内容，注入到抖音输入框

#### 4. 回复注入机制
通过 `dispatchEvent` 派发 `MouseEvent` 点击 SVG 发送按钮：

```javascript
const clickEvent = new MouseEvent('click', {
  bubbles: true,
  cancelable: true,
  view: window
});
sendBtn.dispatchEvent(clickEvent);
```

### 安装步骤

1. 下载或克隆本仓库
2. 打开 Chrome，访问 `chrome://extensions/`
3. 开启右上角的"开发者模式"
4. 点击"加载已解压的扩展程序"
5. 选择 `douyin-danmaku-plugin` 文件夹
6. 扩展程序图标将出现在 Chrome 工具栏中

### 配置说明

1. 点击 Chrome 工具栏中的扩展程序图标
2. 点击"设置"按钮打开设置页面
3. 配置以下参数：
   - **API 地址**：OpenAI 兼容 API 端点（如 `http://192.168.10.18:10030/v1`）
   - **API 密钥**：您的 API 认证密钥
   - **模型 ID**：AI 模型标识符（如 `stepfun-ai/step-3.5-flash`）
   - **系统提示词**：自定义 AI 回复风格指令

### 使用方法

1. 打开抖音直播间（如 `https://live.douyin.com/xxxxx`）
2. 点击扩展程序图标
3. 开启"自动回复"开关
4. 设置回复间隔（默认 10 秒）
5. 扩展程序将自动捕获弹幕并发送回复

### 注意事项

- **需要登录**：发送评论需要抖音账号登录状态
- **API 配置**：确保 API 地址可访问且配置正确
- **频率控制**：建议间隔不要设置过短，避免触发 API 限流

### 文件结构

```
douyin-danmaku-plugin/
├── manifest.json          # 扩展程序配置
├── content-script.js     # 弹幕捕获与回复注入
├── background.js         # 消息路由
├── popup.html/js         # 弹窗主界面
├── settings.html/js      # 设置页面
├── content-style.css     # 界面样式
└── icons/                # 扩展程序图标
```

### 技术栈

- **Chrome Extension Manifest V3**
- **JavaScript (ES6+)**
- **MutationObserver API**
- **OpenAI Chat Completions API**

### License

MIT License
