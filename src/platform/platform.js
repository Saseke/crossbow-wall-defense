/**
 * 微信小游戏与浏览器双端适配层
 */

const isWeChat = typeof wx !== 'undefined' && typeof wx.createCanvas === 'function';

let mainCanvas = null;
let openDataCtx = null;

function getViewportSize() {
  if (isWeChat) {
    const info = typeof wx.getWindowInfo === 'function'
      ? wx.getWindowInfo()
      : wx.getSystemInfoSync();
    return {
      width: info.windowWidth,
      height: info.windowHeight,
      dpr: Math.min(info.pixelRatio || 2, 3),
    };
  }
  const canvas = getMainCanvas();
  const rect = canvas.getBoundingClientRect();
  return {
    width: rect.width || 360,
    height: rect.height || 640,
    dpr: Math.min(window.devicePixelRatio || 1, 3),
  };
}

function getMainCanvas() {
  if (mainCanvas) return mainCanvas;
  if (isWeChat) {
    mainCanvas = wx.createCanvas();
  } else {
    mainCanvas = document.getElementById('gameCanvas');
  }
  return mainCanvas;
}

function createImage() {
  if (isWeChat) return wx.createImage();
  return typeof Image === 'undefined' ? null : new Image();
}

function createOffscreenCanvas(width, height) {
  if (isWeChat) {
    const c = wx.createCanvas();
    c.width = width;
    c.height = height;
    return c;
  }
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  return c;
}

function getStorage(key, fallback) {
  try {
    if (isWeChat) {
      const raw = wx.getStorageSync(key);
      if (raw === '' || raw === undefined || raw === null) return fallback;
      return typeof raw === 'string' ? JSON.parse(raw) : raw;
    }
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (err) {
    console.warn('[storage] 读取失败:', err);
    return fallback;
  }
}

function setStorage(key, value) {
  try {
    const serialized = JSON.stringify(value);
    if (isWeChat) {
      wx.setStorageSync(key, serialized);
    } else {
      window.localStorage.setItem(key, serialized);
    }
  } catch (err) {
    console.warn('[storage] 保存失败:', err);
  }
}

function initShare(getSharePayload) {
  if (!isWeChat) return;
  try {
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline'],
    });
    wx.onShareAppMessage(() => getSharePayload());
    if (typeof wx.onShareTimeline === 'function') {
      wx.onShareTimeline(() => {
        const p = getSharePayload();
        return { title: p.title, query: p.query || '' };
      });
    }
  } catch (err) {
    console.warn('[share] 初始化分享菜单失败:', err);
  }
}

function share(title, query = '') {
  if (isWeChat) {
    wx.shareAppMessage({ title, query });
    return true;
  }
  const tg = globalThis.Telegram?.WebApp;
  const url = globalThis.location?.href;
  try {
    if (tg?.openTelegramLink && url) {
      // Telegram launch parameters in the fragment are private to this session.
      const publicUrl = url.split('#')[0];
      tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(publicUrl)}&text=${encodeURIComponent(title)}`);
      return true;
    }
    if (typeof globalThis.navigator?.share === 'function' && url) {
      globalThis.navigator.share({ title, url })?.catch(() => {});
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

function getOpenDataContext() {
  if (!isWeChat || typeof wx.getOpenDataContext !== 'function') return null;
  if (!openDataCtx) {
    try {
      openDataCtx = wx.getOpenDataContext();
    } catch (err) {
      console.warn('[openData] 获取开放数据域失败:', err);
      return null;
    }
  }
  return openDataCtx;
}

function postOpenData(message) {
  const ctx = getOpenDataContext();
  if (!ctx) return false;
  try {
    ctx.postMessage(message);
    return true;
  } catch (err) {
    console.warn('[openData] postMessage 失败:', err);
    return false;
  }
}

/**
 * 统一绑定触摸、鼠标与键盘输入，并将坐标转换为屏幕 CSS 像素坐标
 * @param {{
 *   onPointerDown: (x:number, y:number, id:number) => void,
 *   onPointerMove: (x:number, y:number, id:number) => void,
 *   onPointerUp: (x:number, y:number, id:number) => void,
 *   onKeyDown?: (code:string) => void,
 *   onKeyUp?: (code:string) => void,
 *   onResize?: () => void,
 * }} handlers
 */
function bindInput(handlers) {
  if (isWeChat) {
    wx.onTouchStart((e) => {
      for (const t of e.changedTouches || []) {
        handlers.onPointerDown(t.clientX, t.clientY, t.identifier || 0);
      }
    });
    wx.onTouchMove((e) => {
      for (const t of e.changedTouches || []) {
        handlers.onPointerMove(t.clientX, t.clientY, t.identifier || 0);
      }
    });
    const handleTouchEnd = (e) => {
      for (const t of e.changedTouches || []) {
        handlers.onPointerUp(t.clientX, t.clientY, t.identifier || 0);
      }
    };
    wx.onTouchEnd(handleTouchEnd);
    wx.onTouchCancel(handleTouchEnd);
    if (typeof wx.onWindowResize === 'function' && handlers.onResize) {
      wx.onWindowResize(() => handlers.onResize());
    }
    return;
  }

  const canvas = getMainCanvas();
  const toLocal = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  let mouseDown = false;
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    mouseDown = true;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (_err) {
      // ignore if capture unsupported
    }
    const p = toLocal(e.clientX, e.clientY);
    handlers.onPointerDown(p.x, p.y, e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' && !mouseDown) return;
    const p = toLocal(e.clientX, e.clientY);
    handlers.onPointerMove(p.x, p.y, e.pointerId);
  });

  const handleUp = (e) => {
    if (!mouseDown && e.pointerType === 'mouse') return;
    mouseDown = false;
    const p = toLocal(e.clientX, e.clientY);
    handlers.onPointerUp(p.x, p.y, e.pointerId);
  };
  canvas.addEventListener('pointerup', handleUp);
  canvas.addEventListener('pointercancel', handleUp);

  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat && handlers.onKeyDown) handlers.onKeyDown(e.code);
  });
  window.addEventListener('keyup', (e) => {
    if (handlers.onKeyUp) handlers.onKeyUp(e.code);
  });
  window.addEventListener('resize', () => {
    if (handlers.onResize) handlers.onResize();
  });
}

export const platform = {
  isWeChat,
  getMainCanvas,
  createImage,
  createOffscreenCanvas,
  getViewportSize,
  getStorage,
  setStorage,
  initShare,
  share,
  getOpenDataContext,
  postOpenData,
  bindInput,
};
