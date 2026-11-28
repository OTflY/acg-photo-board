import fs from 'node:fs';
import path from 'node:path';

const ISSUE_TITLE = process.env.ISSUE_TITLE || '';
const ISSUE_BODY = process.env.ISSUE_BODY || '';
const ISSUE_NUMBER = process.env.ISSUE_NUMBER || '0';

const RAW_DATA_PATH = path.resolve('src/data/rawBoardData.json');
const MEDIA_DATA_PATH = path.resolve('src/data/communityMedia.json');

function normalizeKey(rawName) {
  const trimmed = String(rawName || '').trim().replace(/\s+/g, ' ');
  const cleaned = trimmed
    .replace(
      /[（(][^）)]*(?:ip|上海|武汉|杭州|广州|深圳|北京|成都|重庆|厦门|温州|台州|江苏|浙江|南京|苏州|魔都|江浙沪)[^）)]*[）)]?/gi,
      ''
    )
    .trim();
  const key = (cleaned || trimmed)
    .toLowerCase()
    .replace(/[\s·•\-_📷✨（）()【】\[\]]+/g, '');
  return {
    id: `pg-${encodeURIComponent(key || trimmed.toLowerCase())}`,
    cleanName: cleaned || trimmed,
  };
}

function parseSections(body) {
  const sections = {};
  const lines = body.replace(/\r\n/g, '\n').split('\n');
  let current = '_root';
  sections[current] = [];
  for (const line of lines) {
    const m = line.match(/^#{2,4}\s+(.+?)\s*$/);
    if (m) {
      current = m[1].trim();
      if (!sections[current]) sections[current] = [];
    } else {
      sections[current].push(line);
    }
  }
  const out = {};
  for (const [k, arr] of Object.entries(sections)) {
    const val = arr.join('\n').trim();
    out[k] = val === '_No response_' ? '' : val;
  }
  return out;
}

function findSection(sections, patterns) {
  for (const [k, v] of Object.entries(sections)) {
    if (patterns.some((p) => p.test(k)) && v) return v;
  }
  return '';
}

function extractImageUrls(text) {
  if (!text) return [];
  const urls = [];
  // Markdown images: ![alt](url)
  for (const m of text.matchAll(/!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)/gi)) {
    urls.push({ alt: (m[1] || '').trim(), url: m[2].trim() });
  }
  // HTML <img> tags (GitHub drag-and-drop sometimes inserts <img src="..." />)
  for (const m of text.matchAll(/<img[^>]+src=["'](https?:\/\/[^"']+)["'][^>]*>/gi)) {
    const altMatch = m[0].match(/alt=["']([^"']*)["']/i);
    urls.push({ alt: (altMatch?.[1] || '').trim(), url: m[1].trim() });
  }
  // Bare image URLs or GitHub user-attachments URLs
  for (const m of text.matchAll(
    /(https:\/\/github\.com\/user-attachments\/assets\/[a-zA-Z0-9_-]+|https?:\/\/[^\s"'<>)]+\.(?:png|jpe?g|webp|gif)(?:\?[^\s"'<>)]*)?)/gi
  )) {
    if (!urls.some((u) => u.url === m[1])) {
      urls.push({ alt: '', url: m[1].trim() });
    }
  }
  return urls;
}

function extractPageUrls(text) {
  if (!text) return [];
  const urls = [];
  const matches = text.match(/https?:\/\/[^\s"'<>)\]]+/gi) || [];
  for (const raw of matches) {
    const url = raw.replace(/[.,;!?。，！？]+$/, '');
    if (
      url.includes('user-attachments/assets') ||
      /\.(png|jpe?g|webp|gif)(\?|$)/i.test(url)
    ) {
      continue;
    }
    if (!urls.includes(url)) urls.push(url);
  }
  return urls;
}

function detectProfilePlatform(url) {
  const lower = url.toLowerCase();
  if (lower.includes('xiaohongshu.com') || lower.includes('xhslink.cn')) return 'xhs';
  if (lower.includes('douyin.com') || lower.includes('iesdouyin.com')) return 'dy';
  if (lower.includes('weibo.com') || lower.includes('weibo.cn')) return 'weibo';
  if (lower.includes('bilibili.com') || lower.includes('b23.tv')) return 'bilibili';
  if (lower.includes('lofter.com')) return 'lofter';
  if (lower.includes('mihuashi.com')) return 'mihuashi';
  return 'other';
}

const PLATFORM_LABELS = {
  xhs: '小红书主页',
  dy: '抖音主页',
  weibo: '微博主页',
  bilibili: 'B站主页',
  lofter: 'LOFTER 主页',
  mihuashi: '米画师主页',
  other: '主页链接',
};

function extractBulletField(text, labelRegex) {
  const m = text.match(new RegExp(`[-*]\\s*\\*\\*${labelRegex}\\*\\*\\s*[：:]\\s*(.+)`, 'i'));
  return m ? m[1].trim() : '';
}

const sections = parseSections(ISSUE_BODY);

// Support both GitHub Issue Form sections AND in-app pre-filled bullet format
let name =
  findSection(sections, [/摄影师名字|摄影\s*CN|名字/i]) ||
  extractBulletField(ISSUE_BODY, '摄影\\s*CN\\s*/\\s*名字');

if (!name) {
  // Fallback to issue title: "[黑榜避雷] 某某 (上海)"
  const tm = ISSUE_TITLE.replace(/^\[[^\]]+\]\s*/, '').replace(/[（(][^）)]*[）)]\s*$/, '').trim();
  name = tm;
}

if (!name) {
  console.error('Could not determine photographer name from issue.');
  process.exit(1);
}

const boardRaw =
  findSection(sections, [/榜单归属|投稿类型/i]) ||
  extractBulletField(ISSUE_BODY, '投稿类型') ||
  ISSUE_TITLE;

let board = 'black';
if (/红榜|种草|好评/i.test(boardRaw) && !/黑榜|避雷/i.test(boardRaw)) {
  board = 'red';
} else if (/补充资料|仅补充/i.test(boardRaw)) {
  board = 'supplement';
}

const region =
  findSection(sections, [/常驻地区|地区|IP/i]) ||
  extractBulletField(ISSUE_BODY, '常驻地区\\s*/\\s*IP');
const cleanRegion = /^(待补充|无|未知)$/.test(region) ? '' : region;

const price =
  findSection(sections, [/参考价格|价格/i]) ||
  extractBulletField(ISSUE_BODY, '参考价格');
const cleanPrice = /^(待补充|无|未知)$/.test(price) ? '' : price;

const linksBlock = findSection(sections, [/各平台主页链接|主页链接/i]);
const profileUrls = extractPageUrls(linksBlock);

const review = findSection(sections, [/约拍体验|约拍测评|避雷详情/i]);
const cleanReview = review
  .replace(/^（请在此填写.*）$/gm, '')
  .trim();

const avatarBlock = findSection(sections, [/摄影师头像|头像/i]);
const profileShotBlock = findSection(sections, [/平台主页截图|主页截图/i]);
const failWorkBlock = findSection(sections, [/翻车作品|避雷图/i]);
const showcaseBlock = findSection(sections, [/实拍例图|红榜实拍|聊天/i]);
const genericEvidenceBlock = findSection(sections, [/证据|图片/i]);

const rawData = JSON.parse(fs.readFileSync(RAW_DATA_PATH, 'utf8'));
const mediaData = fs.existsSync(MEDIA_DATA_PATH)
  ? JSON.parse(fs.readFileSync(MEDIA_DATA_PATH, 'utf8'))
  : {};

const nowStr = new Date(Date.now() + 8 * 3600 * 1000)
  .toISOString()
  .slice(0, 16)
  .replace('T', ' ');

// 1. Update rawBoardData.json if there is review text or new photographer
const hasReviewOrNew = Boolean(cleanReview || board !== 'supplement');
if (hasReviewOrNew) {
  if (board === 'red') {
    const nextRow = (rawData.redRows?.at(-1)?.row || rawData.redRows.length) + 1;
    const cells = rawData.redHasRegionColumn
      ? [name, cleanRegion, '', '', cleanPrice, cleanReview || `社区投稿（Issue #${ISSUE_NUMBER}）`]
      : [name, '', '', cleanPrice, cleanReview || `社区投稿（Issue #${ISSUE_NUMBER}）`];
    rawData.redRows.push({ row: nextRow, cells });
  } else if (board === 'black') {
    const nextRow = (rawData.blackRows?.at(-1)?.row || rawData.blackRows.length) + 1;
    rawData.blackRows.push({
      row: nextRow,
      cells: [name, cleanRegion, cleanPrice, cleanReview || `社区投稿（Issue #${ISSUE_NUMBER}）`],
    });
  } else if (cleanReview) {
    // Supplement review -> attach to black if exists in black else red
    const inRed = rawData.redRows.some((r) => (r.cells[0] || '').trim() === name);
    if (inRed) {
      const nextRow = (rawData.redRows?.at(-1)?.row || rawData.redRows.length) + 1;
      const cells = rawData.redHasRegionColumn
        ? [name, cleanRegion, '', '', cleanPrice, cleanReview]
        : [name, '', '', cleanPrice, cleanReview];
      rawData.redRows.push({ row: nextRow, cells });
    } else {
      const nextRow = (rawData.blackRows?.at(-1)?.row || rawData.blackRows.length) + 1;
      rawData.blackRows.push({ row: nextRow, cells: [name, cleanRegion, cleanPrice, cleanReview] });
    }
  }
  rawData.updatedAt = nowStr;
  fs.writeFileSync(RAW_DATA_PATH, JSON.stringify(rawData, null, 2) + '\n', 'utf8');
}

// 2. Update communityMedia.json (avatars, homepage URLs, screenshots, fail works)
const { id: pgId } = normalizeKey(name);
const existing = mediaData[pgId] || { profileLinks: [], photos: [] };

const avatarImgs = extractImageUrls(avatarBlock);
if (avatarImgs.length > 0 && /头像/.test(Object.keys(sections).find((k) => sections[k] === avatarBlock) || '')) {
  existing.avatar = avatarImgs[0].url;
}

for (const url of profileUrls) {
  if (!existing.profileLinks.some((l) => l.url === url)) {
    const platform = detectProfilePlatform(url);
    existing.profileLinks.push({
      id: `gh-${ISSUE_NUMBER}-${existing.profileLinks.length}`,
      platform,
      label: PLATFORM_LABELS[platform],
      url,
      createdAt: new Date().toISOString(),
    });
  }
}

const addPhotos = (items, kind) => {
  for (const item of items) {
    if (item.url === existing.avatar) continue;
    if (!existing.photos.some((p) => p.src === item.url)) {
      existing.photos.push({
        id: `gh-img-${ISSUE_NUMBER}-${existing.photos.length}`,
        kind,
        src: item.url,
        caption: item.alt && !/^image$/i.test(item.alt) ? item.alt : undefined,
        createdAt: new Date().toISOString(),
      });
    }
  }
};

addPhotos(extractImageUrls(profileShotBlock), 'profile');
addPhotos(extractImageUrls(failWorkBlock), 'fail');
addPhotos(extractImageUrls(showcaseBlock), board === 'red' ? 'showcase' : 'chat');
if (genericEvidenceBlock && genericEvidenceBlock !== avatarBlock) {
  addPhotos(extractImageUrls(genericEvidenceBlock), board === 'red' ? 'showcase' : 'fail');
}
// Catch any remaining images anywhere in the issue body
const allBodyImages = extractImageUrls(ISSUE_BODY);
addPhotos(allBodyImages, board === 'red' ? 'showcase' : 'fail');

if (existing.avatar || existing.profileLinks.length > 0 || existing.photos.length > 0) {
  existing.updatedAt = new Date().toISOString();
  mediaData[pgId] = existing;
  fs.writeFileSync(MEDIA_DATA_PATH, JSON.stringify(mediaData, null, 2) + '\n', 'utf8');
}

console.log(
  JSON.stringify({
    photographer: name,
    pgId,
    board,
    linksAdded: profileUrls.length,
    totalPhotos: existing.photos.length,
    hasAvatar: Boolean(existing.avatar),
  })
);
