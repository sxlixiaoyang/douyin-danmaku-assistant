// 抖音弹幕捕获脚本 - 优化版 v7 (修复系统消息过滤)
(function() {
  console.log('[抖音弹幕助手] 内容脚本开始运行 v7');

  let danmakuList = [];
  let isCapturing = false;
  let seenDanmakuTexts = new Set();
  let observer = null;
  let containerFound = false;

  // 初始化
  function init() {
    console.log('[抖音弹幕助手] 初始化中...');
    findAndObserveContainer();
  }

  // 查找并观察弹幕容器
  function findAndObserveContainer() {
    const container = document.querySelector('[class*="webcast-chatroom___list"]');

    if (container) {
      console.log('[抖音弹幕助手] 找到弹幕容器:', container.className);
      startObserving(container);
      return;
    }

    console.log('[抖音弹幕助手] 未找到弹幕容器，2秒后重试...');
    setTimeout(findAndObserveContainer, 2000);
  }

  // 开始观察容器
  function startObserving(container) {
    if (containerFound) return;
    containerFound = true;
    isCapturing = true;

    console.log('[抖音弹幕助手] 开始监听弹幕容器');

    scanExistingDanmaku(container);

    observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (node.nodeType !== Node.ELEMENT_NODE) continue;

          const nodeClass = node.className || '';
          if (!nodeClass.includes('webcast')) continue;

          if (nodeClass.includes('webcast-chatroom___item')) {
            processDanmakuItem(node);
          }

          const children = node.querySelectorAll('*');
          children.forEach(child => {
            const childClass = child.className || '';
            if (childClass.includes('webcast-chatroom___item')) {
              processDanmakuItem(child);
            }
          });
        }
      }
    });

    observer.observe(container, {
      childList: true,
      subtree: true
    });

    setInterval(() => {
      if (!containerFound) return;
      scanExistingDanmaku(container);
    }, 3000);
  }

  // 扫描现有的弹幕
  function scanExistingDanmaku(container) {
    const items = container.querySelectorAll('[class*="webcast-chatroom___item"]');
    console.log('[抖音弹幕助手] 扫描到', items.length, '个弹幕');

    items.forEach(item => {
      processDanmakuItem(item);
    });
  }

  // 处理弹幕项
  function processDanmakuItem(item) {
    if (!item || !item.textContent) return;

    const text = item.textContent.trim();
    if (!text || text.length < 3) return;

    if (seenDanmakuTexts.has(text)) return;

    // 跳过系统消息和页面UI - 精确匹配
    const skipPrefixes = [
      '2026', '版权', '京ICP备', '京公网安备', '广播电视节目',
      '增值电信业务', '网络文化经营许可证', '互联网宗教',
      '药品医疗器械', '互联网新闻信息服务', '网络谣言',
      '违法和不良信息举报', 'douyin', '抖音',
      '暂无', '在线观众', '高等级用户', '贡献用户',
      '小时榜', '人气榜', '欢迎来到直播间', '严禁',
      '理性消费', '聊天功能不可用', '直播加载中',
      '开启', '关闭', '精选', '搜索', '关注', '朋友', '我的',
      '原画', '画质', '立即登录', '可试看', '标清', '高清',
      '进入全屏', '退出网页全屏', '开启小窗模式', '屏幕旋转',
      '充值', '游戏', '发布视频', '开直播', '直播数据',
      '创作者学习中心', '创作者中心', '剪映专业版',
      '下载抖音精选', '人连线', '可连线', '暂无在线观众',
      '全部1000', '广告', '进入直播间', '直播间',
      '为主播点赞', '点赞了', '来了'
    ];

    for (const prefix of skipPrefixes) {
      if (text.startsWith(prefix) || (text.includes(prefix) && text.length < 50)) {
        console.log('[抖音弹幕助手] 前缀过滤:', prefix, '文本:', text);
        return;
      }
    }

    // 跳过包含这些关键词的系统消息
    if (text.includes('欢迎来到直播间！') ||
        text.includes('抖音严禁未成年人') ||
        text.includes('理性消费，如主播') ||
        text.includes('谨防网络诈骗')) {
      return;
    }

    // 过滤包含 "来了" 的系统消息（但排除正常弹幕如 "你来了吗？"）
    if (text.includes('来了') && text.length < 20) {
      console.log('[抖音弹幕助手] 来了检查:', text, '长度:', text.length);
      // 如果包含疑问词或问句，则不过滤（正常弹幕）
      if (text.includes('吗') || text.includes('?') || text.includes('？') || text.includes('怎么')) {
        console.log('[抖音弹幕助手] 来了-含疑问词，不过滤');
        // 正常弹幕，不过滤
      } else {
        console.log('[抖音弹幕助手] 来了-过滤');
        // 可能是系统消息，过滤
        return;
      }
    }

    // 排除纯emoji或纯符号
    const cleanText = text.replace(/[\u{1F300}-\u{1F9FF}]/gu, '');
    if (cleanText.trim().length < 2) return;

    // 排除包含www或http的链接
    if (text.includes('http') || text.includes('www.') || text.includes('.com')) {
      return;
    }

    // 解析用户名和内容（格式：用户名：内容）
    let user = '观众';
    let content = text;

    // 找冒号分隔符
    const idx1 = text.indexOf('：');
    const idx2 = text.indexOf(':');

    let colonIndex = -1;
    if (idx1 !== -1 && idx2 !== -1) {
      colonIndex = Math.min(idx1, idx2);
    } else if (idx1 !== -1) {
      colonIndex = idx1;
    } else if (idx2 !== -1) {
      colonIndex = idx2;
    }

    if (colonIndex > 0 && colonIndex < 20) { // 用户名不超过20字符
      const potentialUser = text.substring(0, colonIndex);
      const potentialContent = text.substring(colonIndex + 1);

      // 用户名验证
      const userValid = potentialUser.length >= 1 && potentialUser.length <= 20 &&
          !potentialUser.includes('http') && !potentialUser.includes('www') &&
          !potentialUser.includes('.com') && !potentialUser.includes('。') &&
          !potentialUser.includes(' ') && !potentialUser.includes('╲');

      // 内容验证：2-200字符
      const contentValid = potentialContent.length >= 2 && potentialContent.length <= 200;

      if (userValid && contentValid) {
        user = potentialUser;
        content = potentialContent;
      }
    }

    // 最终验证：内容长度2-200
    if (content.length < 2 || content.length > 200) return;

    seenDanmakuTexts.add(text);

    const danmaku = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      text: content,
      user: user,
      time: new Date().toLocaleTimeString(),
      timestamp: Date.now()
    };

    danmakuList.unshift(danmaku);
    if (danmakuList.length > 200) {
      danmakuList = danmakuList.slice(0, 200);
    }

    chrome.runtime.sendMessage({
      type: 'NEW_DANMAKU',
      data: danmaku
    });

    console.log('[抖音弹幕助手] 新弹幕:', user, '->', content);
  }

  // 注入回复到抖音输入框
  async function injectReplyToDouyin(username, replyText) {
    try {
      console.log('[抖音弹幕助手] 开始注入回复:', username, replyText);
      // 查找抖音的输入框
      const inputSelectors = [
        'div.zone-container.editor-kit-container',
        '[class*="zone-container"][class*="editor-kit-container"]',
        '[class*="editor-kit-container"]'
      ];

      let inputEl = null;
      for (const selector of inputSelectors) {
        const inputs = document.querySelectorAll(selector);
        for (const input of inputs) {
          if (input.offsetParent !== null && input.clientHeight > 20) {
            inputEl = input;
            break;
          }
        }
        if (inputEl) break;
      }

      if (!inputEl) {
        console.log('[抖音弹幕助手] 未找到输入框');
        return false;
      }

      console.log('[抖音弹幕助手] 找到输入框:', inputEl);

      // 清空并输入内容
      inputEl.focus();

      // 使用execCommand插入文本（更真实地模拟用户输入）
      document.execCommand('selectAll', false, null);
      document.execCommand('delete', false, null);

      // 输入 @用户名
      const atText = `@${username} `;
      document.execCommand('insertText', false, atText);

      // 触发input事件
      inputEl.dispatchEvent(new Event('input', { bubbles: true }));

      // 等待一下确保输入完成
      await new Promise(resolve => setTimeout(resolve, 50));

      // 输入回复内容
      document.execCommand('insertText', false, replyText);
      inputEl.dispatchEvent(new Event('input', { bubbles: true }));

      console.log('[抖音弹幕助手] 已输入:', atText + replyText);

      // 等待发送按钮可用
      console.log('[抖音弹幕助手] 等待发送按钮可用...');
      await new Promise(resolve => setTimeout(resolve, 300));

      // 检查按钮状态
      const sendBtn = document.querySelector('.webcast-chatroom___send-btn');
      console.log('[抖音弹幕助手] 发送按钮状态:', {
        found: !!sendBtn,
        disabled: sendBtn?.disabled,
        className: sendBtn?.className,
        style: sendBtn?.getAttribute('style')
      });

      // 模拟按下回车发送
      console.log('[抖音弹幕助手] 正在发送...');

      // 方法1: 尝试点击发送按钮
      if (sendBtn && !sendBtn.disabled) {
        console.log('[抖音弹幕助手] 点击发送按钮');
        const clickEvent = new MouseEvent('click', {
          bubbles: true,
          cancelable: true,
          view: window
        });
        sendBtn.dispatchEvent(clickEvent);
        console.log('[抖音弹幕助手] 点击完成');
      } else {
        console.log('[抖音弹幕助手] 未找到发送按钮，尝试键盘事件');
        // 方法2: 模拟键盘事件
        inputEl.dispatchEvent(new KeyboardEvent('keydown', {
          key: 'Enter',
          code: 'Enter',
          keyCode: 13,
          which: 13,
          bubbles: true,
          cancelable: true
        }));
        
        await new Promise(resolve => setTimeout(resolve, 50));
        
        inputEl.dispatchEvent(new KeyboardEvent('keyup', {
          key: 'Enter',
          code: 'Enter',
          keyCode: 13,
          which: 13,
          bubbles: true
        }));
      }
      
      console.log('[抖音弹幕助手] 回复注入完成，返回true');
      return true;
    } catch (error) {
      console.error('[抖音弹幕助手] 注入失败:', error);
      return false;
    }
  }

  // 监听来自popup的消息
  chrome.runtime.onMessage.addListener(async (message, sender, sendResponse) => {
    switch (message.action) {
      case 'startCapture':
        isCapturing = true;
        sendResponse({ success: true, count: danmakuList.length });
        break;

      case 'stopCapture':
        isCapturing = false;
        sendResponse({ success: true, count: danmakuList.length });
        break;

      case 'getDanmakuList':
        sendResponse({ danmakuList: danmakuList.slice(0, 100) });
        break;

      case 'clearDanmaku':
        danmakuList = [];
        seenDanmakuTexts.clear();
        sendResponse({ success: true });
        break;

      case 'getPageInfo':
        sendResponse({
          url: window.location.href,
          title: document.title,
          isLive: window.location.href.includes('live.douyin.com'),
          danmakuCount: danmakuList.length,
          containerFound: containerFound
        });
        break;

      case 'getDebugInfo':
        const container = document.querySelector('[class*="webcast-chatroom___list"]');
        sendResponse({
          danmakuList: danmakuList.slice(0, 10),
          total: danmakuList.length,
          isCapturing: isCapturing,
          containerFound: containerFound,
          containerExists: !!container,
          itemCountInContainer: container ? container.querySelectorAll('[class*="webcast-chatroom___item"]').length : 0
        });
        break;

      case 'injectReply':
        console.log('[ContentScript] 收到injectReply消息:', message.data);
        try {
          const result = await injectReplyToDouyin(message.data.username, message.data.replyText);
          console.log('[ContentScript] injectReply完成，结果:', result);
          sendResponse({ success: result });
        } catch (err) {
          console.error('[ContentScript] injectReply失败:', err);
          sendResponse({ success: false, error: err.message });
        }
        return;
    }
    return true;
  });

  if (document.readyState === 'complete') {
    setTimeout(init, 2000);
  } else {
    window.addEventListener('load', () => setTimeout(init, 2000));
  }

})();
