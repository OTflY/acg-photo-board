/**
 * Cloudflare Pages Function: POST /api/submit
 * 允许无 GitHub 账号的普通用户直接匿名投稿（文字 + 头像 + 主页截图 + 翻车图）
 *
 * 部署到 Cloudflare Pages 后，只需在 Settings -> Environment Variables 添加：
 *   GITHUB_TOKEN = 仅授予 OTflY/acg-photo-board 仓库 Contents(Read/Write) + Issues(Read/Write) 的 Fine-Grained Token
 * 可选：
 *   GITHUB_REPO = OTflY/acg-photo-board (默认)
 */

interface SubmitImage {
  kind: 'avatar' | 'profile' | 'fail' | 'showcase' | 'chat';
  dataUrl: string;
  caption?: string;
}

interface SubmitBody {
  name: string;
  board: 'red' | 'black' | 'both';
  region?: string;
  price?: string;
  xhs?: string;
  dy?: string;
  profileUrls?: string[];
  comment?: string;
  images?: SubmitImage[];
}

interface Env {
  GITHUB_TOKEN?: string;
  GITHUB_REPO?: string;
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function jsonRes(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS_HEADERS },
  });
}

async function uploadImageToRepo(
  repo: string,
  token: string,
  img: SubmitImage,
  idx: number
): Promise<string | null> {
  const m = img.dataUrl.match(/^data:image\/(webp|jpeg|jpg|png);base64,(.+)$/i);
  if (!m) return null;
  const ext = m[1].toLowerCase() === 'jpeg' ? 'jpg' : m[1].toLowerCase();
  const base64Content = m[2];
  // Guard individual image size (~400KB base64 max)
  if (base64Content.length > 600_000) return null;

  const fileName = `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
  const repoPath = `public/uploads/${fileName}`;

  const res = await fetch(
    `https://api.github.com/repos/${repo}/contents/${repoPath}`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'acg-photo-board-relay',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: `upload: community submission image ${fileName}`,
        content: base64Content,
      }),
    }
  );

  if (!res.ok) return null;
  return `https://raw.githubusercontent.com/${repo}/main/${repoPath}`;
}

export const onRequestOptions = async () =>
  new Response(null, { status: 204, headers: CORS_HEADERS });

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const token = context.env.GITHUB_TOKEN;
  const repo = context.env.GITHUB_REPO || 'OTflY/acg-photo-board';

  if (!token) {
    return jsonRes(
      { ok: false, error: '云端匿名投稿中转尚未配置 GITHUB_TOKEN 环境变量' },
      503
    );
  }

  let body: SubmitBody;
  try {
    body = (await context.request.json()) as SubmitBody;
  } catch {
    return jsonRes({ ok: false, error: '请求体 JSON 格式错误' }, 400);
  }

  const name = (body.name || '').trim();
  if (!name || name.length > 60) {
    return jsonRes({ ok: false, error: '请填写有效的摄影师名字' }, 400);
  }

  const images = Array.isArray(body.images) ? body.images.slice(0, 6) : [];
  const uploaded: Record<SubmitImage['kind'], Array<{ url: string; caption?: string }>> = {
    avatar: [],
    profile: [],
    fail: [],
    showcase: [],
    chat: [],
  };

  for (let i = 0; i < images.length; i++) {
    const url = await uploadImageToRepo(repo, token, images[i], i);
    if (url) {
      uploaded[images[i].kind]?.push({ url, caption: images[i].caption });
    }
  }

  const boardLabel =
    body.board === 'red'
      ? '红榜种草'
      : body.board === 'black'
        ? '黑榜避雷'
        : '补充资料';

  const renderImgs = (arr: Array<{ url: string; caption?: string }>) =>
    arr.length > 0
      ? arr.map((x) => `![${x.caption || 'image'}](${x.url})`).join('\n')
      : '_无_';

  const socialLines = [
    body.xhs ? `- 小红书号：${body.xhs}` : '',
    body.dy ? `- 抖音/微信/QQ：${body.dy}` : '',
    ...(body.profileUrls || []).map((u) => `- ${u}`),
  ].filter(Boolean);

  const issueBody = [
    `### 榜单归属`,
    boardLabel,
    ``,
    `### 摄影师名字 / CN`,
    name,
    ``,
    `### 常驻地区 / IP`,
    body.region || '待补充',
    ``,
    `### 参考价格`,
    body.price || '待补充',
    ``,
    `### 各平台主页链接`,
    socialLines.length > 0 ? socialLines.join('\n') : '_无_',
    ``,
    `### 约拍体验 / 避雷详情`,
    body.comment || '（补充图文资料）',
    ``,
    `### 摄影师头像`,
    renderImgs(uploaded.avatar),
    ``,
    `### 各平台主页截图`,
    renderImgs(uploaded.profile),
    ``,
    `### 翻车作品图 / 避雷证据图`,
    renderImgs(uploaded.fail),
    ``,
    `### 红榜实拍例图 / 聊天记录截图`,
    renderImgs([...uploaded.showcase, ...uploaded.chat]),
    ``,
    `---`,
    `_来源：网页端免登录匿名投稿（管理员打上 \`approved\` 标签即可自动全网同步）_`,
  ].join('\n');

  const issueRes = await fetch(`https://api.github.com/repos/${repo}/issues`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'acg-photo-board-relay',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      title: `[匿名投稿·${boardLabel}] ${name}`,
      body: issueBody,
      labels: ['社区投稿', body.board === 'black' ? '避雷投稿' : '红榜投稿'],
    }),
  });

  if (!issueRes.ok) {
    const errText = await issueRes.text();
    return jsonRes(
      { ok: false, error: `提交至云端审核队列失败 (${issueRes.status})`, detail: errText.slice(0, 200) },
      502
    );
  }

  const issueJson = (await issueRes.json()) as { html_url: string; number: number };
  return jsonRes({
    ok: true,
    issueNumber: issueJson.number,
    issueUrl: issueJson.html_url,
  });
};
