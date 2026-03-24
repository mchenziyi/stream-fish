(() => {
  if (window.__streamFishLoaded) return;
  window.__streamFishLoaded = true;

  let picking = false;
  let hoveredEl = null;
  let injectedEl = null;
  let originalContent = '';
  let originalStyle = '';
  let visible = true;
  let streamInfo = null;

  // ========== 元素选择模式 ==========

  function onMouseOver(e) {
    e.stopPropagation();
    if (hoveredEl) hoveredEl.classList.remove('sf-highlight');
    hoveredEl = e.target;
    hoveredEl.classList.add('sf-highlight');
  }

  function onMouseOut(e) {
    e.stopPropagation();
    if (hoveredEl) hoveredEl.classList.remove('sf-highlight');
  }

  function onClick(e) {
    e.preventDefault();
    e.stopPropagation();
    if (hoveredEl) hoveredEl.classList.remove('sf-highlight');
    stopPicking();
    injectStream(e.target);
  }

  function startPicking(info) {
    stopPicking();
    streamInfo = info;
    picking = true;
    document.body.classList.add('sf-picking');
    document.addEventListener('mouseover', onMouseOver, true);
    document.addEventListener('mouseout', onMouseOut, true);
    document.addEventListener('click', onClick, { capture: true, once: true });
  }

  function stopPicking() {
    if (!picking) return;
    picking = false;
    if (hoveredEl) {
      hoveredEl.classList.remove('sf-highlight');
      hoveredEl = null;
    }
    document.body.classList.remove('sf-picking');
    document.removeEventListener('mouseover', onMouseOver, true);
    document.removeEventListener('mouseout', onMouseOut, true);
    document.removeEventListener('click', onClick, true);
  }

  // ========== 直播注入 ==========

  function injectStream(el) {
    removeStream();

    injectedEl = el;
    originalContent = el.innerHTML;
    originalStyle = el.getAttribute('style') || '';
    el.classList.add('sf-stream-container');
    el.style.backgroundImage = 'none';
    el.style.background = '#000';

    const { platform, room, customUrl } = streamInfo;

    let iframeSrc;
    if (customUrl) {
      iframeSrc = customUrl;
    } else {
      const playerUrl = chrome.runtime.getURL('player.html');
      iframeSrc = `${playerUrl}?platform=${platform}&room=${room}`;
    }

    const iframe = document.createElement('iframe');
    iframe.src = iframeSrc;
    iframe.className = 'sf-stream-iframe';
    iframe.setAttribute('allowfullscreen', 'true');
    iframe.setAttribute('allow', 'autoplay; encrypted-media');

    el.innerHTML = '';
    el.appendChild(iframe);

    chrome.storage.local.set({ activeStream: streamInfo });
  }

  function removeStream() {
    if (injectedEl) {
      injectedEl.classList.remove('sf-stream-container', 'sf-hidden');
      injectedEl.innerHTML = originalContent;
      if (originalStyle) {
        injectedEl.setAttribute('style', originalStyle);
      } else {
        injectedEl.removeAttribute('style');
      }
      injectedEl = null;
      originalContent = '';
      originalStyle = '';
      visible = true;
      chrome.storage.local.remove('activeStream');
    }
  }

  function toggleStream() {
    if (!injectedEl) return;
    visible = !visible;
    injectedEl.classList.toggle('sf-hidden', !visible);
  }

  // ========== 老板键: Ctrl + ` ==========

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key === '`') {
      e.preventDefault();
      toggleStream();
    }
    if (e.key === 'Escape' && picking) {
      stopPicking();
    }
  });

  // ========== 消息监听 ==========

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'ping') {
      sendResponse({ ok: true });
      return;
    }
    if (message.action === 'startPick') {
      startPicking(message.streamInfo);
      sendResponse({ ok: true });
      return;
    }
    if (message.action === 'stopStream') {
      removeStream();
      sendResponse({ ok: true });
      return;
    }
  });
})();
