// 抖音弹幕助手 - 后台服务脚本

// 监听安装事件
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('[抖音弹幕助手] 插件已安装');
    chrome.storage.local.set({
      apiKey: '',
      settings: {
        autoCapture: true,
        maxDanmaku: 100,
        theme: 'dark'
      }
    });
  }
});

// 监听来自content script的消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'NEW_DANMAKU') {
    console.log('[后台] 收到新弹幕:', message.data.text);
  }
  return true;
});

// 监听键盘快捷键
chrome.commands.onCommand.addListener((command) => {
  if (command === 'toggle-capture') {
    toggleCaptureOnActiveTab();
  }
});

// 切换当前标签页的捕获状态
async function toggleCaptureOnActiveTab() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.url.includes('douyin.com')) {
      chrome.tabs.sendMessage(tab.id, { action: 'toggleCapture' });
    }
  } catch (error) {
    console.log('切换捕获失败:', error);
  }
}
