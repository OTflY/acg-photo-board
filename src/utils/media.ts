import type { PhotographerMedia, ProfileLinkPlatform } from '../types';

const DB_NAME = 'acg_photo_board_media_v1';
const STORE_NAME = 'photographer_media';

function openMediaDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadAllMedia(): Promise<Record<string, PhotographerMedia>> {
  try {
    const db = await openMediaDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const out: Record<string, PhotographerMedia> = {};
      const cursorReq = store.openCursor();
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (cursor) {
          out[String(cursor.key)] = cursor.value as PhotographerMedia;
          cursor.continue();
        } else {
          resolve(out);
        }
      };
      cursorReq.onerror = () => reject(cursorReq.error);
    });
  } catch {
    return {};
  }
}

export async function savePhotographerMedia(
  photographerId: string,
  media: PhotographerMedia
): Promise<void> {
  try {
    const db = await openMediaDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(media, photographerId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore storage errors on restricted private browsing
  }
}

export async function clearAllMedia(): Promise<void> {
  try {
    const db = await openMediaDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

/**
 * Compress uploaded image files via offscreen canvas to lightweight WebP/JPEG
 * so avatars (~15KB) & evidence screenshots (~90KB) load smoothly on mobile.
 */
export function compressImageFile(
  file: File,
  options: { maxDim: number; quality: number }
): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      const scale = Math.min(1, options.maxDim / Math.max(width, height));
      width = Math.max(1, Math.round(width * scale));
      height = Math.max(1, Math.round(height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);

      // Prefer WebP where supported, fallback to JPEG
      let dataUrl = canvas.toDataURL('image/webp', options.quality);
      if (!dataUrl.startsWith('data:image/webp')) {
        dataUrl = canvas.toDataURL('image/jpeg', options.quality);
      }
      resolve(dataUrl);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('无法读取所选图片文件'));
    };
    img.src = url;
  });
}

export function detectProfilePlatform(url: string): ProfileLinkPlatform {
  const lower = url.toLowerCase();
  if (lower.includes('xiaohongshu.com') || lower.includes('xhslink.cn')) return 'xhs';
  if (lower.includes('douyin.com') || lower.includes('iesdouyin.com')) return 'dy';
  if (lower.includes('weibo.com') || lower.includes('weibo.cn')) return 'weibo';
  if (lower.includes('bilibili.com') || lower.includes('b23.tv')) return 'bilibili';
  if (lower.includes('lofter.com')) return 'lofter';
  if (lower.includes('mihuashi.com')) return 'mihuashi';
  return 'other';
}

export const PROFILE_PLATFORM_LABELS: Record<ProfileLinkPlatform, string> = {
  xhs: '小红书主页',
  dy: '抖音主页',
  weibo: '微博主页',
  bilibili: 'B站主页',
  lofter: 'LOFTER 主页',
  mihuashi: '米画师主页',
  other: '主页链接',
};
