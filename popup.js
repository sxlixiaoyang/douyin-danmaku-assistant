// 抖音弹幕助手 - Popup 脚本

let danmakuList = [];
let selectedDanmaku = null;
let aiMessages = [];
let isCapturing = false;
let aiProcessedCount = 0;
let repliedCount = 0;
let autoReplyTimer = null;
let autoReplyEnabled = false;

const statusDot = document.getElementById('statusDot');
const statusText = document.getElementById('statusText');
const pageInfo = document.getElementById('pageInfo');
const captureBtn = document.getElementById('captureBtn');
const clearBtn = document.getElementById('clearBtn');
const danmakuListEl = document.getElementById('danmakuList');
const aiMessagesEl = document.getElementById('aiMessages');
const aiInput = document.getElementById('aiInput');
const aiSendBtn = document.getElementById('aiSendBtn');
const totalDanmakuEl = document.getElementById('totalDanmaku');
const aiProcessedEl = document.getElementById('aiProcessed');
const repliedCountEl = document.getElementById('repliedCount');
const autoReplyToggle = document.getElementById('autoReplyToggle');
const autoReplyInterval = document.getElementById('autoReplyInterval');
const testAutoReplyBtn = document.getElementById('testAutoReplyBtn');

// 初始化
document.addEventListener('DOMContentLoaded', async () => {
  await checkPageStatus();
  setupEventListeners();
  loadFromStorage();
});

// 检查页面状态
async function checkPageStatus() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (tab && tab.url && tab.url.includes('douyin.com')) {
      statusDot.classList.add('active');
      statusText.textContent = '已连接';
      pageInfo.textContent = '抖音页面';

      const response = await chrome.tabs.sendMessage(tab.id, { action: 'getPageInfo' });
      if (response) {
        pageInfo.textContent = response.isLive ? '📺 直播中' : '📹 视频';
        updateDanmakuCount(response.danmakuCount);
      }
    } else {
      statusDot.classList.remove('active');
      statusText.textContent = '未连接';
      pageInfo.textContent = '请打开抖音页面';
    }
  } catch (error) {
    console.log('检查页面状态失败:', error);
    statusDot.classList.remove('active');
    statusText.textContent = '未连接';
    pageInfo.textContent = '请打开抖音页面';
  }
}

// 设置事件监听
function setupEventListeners() {
  captureBtn.addEventListener('click', toggleCapture);
  clearBtn.addEventListener('click', clearAll);
  aiSendBtn.addEventListener('click', sendToAI);
  aiInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendToAI();
  });

  autoReplyToggle.addEventListener('change', toggleAutoReply);
  testAutoReplyBtn.addEventListener('click', runAutoReplyOnce);

  // 监听来自content script的新弹幕
  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'NEW_DANMAKU') {
      addDanmaku(message.data);
    }
  });
}

// 切换捕获状态
async function toggleCapture() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab || !tab.url.includes('douyin.com')) {
      alert('请先打开抖音页面');
      return;
    }

    if (isCapturing) {
      await chrome.tabs.sendMessage(tab.id, { action: 'stopCapture' });
      captureBtn.textContent = '开始捕获';
      captureBtn.classList.remove('btn-danger');
      captureBtn.classList.add('btn-primary');
      isCapturing = false;
    } else {
      await chrome.tabs.sendMessage(tab.id, { action: 'startCapture' });
      captureBtn.textContent = '停止捕获';
      captureBtn.classList.remove('btn-primary');
      captureBtn.classList.add('btn-danger');
      isCapturing = true;
      await refreshDanmakuList();
    }
  } catch (error) {
    console.error('切换捕获状态失败:', error);
    alert('连接失败，请刷新抖音页面后重试');
  }
}

// 添加弹幕到列表
function addDanmaku(danmaku) {
  if (!danmakuList.some(d => d.id === danmaku.id)) {
    danmakuList.unshift(danmaku);
    if (danmakuList.length > 100) {
      danmakuList = danmakuList.slice(0, 100);
    }
    renderDanmakuList();
    updateDanmakuCount(danmakuList.length);
    saveToStorage();
  }
}

// 刷新弹幕列表
async function refreshDanmakuList() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) {
      const response = await chrome.tabs.sendMessage(tab.id, { action: 'getDanmakuList' });
      if (response && response.danmakuList) {
        danmakuList = response.danmakuList;
        renderDanmakuList();
        updateDanmakuCount(danmakuList.length);
      }
    }
  } catch (error) {
    console.log('刷新弹幕列表失败:', error);
  }
}

// 渲染弹幕列表
function renderDanmakuList() {
  if (danmakuList.length === 0) {
    danmakuListEl.innerHTML = '<div class="empty-state">暂无弹幕</div>';
    return;
  }

  danmakuListEl.innerHTML = danmakuList.map(danmaku => `
    <div class="danmaku-item ${selectedDanmaku?.id === danmaku.id ? 'selected' : ''}"
         data-id="${danmaku.id}">
      <div class="danmaku-meta">
        <span class="danmaku-user">${escapeHtml(danmaku.user)}</span>
        <span>${danmaku.time}</span>
      </div>
      <div class="danmaku-text">${escapeHtml(danmaku.text)}</div>
      <div class="danmaku-actions">
        <button class="danmaku-btn" data-action="ai" data-id="${danmaku.id}">🤖 AI分析</button>
        <button class="danmaku-btn" data-action="reply" data-id="${danmaku.id}">💬 回复</button>
      </div>
    </div>
  `).join('');
}

// 事件委托处理弹幕列表点击
danmakuListEl.addEventListener('click', (e) => {
  const item = e.target.closest('.danmaku-item');
  const btn = e.target.closest('.danmaku-btn');

  if (btn) {
    const id = btn.dataset.id;
    const action = btn.dataset.action;
    if (action === 'ai') {
      sendDanmakuToAI(id);
    } else if (action === 'reply') {
      replyDanmaku(id);
    }
  } else if (item) {
    selectDanmaku(item.dataset.id);
  }
});

// 选择弹幕
window.selectDanmaku = function(id) {
  selectedDanmaku = danmakuList.find(d => d.id === id);
  renderDanmakuList();

  if (selectedDanmaku) {
    addAIMessage('user', `弹幕: ${selectedDanmaku.text}`);
    renderAIMessages();
  }
};

// 发送弹幕到AI
window.sendDanmakuToAI = async function(id) {
  const danmaku = danmakuList.find(d => d.id === id);
  if (!danmaku) return;

  selectDanmaku(id);

  const userMessage = danmaku.text;
  await processWithAI(userMessage);
};

// 回复弹幕
window.replyDanmaku = function(id) {
  const danmaku = danmakuList.find(d => d.id === id);
  if (!danmaku) return;

  selectDanmaku(id);
  aiInput.value = `@${danmaku.user} `;
  aiInput.focus();
};

// 发送消息到AI
async function sendToAI() {
  const message = aiInput.value.trim();
  if (!message) return;

  await processWithAI(message);
  aiInput.value = '';
}

// 使用AI处理消息
async function processWithAI(message) {
  addAIMessage('user', message);
  renderAIMessages();

  aiSendBtn.disabled = true;
  aiSendBtn.textContent = '思考中...';

  try {
    const response = await callAIAPI(message);

    addAIMessage('assistant', response);
    aiProcessedCount++;
    aiProcessedEl.textContent = aiProcessedCount;
    saveToStorage();
  } catch (error) {
    addAIMessage('assistant', '抱歉，AI处理失败了: ' + error.message);
  }

  aiSendBtn.disabled = false;
  aiSendBtn.textContent = '发送';
  renderAIMessages();
}

// 调用AI API
async function callAIAPI(message) {
  const API_URL = await getAPIUrl();
  const API_KEY = await getAPIKey();
  const MODEL_ID = await getModelId();
  const SYSTEM_PROMPT = await getSystemPrompt();

  if (!API_KEY) {
    return '请先在插件设置中配置AI API密钥';
  }

  const response = await fetch(API_URL + (API_URL.endsWith('/chat/completions') ? '' : '/chat/completions'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${API_KEY}`
    },
    body: JSON.stringify({
      model: MODEL_ID,
      messages: [
        {
          role: 'system',
          content: SYSTEM_PROMPT
        },
        {
          role: 'user',
          content: message
        }
      ],
      max_tokens: 500,
      temperature: 0.7
    })
  });

  if (!response.ok) {
    throw new Error(`API请求失败: ${response.status}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

// 添加AI消息
function addAIMessage(role, content) {
  aiMessages.push({ role, content, timestamp: Date.now() });
  if (aiMessages.length > 20) {
    aiMessages = aiMessages.slice(-20);
  }
  renderAIMessages();
  saveToStorage();
}

// 渲染AI消息
function renderAIMessages() {
  if (aiMessages.length === 0) {
    aiMessagesEl.innerHTML = '<div class="empty-state" style="padding: 15px;">选择弹幕后可发送给AI分析</div>';
    return;
  }

  aiMessagesEl.innerHTML = aiMessages.map(msg => `
    <div class="ai-message ${msg.role}">
      <div class="ai-message-label">${msg.role === 'user' ? '👤 你' : '🤖 AI'}</div>
      <div>${escapeHtml(msg.content)}</div>
    </div>
  `).join('');

  aiMessagesEl.scrollTop = aiMessagesEl.scrollHeight;
}

// 清空所有数据
async function clearAll() {
  danmakuList = [];
  aiMessages = [];
  selectedDanmaku = null;
  aiProcessedCount = 0;
  repliedCount = 0;

  renderDanmakuList();
  renderAIMessages();
  updateDanmakuCount(0);
  aiProcessedEl.textContent = '0';
  repliedCountEl.textContent = '0';

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) {
      await chrome.tabs.sendMessage(tab.id, { action: 'clearDanmaku' });
    }
  } catch (e) {}

  saveToStorage();
}

// 更新弹幕数量
function updateDanmakuCount(count) {
  totalDanmakuEl.textContent = count;
}

// 获取API密钥
async function getAPIKey() {
  const result = await chrome.storage.local.get(['apiKey']);
  return result.apiKey || '';
}

// 获取API地址
async function getAPIUrl() {
  const result = await chrome.storage.local.get(['apiUrl']);
  return result.apiUrl || 'https://api.deepseek.com/chat/completions';
}

// 获取模型ID
async function getModelId() {
  const result = await chrome.storage.local.get(['modelId']);
  return result.modelId || 'deepseek-chat';
}

// 获取系统提示词
async function getSystemPrompt() {
  const result = await chrome.storage.local.get(['systemPrompt']);
  return result.systemPrompt || '你是一个抖音弹幕助手，擅长分析弹幕内容并生成有趣的回复建议。你的回复应该简洁、有趣、适合直播互动场景。';
}

// 保存到存储
function saveToStorage() {
  chrome.storage.local.set({
    danmakuList: danmakuList.slice(-50),
    aiMessages: aiMessages.slice(-20),
    aiProcessedCount,
    repliedCount
  });
}

// 从存储加载
async function loadFromStorage() {
  const result = await chrome.storage.local.get([
    'danmakuList',
    'aiMessages',
    'aiProcessedCount',
    'repliedCount'
  ]);

  if (result.danmakuList) {
    danmakuList = result.danmakuList;
    renderDanmakuList();
    updateDanmakuCount(danmakuList.length);
  }

  if (result.aiMessages) {
    aiMessages = result.aiMessages;
    renderAIMessages();
  }

  if (result.aiProcessedCount) {
    aiProcessedCount = result.aiProcessedCount;
    aiProcessedEl.textContent = aiProcessedCount;
  }

  if (result.repliedCount !== undefined) {
    repliedCount = result.repliedCount;
    repliedCountEl.textContent = repliedCount;
  }
}

// 切换自动回复
function toggleAutoReply() {
  autoReplyEnabled = autoReplyToggle.checked;

  if (autoReplyEnabled) {
    const interval = parseInt(autoReplyInterval.value) * 1000 || 10000;
    autoReplyTimer = setInterval(runAutoReplyOnce, interval);
    statusText.textContent = '自动回复已开启';
  } else {
    if (autoReplyTimer) {
      clearInterval(autoReplyTimer);
      autoReplyTimer = null;
    }
    statusText.textContent = '已连接';
  }
}

// 执行一次自动回复
async function runAutoReplyOnce() {
  if (danmakuList.length === 0) {
    console.log('[自动回复] 暂无弹幕');
    return;
  }

  // 随机选择一条弹幕
  const randomIndex = Math.floor(Math.random() * Math.min(danmakuList.length, 10));
  const danmaku = danmakuList[randomIndex];

  console.log('[自动回复] 选中弹幕:', danmaku.user, '->', danmaku.text);

  try {
    // 调用AI生成回复
    console.log('[自动回复] 正在调用AI...');
    const replyText = await generateAutoReply(danmaku);
    console.log('[自动回复] AI返回:', replyText);

    if (replyText) {
      // 注入回复到抖音页面
      console.log('[自动回复] 正在注入回复...');
      await injectReply(danmaku.user, replyText);
      repliedCount++;
      repliedCountEl.textContent = repliedCount;
      saveToStorage();

      addAIMessage('assistant', `[自动回复 @${danmaku.user}]\n${replyText}`);
      renderAIMessages();
    } else {
      console.log('[自动回复] AI返回为空，未发送回复');
    }
  } catch (error) {
    console.error('[自动回复] 失败:', error);
  }
}

// 生成自动回复内容
async function generateAutoReply(danmaku) {
  const API_URL = await getAPIUrl();
  const API_KEY = await getAPIKey();
  const MODEL_ID = await getModelId();
  const SYSTEM_PROMPT = await getSystemPrompt();

  console.log('[AI] 请求信息:', { API_URL, MODEL_ID, SYSTEM_PROMPT: SYSTEM_PROMPT.substring(0, 50) + '...' });

  if (!API_KEY) {
    console.log('[AI] 缺少API密钥');
    return null;
  }

  try {
    const fullUrl = API_URL + (API_URL.endsWith('/chat/completions') ? '' : '/chat/completions');
    console.log('[AI] 发送请求到:', fullUrl);

    const response = await fetch(fullUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`
      },
      body: JSON.stringify({
        model: MODEL_ID,
        messages: [
          {
            role: 'system',
            content: SYSTEM_PROMPT + '\n\n重要：只输出弹幕回复内容，不要输出任何推理过程、解释、思考步骤或其他文字。只输出纯回复内容。'
          },
          {
            role: 'user',
            content: `弹幕：${danmaku.text}（用户：${danmaku.user}）`
          }
        ],
        max_tokens: 10000,
        temperature: 0.8
      })
    });

    console.log('[AI] 响应状态:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.log('[AI] 错误响应:', errorText);
      throw new Error(`API请求失败: ${response.status}`);
    }

    const data = await response.json();
    console.log('[AI] 响应数据:', JSON.stringify(data, null, 2));

    let content = data.choices?.[0]?.message?.content;
    if (!content && data.choices?.[0]?.message?.reasoning) {
      content = data.choices[0].message.reasoning;
    }
    if (content) {
      const skipPatterns = [/^首先/, /^然后/, /^所以/, /^例如[：:]?\s*"?/, /^参考/, /^但/, /^用户/, /^弹幕/, /^回复/, /^检查/, /^规则/, /^核心/, /^可能/, /^当前/, /^已知/, /^根据/];
      const lines = content.split('\n');
      const replyCandidates = [];
      for (const line of lines) {
        const trimmed = line.trim();
        const cleanLine = trimmed.replace(/^[\d\.\、\-\*\>\→\:\：\s]+/, '').replace(/[""]/g, '');
        const shouldSkip = skipPatterns.some(p => p.test(cleanLine));
        if (cleanLine.length > 3 && cleanLine.length <= 45 && !shouldSkip) {
          const isChinese = /[\u4e00-\u9fa5]/.test(cleanLine);
          const hasEmoji = /[🤖📦👍👏🙏💪🌟🎉🎊✅❓❗😀😄😁😂🤣😊😉🙏😎🤔🥰😘🤩👍🙏😎👍]/.test(cleanLine);
          const hasPunctuation = /[。！？、，；：]/.test(cleanLine);
          if ((isChinese && (hasPunctuation || hasEmoji)) || hasEmoji) {
            replyCandidates.push(cleanLine);
          }
        }
      }
      if (replyCandidates.length > 0) {
        content = replyCandidates[replyCandidates.length - 1];
      } else {
        for (const line of lines.reverse()) {
          const trimmed = line.trim();
          const cleanLine = trimmed.replace(/^[\d\.\、\-\*\>\→\:\：\s]+/, '');
          const shouldSkip = skipPatterns.some(p => p.test(cleanLine));
          if (cleanLine.length > 5 && cleanLine.length <= 40 && !shouldSkip) {
            content = cleanLine;
            break;
          }
        }
      }
    }
    return content ? content.trim() : null;
  } catch (error) {
    console.error('[AI回复生成失败]', error);
    return null;
  }
}

// 注入回复到抖音页面
async function injectReply(username, replyText) {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    console.log('[注入] 目标标签页:', tab?.url);
    if (!tab || !tab.url.includes('douyin.com')) {
      console.log('[注入] 不是抖音页面或没有活动标签');
      return false;
    }

    console.log('[注入] 正在发送消息到content script，tabId:', tab.id);
    try {
      const result = await chrome.tabs.sendMessage(tab.id, {
        action: 'injectReply',
        data: { username, replyText }
      });
      console.log('[注入] 收到回复:', result);
      return result?.success || false;
    } catch (msgError) {
      console.error('[注入] 发送消息失败:', msgError);
      if (msgError.message?.includes('Receiving end does not exist')) {
        console.log('[注入] content script 未加载，请刷新抖音页面后重试');
      }
      return false;
    }
  } catch (error) {
    console.error('[注入回复失败]', error);
    return false;
  }
}

// HTML转义
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
