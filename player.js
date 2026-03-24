const params = new URLSearchParams(location.search);
const platform = params.get('platform');
const roomId = params.get('room');
const videoEl = document.getElementById('video');

const APIS = {
  bilibili: {
    async getStreamUrl(roomId) {
      const api = `https://api.live.bilibili.com/room/v1/Room/playUrl?cid=${roomId}&quality=4&platform=web`;
      const res = await fetch(api, {
        headers: {
          'Referer': 'https://live.bilibili.com/',
          'Origin': 'https://live.bilibili.com'
        }
      });
      const json = await res.json();
      if (json.code !== 0 || !json.data?.durl?.length) {
        throw new Error(json.message || '获取直播流失败，房间可能未开播');
      }
      return {
        url: json.data.durl[0].url,
        type: 'flv'
      };
    }
  }
};

function showError(msg) {
  document.body.innerHTML = `<div class="error">${msg}</div>`;
}

async function startPlay() {
  if (!platform || !roomId) {
    showError('缺少参数: platform / room');
    return;
  }

  const handler = APIS[platform];
  if (!handler) {
    showError(`暂不支持平台: ${platform}`);
    return;
  }

  try {
    const stream = await handler.getStreamUrl(roomId);

    if (stream.type === 'flv') {
      playFlv(stream.url);
    } else {
      showError('不支持的流格式');
    }
  } catch (err) {
    showError(`获取直播流失败: ${err.message}`);
  }
}

function playFlv(url) {
  if (!mpegts.isSupported()) {
    showError('当前浏览器不支持 FLV 播放');
    return;
  }

  const player = mpegts.createPlayer({
    type: 'flv',
    isLive: true,
    url: url,
    hasAudio: true,
    hasVideo: true
  }, {
    enableWorker: true,
    enableStashBuffer: false,
    stashInitialSize: 128,
    liveBufferLatencyChasing: true,
    liveBufferLatencyMaxLatency: 1.5,
    liveBufferLatencyMinRemain: 0.3,
    headers: {
      'Referer': 'https://live.bilibili.com/',
      'Origin': 'https://live.bilibili.com'
    }
  });

  player.attachMediaElement(videoEl);
  player.load();

  videoEl.addEventListener('canplay', () => {
    videoEl.play().catch(() => {});
  }, { once: true });

  player.on(mpegts.Events.ERROR, (type, detail) => {
    console.error('[Stream Fish] 播放错误:', type, detail);
    if (type === mpegts.ErrorTypes.NETWORK_ERROR) {
      setTimeout(() => {
        player.unload();
        player.load();
      }, 3000);
    }
  });
}

videoEl.addEventListener('click', () => {
  videoEl.muted = !videoEl.muted;
});

startPlay();
