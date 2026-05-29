document.addEventListener('DOMContentLoaded', loadSettings);

document.getElementById('saveBtn').addEventListener('click', saveSettings);

async function loadSettings() {
  const result = await chrome.storage.local.get(['apiKey', 'apiUrl', 'modelId', 'systemPrompt']);
  if (result.apiKey) {
    document.getElementById('apiKey').value = result.apiKey;
  }
  if (result.apiUrl) {
    document.getElementById('apiUrl').value = result.apiUrl;
  }
  if (result.modelId) {
    document.getElementById('modelId').value = result.modelId;
  }
  if (result.systemPrompt) {
    document.getElementById('systemPrompt').value = result.systemPrompt;
  }
}

async function saveSettings() {
  const apiKey = document.getElementById('apiKey').value.trim();
  const apiUrl = document.getElementById('apiUrl').value.trim() || 'https://api.deepseek.com/chat/completions';
  const modelId = document.getElementById('modelId').value.trim() || 'deepseek-chat';
  const systemPrompt = document.getElementById('systemPrompt').value.trim() || '你是一个抖音弹幕助手，擅长分析弹幕内容并生成有趣的回复建议。你的回复应该简洁、有趣、适合直播互动场景。';

  if (!apiKey) {
    showAlert('请输入API密钥', 'error');
    return;
  }

  await chrome.storage.local.set({
    apiKey,
    apiUrl,
    modelId,
    systemPrompt
  });

  showAlert('设置已保存！', 'success');
}

function showAlert(message, type) {
  const alertBox = document.getElementById('alertBox');
  alertBox.className = `alert alert-${type}`;
  alertBox.textContent = message;
  alertBox.style.display = 'block';

  setTimeout(() => {
    alertBox.style.display = 'none';
  }, 3000);
}
