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
    `### 摄影师信息`,
    `- **摄影 CN / 名字**：${payload.name}`,
    `- **投稿类型**：${boardLabel}`,
    `- **常驻地区 / IP**：${payload.region || '待补充'}`,
    `- **参考价格**：${payload.price || '待补充'}`,
    ``,
    `### 各平台主页链接`,
    linksSection,
    ``,
    `### 约拍测评 / 避雷详情`,
    payload.comment || '（请在此填写真实约拍体验、沟通情况或避雷经过）',
    ``,
    `### 头像 / 主页截图 / 翻车作品图`,
    payload.hasLocalImages
      ? `> 请将你刚才选择的**头像 / 平台主页截图 / 翻车作品或实拍图**直接拖拽粘贴到下方（GitHub 会自动托管图片链接）：\n\n`
      : `> 欢迎直接将**头像、各平台主页截图（防换CN）、翻车作品图或实拍例图**拖入此处上传：\n\n`,
    `---`,
    `_声明：本投稿仅用于二次元同好非商业约拍参考，请确保内容客观真实、注意对无关人员隐私打码。_`,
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
