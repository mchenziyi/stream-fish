const platformEl = document.getElementById('platform');
const roomIdEl = document.getElementById('roomId');
const customUrlGroup = document.getElementById('customUrlGroup');
const customUrlEl = document.getElementById('customUrl');
const btnStart = document.getElementById('btnStart');
const btnStop = document.getElementById('btnStop');

chrome.storage.local.get(['lastPlatform', 'lastRoomId'], (data) => {
  if (data.lastPlatform) platformEl.value = data.lastPlatform;
  if (data.lastRoomId) roomIdEl.value = data.lastRoomId;
  toggleCustomUrl();
});

platformEl.addEventListener('change', toggleCustomUrl);

function toggleCustomUrl() {
  const isCustom = platformEl.value === 'custom';
  customUrlGroup.classList.toggle('hidden', !isCustom);
  roomIdEl.parentElement.classList.toggle('hidden', isCustom);
}

function getStreamInfo() {
  const platform = platformEl.value;
  if (platform === 'custom') {
    const url = customUrlEl.value.trim();
    return url ? { platform: 'custom', customUrl: url } : null;
  }
  const room = roomIdEl.value.trim();
  if (!room) return null;
  return { platform, room };
}

async function ensureContentScript(tabId) {
  try {
    await chrome.tabs.sendMessage(tabId, { action: 'ping' });
  } catch {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content.js']
    });
    await chrome.scripting.insertCSS({
      target: { tabId },
      files: ['content.css']
    });
  }
}

btnStart.addEventListener('click', async () => {
  const streamInfo = getStreamInfo();
  if (!streamInfo) {
    roomIdEl.style.borderColor = '#e94560';
    roomIdEl.focus();
    return;
  }

  chrome.storage.local.set({
    lastPlatform: platformEl.value,
    lastRoomId: roomIdEl.value.trim()
  });

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) return;

    await ensureContentScript(tab.id);
    await chrome.tabs.sendMessage(tab.id, {
      action: 'startPick',
      streamInfo
    });
    window.close();
  } catch (err) {
    console.error('注入失败:', err);
  }
});

btnStop.addEventListener('click', async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) {
      await chrome.tabs.sendMessage(tab.id, { action: 'stopStream' });
    }
    window.close();
  } catch (err) {
    console.error('移除失败:', err);
  }
});
