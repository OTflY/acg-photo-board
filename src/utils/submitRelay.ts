/// <reference types="vite/client" />
import type { EvidencePhoto } from '../types';

export interface AnonymousSubmitInput {
  name: string;
  board: 'red' | 'black' | 'both';
  region?: string;
  price?: string;
  xhs?: string;
  dy?: string;
  profileUrls?: string[];
  comment?: string;
  avatar?: string;
  photos?: EvidencePhoto[];
}

export interface AnonymousSubmitResult {
  mode: 'cloud' | 'local_fallback';
  issueUrl?: string;
  issueNumber?: number;
  message: string;
}

const CUSTOM_ENDPOINT = (import.meta.env.VITE_SUBMIT_ENDPOINT as string | undefined)?.trim();

export async function submitAnonymously(
  input: AnonymousSubmitInput
): Promise<AnonymousSubmitResult> {
  const endpoint = CUSTOM_ENDPOINT || './api/submit';
  const images: Array<{ kind: string; dataUrl: string; caption?: string }> = [];

  if (input.avatar?.startsWith('data:image/')) {
    images.push({ kind: 'avatar', dataUrl: input.avatar, caption: `${input.name} 头像` });
  }
  for (const ph of (input.photos || []).slice(0, 5)) {
    if (ph.src.startsWith('data:image/')) {
      images.push({ kind: ph.kind, dataUrl: ph.src, caption: ph.caption });
    }
  }

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: input.name,
        board: input.board,
        region: input.region,
        price: input.price,
        xhs: input.xhs,
        dy: input.dy,
        profileUrls: input.profileUrls,
        comment: input.comment,
        images,
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as {
        ok?: boolean;
        issueUrl?: string;
        issueNumber?: number;
      };
      if (data.ok) {
        return {
          mode: 'cloud',
          issueUrl: data.issueUrl,
          issueNumber: data.issueNumber,
          message: `已免登录提交至云端审核队列（#${data.issueNumber}），审核通过后全网可见！`,
        };
      }
    }
  } catch {
    // Static GitHub Pages without Cloudflare Pages relay falls back cleanly
  }

  return {
    mode: 'local_fallback',
    message: '已保存到本机榜单！若需全网同步，请确保站点托管在 Cloudflare Pages（已内置免登录 /api/submit）或使用下方 GitHub 通道。',
  };
}
