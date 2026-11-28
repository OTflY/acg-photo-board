export const GITHUB_REPO_OWNER = 'OTflY';
export const GITHUB_REPO_NAME = 'acg-photo-board';
export const GITHUB_REPO_URL = `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}`;
export const GITHUB_PAGES_URL = `https://${GITHUB_REPO_OWNER.toLowerCase()}.github.io/${GITHUB_REPO_NAME}/`;

export function buildGitHubSubmissionUrl(payload: {
  name: string;
  board: 'red' | 'black' | 'both';
  region?: string;
  price?: string;
  profileUrls?: string[];
  comment?: string;
  hasLocalImages?: boolean;
}): { url: string; markdown: string } {
  const boardLabel =
    payload.board === 'red'
      ? '红榜种草'
      : payload.board === 'black'
        ? '黑榜避雷'
        : '红黑补充';

  const title = `[${boardLabel}] ${payload.name}${payload.region ? ` (${payload.region})` : ''}`;

  const linksSection =
    payload.profileUrls && payload.profileUrls.length > 0
      ? payload.profileUrls.map((u) => `- ${u}`).join('\n')
      : '- （可补充小红书 / 抖音 / 微博 / B站主页链接）';

  const markdown = [
    `### 榜单归属`,
    boardLabel,
    ``,
    `### 摄影师名字 / CN`,
    payload.name,
    ``,
    `### 常驻地区 / IP`,
    payload.region || '待补充',
    ``,
    `### 参考价格`,
    payload.price || '待补充',
    ``,
    `### 各平台主页链接`,
    linksSection,
    ``,
    `### 约拍体验 / 避雷详情`,
    payload.comment || '（请在此填写真实约拍体验、沟通情况或避雷经过）',
    ``,
    `### 摄影师头像`,
    `<!-- 直接把 1 张头像图片拖入此处，审核通过后全网同步展示 -->`,
    ``,
    `### 各平台主页截图`,
    `<!-- 直接把小红书 / 抖音 / 微博主页截图拖入此处（防换 CN） -->`,
    ``,
    `### 翻车作品图 / 避雷证据图`,
    payload.hasLocalImages
      ? `<!-- 请把翻车作品图或避雷对比图直接拖入此处，GitHub 会自动托管并全网可见 -->`
      : `<!-- 可直接拖入翻车作品图或实拍例图 -->`,
    ``,
    `---`,
    `_声明：审核打上 \`approved\` 标签后将自动合入官网全网可见；仅限非商业同好参考。_`,
  ].join('\n');

  const params = new URLSearchParams({
    title,
    labels: payload.board === 'black' ? '避雷投稿' : '红榜投稿',
    body: markdown,
  });

  return {
    url: `${GITHUB_REPO_URL}/issues/new?${params.toString()}`,
    markdown,
  };
}
