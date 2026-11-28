import type {
  EvidenceLink,
  Photographer,
  PriceTier,
  RawBoardDataset,
  RawSheetRow,
  ReviewComment,
  SocialHandle,
  SocialPlatform,
} from '../types';

const CITY_ALIASES: Array<[RegExp, string]> = [
  [/魔都|沪上|上海|(?<![a-zA-Z])沪(?![a-zA-Z])/i, '上海'],
  [/江浙沪/i, '江浙沪'],
  [/杭州|杭城/i, '杭州'],
  [/帝都|北京/i, '北京'],
  [/妖都|广州/i, '广州'],
  [/深圳/i, '深圳'],
  [/武汉/i, '武汉'],
  [/成都|蓉城/i, '成都'],
  [/重庆|山城/i, '重庆'],
  [/南京/i, '南京'],
  [/苏州/i, '苏州'],
  [/厦门/i, '厦门'],
  [/福州/i, '福州'],
  [/温州/i, '温州'],
  [/台州/i, '台州'],
  [/宁波/i, '宁波'],
  [/无锡/i, '无锡'],
  [/常州/i, '常州'],
  [/江苏/i, '江苏'],
  [/浙江/i, '浙江'],
  [/广东|广深|粤/i, '广东'],
  [/福建/i, '福建'],
  [/四川/i, '四川'],
  [/河北/i, '河北'],
  [/河南/i, '河南'],
  [/山东/i, '山东'],
  [/天津/i, '天津'],
  [/长沙/i, '长沙'],
  [/西安/i, '西安'],
  [/郑州/i, '郑州'],
  [/青岛/i, '青岛'],
  [/济南/i, '济南'],
  [/大连/i, '大连'],
  [/沈阳/i, '沈阳'],
  [/哈尔滨/i, '哈尔滨'],
  [/合肥/i, '合肥'],
  [/南昌/i, '南昌'],
  [/昆明/i, '昆明'],
  [/贵阳/i, '贵阳'],
  [/南宁/i, '南宁'],
  [/海口|海南/i, '海南'],
  [/珠海/i, '珠海'],
  [/佛山/i, '佛山'],
  [/东莞/i, '东莞'],
  [/泉州/i, '泉州'],
  [/扬州/i, '扬州'],
  [/徐州/i, '徐州'],
  [/绍兴/i, '绍兴'],
  [/嘉兴/i, '嘉兴'],
  [/金华/i, '金华'],
  [/安铺/i, '广东'],
  [/香港/i, '香港'],
  [/台湾/i, '台湾'],
  [/海外|留子|日本|东京|英国|澳洲|北美/i, '海外'],
  [/全国/i, '全国'],
];

const RED_TAG_RULES: Array<[RegExp, string]> = [
  [/女摄|妹摄|女神|姐姐|小姐姐|妈妈/i, '女摄'],
  [/指导|引导|教动作|动作|摆拍|排站位/i, '动作指导好'],
  [/出片快|效率高|321出片|当天返|返图快|极速/i, '出片效率高'],
  [/原图直出|原片|直出|不用怎么修|随便修/i, '原图直出强'],
  [/棚拍|白棚|置景|布光|打光/i, '棚拍/打光强'],
  [/外景|大景|日系|自然感|故事感/i, '外景/故事感'],
  [/氛围感|暗调|情绪|美学|电影感/i, '氛围感拉满'],
  [/情绪价值|夸夸|好说话|温柔|好沟通|认真负责|细心|耐心|憨厚/i, '沟通/情绪价值高'],
  [/后期|调色|修图|神力|精修/i, '后期/调色强'],
  [/团片|多人/i, '团片稳'],
  [/场照|漫展/i, '场照推荐'],
  [/互勉|免费|无偿/i, '互勉/免费'],
  [/拍脸|颜值|脸拍|男娘|萌妹|小偶像/i, '拍脸好看'],
  [/复约|无数次|多次|抢不到单|红门|良心/i, '高复约口碑'],
];

const BLACK_TAG_RULES: Array<[RegExp, string]> = [
  [/ai|融脸|跑ai|一键修图/i, 'AI修图嫌疑'],
  [/未成年|wcn|萝莉|初高中|小学生/i, '涉及未成年警告'],
  [/骚扰|私房|sm|捆绑|裙底|拍脚|调教|开h腔|黄腔|揩油|上手|内衣|约炮|猥琐|恶心|擦边|男凝|性骚扰/i, '骚扰/边界警告'],
  [/嘴客妹|长相|长的丑|容貌焦虑|态度.*恶劣|爹味|冒犯|区别对待|阴阳|骂人|素质差|情商低/i, '态度差/嘴客妹'],
  [/杀熟/i, '杀熟争议'],
  [/拖图|拖底片|吞图|跑路|卷钱|失联|不返图|鸽子|放鸽子|半年|一年不返/i, '拖图/跑路风险'],
  [/高p|技术差|不会打光|不给面光|构图.*不会|不如手机|一坨|废片|烧烤感|福尔马林|屎黄|翻车/i, '技术/出品翻车'],
  [/盗图|洗.*图|未经允许|乱发.*原图|偷拍|到处发|挂人|被告|法制咖|赔钱/i, '版权/隐私纠纷'],
  [/删评|控评|换cn|删瓜/i, '删评/换CN嫌疑'],
  [/已证伪|澄清|挪去红|咋在黑里/i, '存在反转/争议'],
];

const BANTER_PATTERNS = [
  /^我的好?摄影火了/,
  /^你们都约.*约不到了/,
  /^坏了[，,]?骂到我爱摄/,
  /^老大.*别火/,
  /^红门✨*$/,
  /^诚收/,
  /^怎么还有收物/,
  /^收一下/,
  /^确实$/,
  /^\+1$/,
  /^蹲$/,
];

const URL_REGEX = /https?:\/\/[^\s"'<>，。！？、）】]+/gi;

export function detectLinkPlatform(url: string): EvidenceLink['platform'] {
  const lower = url.toLowerCase();
  if (lower.includes('xhslink.cn') || lower.includes('xiaohongshu.com')) return 'xhs';
  if (lower.includes('weibo.com') || lower.includes('weibo.cn')) return 'weibo';
  if (lower.includes('b23.tv') || lower.includes('bilibili.com')) return 'bilibili';
  if (lower.includes('douyin.com')) return 'douyin';
  return 'other';
}

export function extractLinks(text: string, sourceBoard: 'red' | 'black'): EvidenceLink[] {
  const matches = text.match(URL_REGEX);
  if (!matches) return [];
  const prefix = text.split(/https?:\/\//i)[0]?.trim() || '';
  const cleanLabel = prefix
    .replace(/^【[^】]+】/, '')
    .replace(/\s+/g, ' ')
    .slice(0, 38);

  return Array.from(new Set(matches)).map((rawUrl) => {
    const url = rawUrl.replace(/[.,;!?。，！？]+$/, '');
    const platform = detectLinkPlatform(url);
    const defaultLabel =
      platform === 'xhs'
        ? '小红书瓜条/笔记'
        : platform === 'weibo'
          ? '微博链接'
          : platform === 'bilibili'
            ? 'B站链接'
            : platform === 'douyin'
              ? '抖音链接'
              : '外部证据链接';
    return {
      url,
      label: cleanLabel.length >= 4 ? cleanLabel : defaultLabel,
      platform,
      sourceBoard,
    };
  });
}

export function normalizeNameKey(rawName: string): {
  key: string;
  cleanName: string;
  extractedRegions: string[];
  aliasPart?: string;
} {
  const trimmed = rawName.trim().replace(/\s+/g, ' ');
  const extractedRegions: string[] = [];

  // Extract inline IP/city annotations like "东京白白（ip武汉" or "某某(上海)"
  let working = trimmed.replace(/[（(][^）)]*(?:ip|上海|武汉|杭州|广州|深圳|北京|成都|重庆|厦门|温州|台州|江苏|浙江|南京|苏州|魔都|江浙沪)[^）)]*[）)]?/gi, (m) => {
    for (const [re, city] of CITY_ALIASES) {
      if (re.test(m)) extractedRegions.push(city);
    }
    return '';
  });

  working = working.trim();
  const cleanName = working || trimmed;

  // Canonical key: lowercase, strip spaces and punctuation
  const key = cleanName
    .toLowerCase()
    .replace(/[\s·•\-_📷✨（）()【】\[\]]+/g, '');

  return {
    key: key || trimmed.toLowerCase(),
    cleanName,
    extractedRegions: Array.from(new Set(extractedRegions)),
    aliasPart: cleanName !== trimmed ? trimmed : undefined,
  };
}

function isLikelyCommentNotSocial(raw: string): boolean {
  const v = raw.trim();
  if (!v) return false;
  if (v.length > 26) return true;
  if (/[，。！？、；：（）()😭😍🔥✨👍❤️]/.test(v) && !/^(v|vx|wx|qq|xhs|dy|wb)\s*[:：]/i.test(v)) {
    return true;
  }
  if (/无需多言|恩师|老公|男神|女神|伟大|夯爆|夯完|转幕后|爱摄|宝藏|推荐|好用|nb|牛逼/i.test(v)) {
    return true;
  }
  return false;
}

function classifySocialValue(raw: string, hint: SocialPlatform): SocialHandle | null {
  const v = raw.trim();
  if (!v || v.length > 60) return null;
  if (/^(无|没有|不知道|找不到了|暂无|同上|略|\/|-+)$/i.test(v)) return null;
  if (isLikelyCommentNotSocial(v)) return null;

  // Detect explicit WeChat prefix inside XHS/DY columns
  if (/^(v|vx|wx|wechat|微信)\s*[:：]?\s*/i.test(v)) {
    const cleaned = v.replace(/^(v|vx|wx|wechat|微信)\s*[:：]?\s*/i, '').trim();
    if (cleaned) return { platform: 'wechat', value: cleaned };
  }
  // Detect "v16628405909"
  if (/^v\d{6,}$/i.test(v)) {
    return { platform: 'wechat', value: v.slice(1) };
  }
  // Detect explicit QQ prefix
  if (/^qq\s*[:：]?\s*/i.test(v)) {
    const cleaned = v.replace(/^qq\s*[:：]?\s*/i, '').trim();
    if (cleaned) return { platform: 'qq', value: cleaned };
  }
  // Detect explicit XHS/DY overrides
  if (/^(xhs|小红书)\s*[:：]?\s*/i.test(v)) {
    return { platform: 'xhs', value: v.replace(/^(xhs|小红书)\s*[:：]?\s*/i, '').trim() };
  }
  if (/^(dy|抖音)\s*[:：]?\s*/i.test(v)) {
    return { platform: 'dy', value: v.replace(/^(dy|抖音)\s*[:：]?\s*/i, '').trim() };
  }
  if (/^(wb|微博)\s*[:：]?\s*/i.test(v)) {
    return { platform: 'weibo', value: v.replace(/^(wb|微博)\s*[:：]?\s*/i, '').trim() };
  }

  return { platform: hint, value: v };
}

function extractSocialsFromText(text: string): SocialHandle[] {
  const found: SocialHandle[] = [];
  const trimmed = text.trim();

  // Bare 8-11 digit QQ number cell
  if (/^[1-9]\d{7,10}$/.test(trimmed)) {
    found.push({ platform: 'qq', value: trimmed });
    return found;
  }

  const allPlatformMatch = trimmed.match(/各平台(?:名|ID|id)?(?:均为|都是|叫|：|:)\s*([^\s，。；,;]+)/i);
  if (allPlatformMatch?.[1]) {
    found.push({ platform: 'all', value: allPlatformMatch[1] });
  }

  const xhsMatch = trimmed.match(/(?:xhs|小红书)(?:号|id|ID|名)?\s*[:：=]\s*([^\s，。；,;]+)/i);
  if (xhsMatch?.[1]) found.push({ platform: 'xhs', value: xhsMatch[1] });

  const dyMatch = trimmed.match(/(?:dy|抖音)(?:号|id|ID|名)?\s*[:：=]\s*([^\s，。；,;]+)/i);
  if (dyMatch?.[1]) found.push({ platform: 'dy', value: dyMatch[1] });

  const wxMatch = trimmed.match(/(?:vx|wx|微信|v)\s*[:：=]\s*([a-zA-Z0-9_\-]{5,32})/i);
  if (wxMatch?.[1]) found.push({ platform: 'wechat', value: wxMatch[1] });

  const qqMatch = trimmed.match(/qq(?:号)?\s*[:：=]?\s*([1-9]\d{6,11})/i);
  if (qqMatch?.[1]) found.push({ platform: 'qq', value: qqMatch[1] });

  return found;
}

export function extractRegionsFromText(text: string): string[] {
  const hits: string[] = [];
  for (const [re, city] of CITY_ALIASES) {
    if (re.test(text)) hits.push(city);
  }
  return Array.from(new Set(hits));
}

export function parsePriceInfo(rawPrices: string[], allTexts: string[]): {
  priceDisplay: string;
  priceMin: number | null;
  priceMax: number | null;
  priceTier: PriceTier;
} {
  const validEntries = rawPrices
    .map((s) => s.trim())
    .filter((s) => s && !/^(不知道|未知|忘[了记]|不清楚|找不到了|？|\?|-+)$/i.test(s));

  const joined = validEntries.join(' / ');
  const combinedForFreeCheck = `${joined} ${allTexts.slice(0, 2).join(' ')}`;

  // Extract plausible RMB amounts (between 20 and 5000, excluding years/QQ/4张/2h)
  const nums: number[] = [];
  for (const entry of validEntries) {
    // Strip "4张", "2h", "2小时", "9张"
    const cleaned = entry.replace(/\d+\s*(?:张|小时|h|H|天|月|年|套|p|P)/g, ' ');
    const matches = cleaned.match(/\d+(?:\.\d+)?/g);
    if (matches) {
      for (const m of matches) {
        const val = Number(m);
        if (val >= 20 && val <= 5000) nums.push(val);
      }
    }
  }

  const isFreeMentioned = /免费|互勉|不要钱|0元|无偿/i.test(joined);
  const priceMin = nums.length > 0 ? Math.min(...nums) : isFreeMentioned ? 0 : null;
  const priceMax = nums.length > 0 ? Math.max(...nums) : isFreeMentioned ? 0 : null;

  let priceTier: PriceTier = 'unknown';
  if (isFreeMentioned && nums.length === 0) {
    priceTier = 'free';
  } else if (priceMin !== null) {
    if (priceMin === 0) priceTier = 'free';
    else if (priceMin <= 200) priceTier = 'budget';
    else if (priceMin <= 500) priceTier = 'mid';
    else priceTier = 'premium';
  } else if (/互勉|免费猛拍/i.test(combinedForFreeCheck)) {
    priceTier = 'free';
  }

  // Filter out obvious non-price banter placed in the price column for display
  const cleanDisplayEntries = validEntries.filter((e) => {
    if (e.length > 18) return false;
    if (/恩师|男神|女神|老公|老婆|妈妈|king|伟大|夯|宝贝|这个是|感觉别人|嘴客|避雷/i.test(e)) return false;
    if (/\d/.test(e)) return true;
    if (/^(免费|互勉|无偿|倒贴|淡圈|不接|待定|看情况|按张|面议|私聊)/i.test(e)) return true;
    return e.length <= 10 && /免费|互勉|元|块|r|R|百|千/.test(e);
  });

  const priceDisplay =
    cleanDisplayEntries.length > 0
      ? Array.from(new Set(cleanDisplayEntries)).join(' · ')
      : priceTier === 'free'
        ? '互勉 / 免费'
        : '价格待询';

  return { priceDisplay, priceMin, priceMax, priceTier };
}

function isLikelyHeaderOrBannerRow(cells: string[]): boolean {
  const first = (cells[0] || '').trim();
  const joined = cells.join(' ').trim();
  if (!joined) return true;
  if (/^摄影名字$|^摄影名称$|^CN$|^昵称$/i.test(first)) return true;
  if (/二次元摄影[红黑]{2}榜|二次元摄影红榜|禁止删评/.test(first)) return true;
  if (/禁止打在红榜打广告/.test(joined) && !first) return true;
  return false;
}

function isBanterComment(text: string): boolean {
  const t = text.trim();
  if (t.length <= 2) return true;
  return BANTER_PATTERNS.some((re) => re.test(t));
}

function pickBestSummary(comments: ReviewComment[]): string {
  if (comments.length === 0) return '';
  const substantive = comments.filter(
    (c) => !c.isBanter && !/^[1-9]\d{7,10}$/.test(c.text.trim()) && !/^https?:\/\//i.test(c.text.trim())
  );
  const pool = substantive.length > 0 ? substantive : comments;
  // Prefer the first reasonably descriptive review (>= 8 chars)
  const descriptive = pool.find((c) => c.text.trim().length >= 8);
  return (descriptive || pool[0]).text.trim();
}

function dedupeSocials(list: SocialHandle[]): SocialHandle[] {
  const seen = new Set<string>();
  const out: SocialHandle[] = [];
  for (const item of list) {
    const val = item.value.trim();
    if (!val) continue;
    const key = `${item.platform}:${val.toLowerCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push({ platform: item.platform, value: val });
    }
  }
  return out;
}

function dedupeLinks(list: EvidenceLink[]): EvidenceLink[] {
  const seen = new Set<string>();
  const out: EvidenceLink[] = [];
  for (const item of list) {
    if (!seen.has(item.url)) {
      seen.add(item.url);
      out.push(item);
    }
  }
  return out;
}

function extractTags(texts: string[], rules: Array<[RegExp, string]>): string[] {
  const joined = texts.join('\n');
  const tags: string[] = [];
  for (const [re, label] of rules) {
    if (re.test(joined)) tags.push(label);
  }
  return Array.from(new Set(tags));
}

interface MutableEntry {
  key: string;
  name: string;
  aliases: Set<string>;
  regions: Set<string>;
  priceRaw: string[];
  socials: SocialHandle[];
  redComments: ReviewComment[];
  blackComments: ReviewComment[];
  redRows: number[];
  blackRows: number[];
}

export function buildPhotographersFromRaw(dataset: RawBoardDataset): Photographer[] {
  const map = new Map<string, MutableEntry>();
  const orderKeys: string[] = [];

  const getOrCreate = (rawName: string): MutableEntry => {
    const { key, cleanName, extractedRegions, aliasPart } = normalizeNameKey(rawName);
    let entry = map.get(key);
    if (!entry) {
      entry = {
        key,
        name: cleanName,
        aliases: new Set<string>(),
        regions: new Set<string>(),
        priceRaw: [],
        socials: [],
        redComments: [],
        blackComments: [],
        redRows: [],
        blackRows: [],
      };
      map.set(key, entry);
      orderKeys.push(key);
    } else if (cleanName !== entry.name) {
      entry.aliases.add(cleanName);
    }
    if (aliasPart && aliasPart !== entry.name) {
      entry.aliases.add(aliasPart);
    }
    extractedRegions.forEach((r) => entry!.regions.add(r));
    return entry;
  };

  // 1. Parse 红榜 (Red list)
  // Supports both legacy layout: A=摄影名字, B=xhs号, C=dy号, D=价格, E+=拍完测评
  // and updated layout: A=摄影名字, B=地区, C=xhs号, D=dy号, E=价格, F+=拍完测评
  let redHasRegion = Boolean(dataset.redHasRegionColumn);
  for (const rowObj of dataset.redRows.slice(0, 5)) {
    const c = rowObj.cells.map((v) => (v ?? '').trim());
    if (c[0] === '摄影名字' && (c[1]?.includes('地区') || c[1]?.includes('IP') || c[2]?.toLowerCase().includes('xhs'))) {
      redHasRegion = true;
      break;
    }
  }
  const rOff = redHasRegion ? 1 : 0;

  let lastRedEntry: MutableEntry | null = null;
  for (const rowObj of dataset.redRows) {
    const cells = rowObj.cells.map((c) => (c ?? '').trim());
    if (isLikelyHeaderOrBannerRow(cells)) continue;

    const rawName = cells[0] || '';
    const hasAnyContent = cells.some(Boolean);
    if (!hasAnyContent) {
      lastRedEntry = null;
      continue;
    }

    // Continuation row with empty Column A
    if (!rawName) {
      if (lastRedEntry) {
        const extraTexts = cells.slice(1).filter(Boolean);
        extraTexts.forEach((txt, idx) => {
          const links = extractLinks(txt, 'red');
          lastRedEntry!.redComments.push({
            id: `r-${rowObj.row}-c${idx}`,
            board: 'red',
            text: txt,
            rowNumber: rowObj.row,
            columnLabel: '补充回复',
            isReply: true,
            isBanter: isBanterComment(txt),
            links,
          });
          extractRegionsFromText(txt).forEach((r) => lastRedEntry!.regions.add(r));
          lastRedEntry!.socials.push(...extractSocialsFromText(txt));
        });
      }
      continue;
    }

    const entry = getOrCreate(rawName);
    lastRedEntry = entry;
    entry.redRows.push(rowObj.row);

    const regionCell = redHasRegion ? cells[1] || '' : '';
    const xhsRaw = cells[1 + rOff] || '';
    const dyRaw = cells[2 + rOff] || '';
    const priceCell = cells[3 + rOff] || '';

    if (regionCell) {
      const detected = extractRegionsFromText(regionCell);
      if (detected.length > 0) {
        detected.forEach((r) => entry.regions.add(r));
      } else if (/^[\u4e00-\u9fa5]{2,5}(?:省|市|区|县|州|一带|地区)?$/.test(regionCell) && !/通缉|不知道|未知|暂无|骗子|垃圾|大摄|男摄|女摄|摄影|互勉|免费/.test(regionCell)) {
        entry.regions.add(regionCell);
      }
    }

    const sXhs = classifySocialValue(xhsRaw, 'xhs');
    if (sXhs) {
      entry.socials.push(sXhs);
    } else if (xhsRaw && isLikelyCommentNotSocial(xhsRaw)) {
      entry.redComments.push({
        id: `r-${rowObj.row}-xhs-comment`,
        board: 'red',
        text: xhsRaw,
        rowNumber: rowObj.row,
        columnLabel: '拍完测评',
        isReply: false,
        isBanter: isBanterComment(xhsRaw),
        links: extractLinks(xhsRaw, 'red'),
      });
      extractRegionsFromText(xhsRaw).forEach((r) => entry.regions.add(r));
    }

    const sDy = classifySocialValue(dyRaw, 'dy');
    if (sDy) {
      entry.socials.push(sDy);
    } else if (dyRaw && isLikelyCommentNotSocial(dyRaw)) {
      entry.redComments.push({
        id: `r-${rowObj.row}-dy-comment`,
        board: 'red',
        text: dyRaw,
        rowNumber: rowObj.row,
        columnLabel: '评论补充',
        isReply: true,
        isBanter: isBanterComment(dyRaw),
        links: extractLinks(dyRaw, 'red'),
      });
      extractRegionsFromText(dyRaw).forEach((r) => entry.regions.add(r));
    }

    if (priceCell) {
      entry.priceRaw.push(priceCell);
      extractRegionsFromText(priceCell).forEach((r) => entry.regions.add(r));
    }

    const reviewStart = 4 + rOff;
    for (let i = reviewStart; i < cells.length; i++) {
      const txt = cells[i];
      if (!txt) continue;
      const links = extractLinks(txt, 'red');
      entry.redComments.push({
        id: `r-${rowObj.row}-${i}`,
        board: 'red',
        text: txt,
        rowNumber: rowObj.row,
        columnLabel: i === reviewStart ? '拍完测评' : `评论 #${i - reviewStart}`,
        isReply: i > reviewStart || txt.startsWith('←') || txt.startsWith('：'),
        isDisputed: /避雷|翻车|不推荐|捆绑|劝退|态度差|返图.*慢/i.test(txt),
        isBanter: isBanterComment(txt),
        links,
      });
      extractRegionsFromText(txt).forEach((r) => entry.regions.add(r));
      entry.socials.push(...extractSocialsFromText(txt));
    }
  }

  // 2. Parse 黑榜 (Black list)
  // Schema: A=摄影名字, B=地区, C=价格, D=评级/主评, E+=瓜条/瓜
  let lastBlackEntry: MutableEntry | null = null;
  for (const rowObj of dataset.blackRows) {
    const cells = rowObj.cells.map((c) => (c ?? '').trim());
    if (isLikelyHeaderOrBannerRow(cells)) continue;

    const rawName = cells[0] || '';
    const hasAnyContent = cells.some(Boolean);
    if (!hasAnyContent) {
      lastBlackEntry = null;
      continue;
    }

    // Continuation row with empty Column A (e.g., row 12 continuing row 11)
    if (!rawName) {
      if (lastBlackEntry) {
        for (let i = 1; i < cells.length; i++) {
          const txt = cells[i];
          if (!txt) continue;
          const links = extractLinks(txt, 'black');
          lastBlackEntry.blackComments.push({
            id: `b-${rowObj.row}-${i}`,
            board: 'black',
            text: txt,
            rowNumber: rowObj.row,
            columnLabel: '续行补充',
            isReply: true,
            isDisputed: /爱摄|已证伪|澄清|挪去红|拍的很好/i.test(txt),
            isBanter: isBanterComment(txt),
            links,
          });
          extractRegionsFromText(txt).forEach((r) => lastBlackEntry!.regions.add(r));
          lastBlackEntry.socials.push(...extractSocialsFromText(txt));
        }
      }
      continue;
    }

    const entry = getOrCreate(rawName);
    lastBlackEntry = entry;
    entry.blackRows.push(rowObj.row);

    const regionCell = cells[1] || '';
    const priceCell = cells[2] || '';

    if (regionCell) {
      const detected = extractRegionsFromText(regionCell);
      if (detected.length > 0) {
        detected.forEach((r) => entry.regions.add(r));
      } else if (/^[\u4e00-\u9fa5]{2,5}(?:省|市|区|县|州|一带|地区)?$/.test(regionCell) && !/通缉|不知道|未知|暂无|骗子|垃圾|大摄|男摄|女摄|摄影|互勉|免费/.test(regionCell)) {
        entry.regions.add(regionCell);
      }
    }

    if (priceCell) {
      entry.priceRaw.push(priceCell);
      extractRegionsFromText(priceCell).forEach((r) => entry.regions.add(r));
    }

    for (let i = 3; i < cells.length; i++) {
      const txt = cells[i];
      if (!txt) continue;
      const links = extractLinks(txt, 'black');
      const colLabel =
        i === 3
          ? '核心评级/槽点'
          : i === 4
            ? '瓜条'
            : i === 5
              ? '瓜条+1'
              : i === 11
                ? '瓜条存放处'
                : `瓜 #${i - 3}`;
      entry.blackComments.push({
        id: `b-${rowObj.row}-${i}`,
        board: 'black',
        text: txt,
        rowNumber: rowObj.row,
        columnLabel: colLabel,
        isReply: i > 3 || txt.startsWith('←') || txt.includes('\n'),
        isDisputed: /爱摄|已证伪|澄清|挪去红|咋在黑里|拍的很好|技术好是好/i.test(txt),
        isBanter: isBanterComment(txt),
        links,
      });
      extractRegionsFromText(txt).forEach((r) => entry.regions.add(r));
      entry.socials.push(...extractSocialsFromText(txt));
    }
  }

  // 3. Finalize normalized Photographer objects
  const photographers: Photographer[] = [];

  for (const key of orderKeys) {
    const entry = map.get(key)!;
    const hasRed = entry.redRows.length > 0;
    const hasBlack = entry.blackRows.length > 0;
    const board = hasRed && hasBlack ? 'both' : hasRed ? 'red' : 'black';

    const allRedTexts = entry.redComments.map((c) => c.text);
    const allBlackTexts = entry.blackComments.map((c) => c.text);
    const allTexts = [...allRedTexts, ...allBlackTexts];

    const { priceDisplay, priceMin, priceMax, priceTier } = parsePriceInfo(
      entry.priceRaw,
      allTexts
    );

    const evidenceLinks = dedupeLinks([
      ...entry.redComments.flatMap((c) => c.links),
      ...entry.blackComments.flatMap((c) => c.links),
    ]);

    const redTags = hasRed ? extractTags(allRedTexts, RED_TAG_RULES) : [];
    const blackTags = hasBlack ? extractTags(allBlackTexts, BLACK_TAG_RULES) : [];
    if (evidenceLinks.length > 0 && hasBlack && !blackTags.includes('含证据链')) {
      blackTags.unshift('含证据链');
    }

    const hasDebunkedNote = /已证伪|澄清贴/i.test(allBlackTexts.join(' '));
    const hasConflictInBlack =
      entry.blackComments.some((c) => c.isDisputed) || board === 'both';

    const totalComments = entry.redComments.length + entry.blackComments.length;
    const heatScore =
      totalComments * 10 +
      evidenceLinks.length * 15 +
      (board === 'both' ? 25 : 0) +
      (entry.redRows.length + entry.blackRows.length > 1 ? 10 : 0);

    photographers.push({
      id: `pg-${encodeURIComponent(entry.key)}`,
      name: entry.name,
      aliases: Array.from(entry.aliases),
      board,
      regions: Array.from(entry.regions),
      priceRaw: Array.from(new Set(entry.priceRaw)),
      priceDisplay,
      priceMin,
      priceMax,
      priceTier,
      socials: dedupeSocials(entry.socials),
      redTags,
      blackTags,
      summaryRed: pickBestSummary(entry.redComments),
      summaryBlack: pickBestSummary(entry.blackComments),
      redComments: entry.redComments,
      blackComments: entry.blackComments,
      evidenceLinks,
      hasDebunkedNote,
      hasConflictInBlack,
      sourceRows: {
        red: entry.redRows,
        black: entry.blackRows,
      },
      heatScore,
    });
  }

  return photographers;
}

export function normalizeUploadedRows(
  sheetName: string,
  matrix: unknown[][]
): { boardHint: 'red' | 'black'; rows: RawSheetRow[] } {
  const lower = sheetName.toLowerCase();
  let boardHint: 'red' | 'black' =
    lower.includes('红') || lower.includes('red') ? 'red' : 'black';

  // Also inspect first 6 rows to auto-detect schema if sheet name is generic ("Sheet1")
  const previewText = matrix
    .slice(0, 6)
    .flat()
    .map((v) => String(v ?? ''))
    .join(' ');
  if (previewText.includes('拍完测评') || previewText.includes('xhs号')) {
    boardHint = 'red';
  } else if (previewText.includes('瓜条') || previewText.includes('黑榜')) {
    boardHint = 'black';
  }

  const rows: RawSheetRow[] = matrix
    .map((row, idx) => ({
      row: idx + 1,
      cells: Array.isArray(row) ? row.map((v) => String(v ?? '').trim()) : [],
    }))
    .filter((r) => r.cells.some(Boolean));

  return { boardHint, rows };
}
