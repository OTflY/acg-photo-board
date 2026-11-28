#!/usr/bin/env node
/**
 * 次元摄榜 · 本地 SQLite 主数据库 & Excel / GitHub 双向同步 CLI
 * 使用 Node 22 原生 node:sqlite（零额外编译依赖） + SheetJS (xlsx)
 *
 * 用法：
 *   node scripts/db-cli.mjs init
 *   node scripts/db-cli.mjs import-json
 *   node scripts/db-cli.mjs import-excel <path.xlsx>
 *   node scripts/db-cli.mjs export-excel [output.xlsx]
 *   node scripts/db-cli.mjs sync-github
 *   node scripts/db-cli.mjs stats
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import * as XLSX from 'xlsx';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DB_DIR = path.join(ROOT, 'data');
const DB_PATH = path.join(DB_DIR, 'acg-photo-board.sqlite3');
const SCHEMA_PATH = path.join(ROOT, 'db', 'schema.sql');
const RAW_JSON_PATH = path.join(ROOT, 'src', 'data', 'rawBoardData.json');
const MEDIA_JSON_PATH = path.join(ROOT, 'src', 'data', 'communityMedia.json');
const DEFAULT_EXPORT_XLSX = path.join(ROOT, 'exports', '二次元摄影红黑榜-数据库主表.xlsx');

const CITY_ALIASES = [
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
  [/江苏/i, '江苏'],
  [/浙江/i, '浙江'],
  [/广东|广深/i, '广东'],
  [/福建/i, '福建'],
  [/四川/i, '四川'],
  [/河北/i, '河北'],
  [/河南/i, '河南'],
  [/山东/i, '山东'],
  [/长沙/i, '长沙'],
  [/西安/i, '西安'],
  [/郑州/i, '郑州'],
  [/青岛/i, '青岛'],
  [/全国/i, '全国'],
];

const URL_REGEX = /https?:\/\/[^\s"'<>，。！？、）】]+/gi;

function stableHash(str) {
  return crypto.createHash('sha1').update(str).digest('hex').slice(0, 14);
}

function normalizeName(rawName) {
  const trimmed = String(rawName || '').trim().replace(/\s+/g, ' ');
  const regions = [];
  const cleaned = trimmed
    .replace(
      /[（(][^）)]*(?:ip|上海|武汉|杭州|广州|深圳|北京|成都|重庆|厦门|温州|台州|江苏|浙江|南京|苏州|魔都|江浙沪)[^）)]*[）)]?/gi,
      (m) => {
        for (const [re, city] of CITY_ALIASES) {
          if (re.test(m)) regions.push(city);
        }
        return '';
      }
    )
    .trim();
  const cleanName = cleaned || trimmed;
  const key = cleanName.toLowerCase().replace(/[\s·•\-_📷✨（）()【】\[\]]+/g, '');
  return {
    id: `pg-${encodeURIComponent(key || trimmed.toLowerCase())}`,
    name: cleanName,
    alias: cleanName !== trimmed ? trimmed : null,
    regions: Array.from(new Set(regions)),
  };
}

function extractRegions(text) {
  const hits = [];
  for (const [re, city] of CITY_ALIASES) {
    if (re.test(text)) hits.push(city);
  }
  return Array.from(new Set(hits));
}

function isHeaderRow(cells) {
  const first = (cells[0] || '').trim();
  const joined = cells.join(' ').trim();
  if (!joined) return true;
  if (/^摄影名字$|^摄影名称$|^CN$|^昵称$/i.test(first)) return true;
  if (/二次元摄影[红黑]{2}榜|二次元摄影红榜|禁止删评/.test(first)) return true;
  if (/禁止打在红榜打广告/.test(joined) && !first) return true;
  return false;
}

function openDB() {
  fs.mkdirSync(DB_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  const schema = fs.readFileSync(SCHEMA_PATH, 'utf8');
  db.exec(schema);
  return db;
}

function upsertRowsIntoDB(db, { redRows, blackRows, redHasRegionColumn, communityMedia = {}, sourceOrigin = 'tencent_sheet' }) {
  const pgMap = new Map();

  const ensurePg = (rawName) => {
    const info = normalizeName(rawName);
    let item = pgMap.get(info.id);
    if (!item) {
      item = {
        id: info.id,
        name: info.name,
        aliases: new Set(),
        regions: new Set(info.regions),
        prices: new Set(),
        redRows: new Set(),
        blackRows: new Set(),
        reviews: [],
        socials: [],
        media: [],
        avatarUrl: null,
      };
      pgMap.set(info.id, item);
    }
    if (info.alias && info.alias !== item.name) item.aliases.add(info.alias);
    info.regions.forEach((r) => item.regions.add(r));
    return item;
  };

  const rOff = redHasRegionColumn ? 1 : 0;
  let lastRed = null;
  for (const r of redRows || []) {
    const cells = (r.cells || []).map((c) => String(c ?? '').trim());
    if (isHeaderRow(cells)) continue;
    if (!cells.some(Boolean)) {
      lastRed = null;
      continue;
    }
    const rawName = cells[0];
    if (!rawName) {
      if (lastRed) {
        cells.slice(1).filter(Boolean).forEach((txt, idx) => {
          lastRed.reviews.push({
            board: 'red',
            content: txt,
            columnLabel: '补充回复',
            sourceRow: r.row,
            idx,
          });
          extractRegions(txt).forEach((c) => lastRed.regions.add(c));
        });
      }
      continue;
    }

    const pg = ensurePg(rawName);
    lastRed = pg;
    pg.redRows.add(r.row);

    const regionCell = redHasRegionColumn ? cells[1] || '' : '';
    const xhs = cells[1 + rOff] || '';
    const dy = cells[2 + rOff] || '';
    const price = cells[3 + rOff] || '';

    if (regionCell) extractRegions(regionCell).forEach((c) => pg.regions.add(c));
    if (xhs && xhs.length <= 26 && !/[，。！？😭😍]/.test(xhs)) {
      pg.socials.push({ platform: /^v/i.test(xhs) ? 'wechat' : 'xhs', value: xhs, isUrl: 0, label: null });
    }
    if (dy && dy.length <= 26 && !/[，。！？😭😍]/.test(dy)) {
      pg.socials.push({ platform: /^v/i.test(dy) ? 'wechat' : 'dy', value: dy, isUrl: 0, label: null });
    }
    if (price) pg.prices.add(price);

    const start = 4 + rOff;
    for (let i = start; i < cells.length; i++) {
      const txt = cells[i];
      if (!txt) continue;
      pg.reviews.push({
        board: 'red',
        content: txt,
        columnLabel: i === start ? '拍完测评' : `评论 #${i - start}`,
        sourceRow: r.row,
        idx: i,
      });
      extractRegions(txt).forEach((c) => pg.regions.add(c));
      const links = txt.match(URL_REGEX) || [];
      links.forEach((u) => pg.socials.push({ platform: 'evidence', value: u.replace(/[.,;!?。，！？]+$/, ''), isUrl: 1, label: '瓜条/笔记链接' }));
    }
  }

  let lastBlack = null;
  for (const r of blackRows || []) {
    const cells = (r.cells || []).map((c) => String(c ?? '').trim());
    if (isHeaderRow(cells)) continue;
    if (!cells.some(Boolean)) {
      lastBlack = null;
      continue;
    }
    const rawName = cells[0];
    if (!rawName) {
      if (lastBlack) {
        cells.slice(1).filter(Boolean).forEach((txt, idx) => {
          lastBlack.reviews.push({
            board: 'black',
            content: txt,
            columnLabel: '续行补充',
            sourceRow: r.row,
            idx,
          });
          extractRegions(txt).forEach((c) => lastBlack.regions.add(c));
        });
      }
      continue;
    }

    const pg = ensurePg(rawName);
    lastBlack = pg;
    pg.blackRows.add(r.row);

    const regionCell = cells[1] || '';
    const price = cells[2] || '';
    if (regionCell) extractRegions(regionCell).forEach((c) => pg.regions.add(c));
    if (price) pg.prices.add(price);

    for (let i = 3; i < cells.length; i++) {
      const txt = cells[i];
      if (!txt) continue;
      pg.reviews.push({
        board: 'black',
        content: txt,
        columnLabel: i === 3 ? '核心评级/槽点' : i === 4 ? '瓜条' : `瓜 #${i - 3}`,
        sourceRow: r.row,
        idx: i,
      });
      extractRegions(txt).forEach((c) => pg.regions.add(c));
      const links = txt.match(URL_REGEX) || [];
      links.forEach((u) => pg.socials.push({ platform: 'evidence', value: u.replace(/[.,;!?。，！？]+$/, ''), isUrl: 1, label: '证据链接' }));
    }
  }

  // Merge communityMedia.json (avatars, homepage URLs, screenshots, fail works)
  for (const [pgId, media] of Object.entries(communityMedia || {})) {
    const pg = pgMap.get(pgId);
    if (!pg || !media) continue;
    if (media.avatar) {
      pg.avatarUrl = media.avatar;
      pg.media.push({ kind: 'avatar', url: media.avatar, caption: `${pg.name} 头像` });
    }
    for (const pl of media.profileLinks || []) {
      pg.socials.push({ platform: pl.platform || 'other', value: pl.url, isUrl: 1, label: pl.label || '主页链接' });
    }
    for (const ph of media.photos || []) {
      pg.media.push({ kind: ph.kind || 'fail', url: ph.src, caption: ph.caption || null });
    }
  }

  const upsertPgStmt = db.prepare(`
    INSERT INTO photographers (
      id, name, aliases_json, board, regions_json, price_display, price_raw_json,
      avatar_url, source_red_rows_json, source_black_rows_json, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', '+8 hours'))
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      aliases_json = excluded.aliases_json,
      board = CASE
        WHEN photographers.board != excluded.board THEN 'both'
        ELSE excluded.board
      END,
      regions_json = excluded.regions_json,
      price_display = CASE WHEN excluded.price_display != '价格待询' THEN excluded.price_display ELSE photographers.price_display END,
      price_raw_json = excluded.price_raw_json,
      avatar_url = COALESCE(excluded.avatar_url, photographers.avatar_url),
      source_red_rows_json = excluded.source_red_rows_json,
      source_black_rows_json = excluded.source_black_rows_json,
      updated_at = datetime('now', '+8 hours')
  `);

  const upsertReviewStmt = db.prepare(`
    INSERT OR IGNORE INTO reviews (id, photographer_id, board, content, column_label, source_row, source_origin)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const upsertSocialStmt = db.prepare(`
    INSERT OR IGNORE INTO social_links (id, photographer_id, platform, handle_or_url, is_url, label)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const upsertMediaStmt = db.prepare(`
    INSERT OR IGNORE INTO media_assets (id, photographer_id, kind, url, caption)
    VALUES (?, ?, ?, ?, ?)
  `);

  let reviewInserts = 0;
  let socialInserts = 0;
  let mediaInserts = 0;

  db.exec('BEGIN');
  try {
    for (const pg of pgMap.values()) {
      const hasRed = pg.redRows.size > 0;
      const hasBlack = pg.blackRows.size > 0;
      const board = hasRed && hasBlack ? 'both' : hasRed ? 'red' : 'black';
      const prices = Array.from(pg.prices).filter((p) => p && !/^(不知道|未知|暂无|？|\?)$/.test(p));
      const priceDisplay = prices.find((p) => /\d|免费|互勉/.test(p)) || prices[0] || '价格待询';

      upsertPgStmt.run(
        pg.id,
        pg.name,
        JSON.stringify(Array.from(pg.aliases)),
        board,
        JSON.stringify(Array.from(pg.regions)),
        priceDisplay,
        JSON.stringify(prices),
        pg.avatarUrl,
        JSON.stringify(Array.from(pg.redRows)),
        JSON.stringify(Array.from(pg.blackRows))
      );

      for (const rv of pg.reviews) {
        const rid = `rv-${stableHash(`${pg.id}|${rv.board}|${rv.content}`)}`;
        const res = upsertReviewStmt.run(rid, pg.id, rv.board, rv.content, rv.columnLabel, rv.sourceRow ?? null, sourceOrigin);
        reviewInserts += Number(res.changes || 0);
      }

      for (const s of pg.socials) {
        const sid = `sl-${stableHash(`${pg.id}|${s.platform}|${s.value.toLowerCase()}`)}`;
        const res = upsertSocialStmt.run(sid, pg.id, s.platform, s.value, s.isUrl ? 1 : 0, s.label);
        socialInserts += Number(res.changes || 0);
      }

      for (const m of pg.media) {
        const mid = `ma-${stableHash(`${pg.id}|${m.kind}|${m.url}`)}`;
        const res = upsertMediaStmt.run(mid, pg.id, m.kind, m.url, m.caption);
        mediaInserts += Number(res.changes || 0);
      }
    }

    const summary = {
      photographersProcessed: pgMap.size,
      newReviews: reviewInserts,
      newSocialLinks: socialInserts,
      newMediaAssets: mediaInserts,
    };
    db.prepare('INSERT INTO sync_logs (action, source, summary_json) VALUES (?, ?, ?)').run(
      'import',
      sourceOrigin,
      JSON.stringify(summary)
    );
    db.exec('COMMIT');
    return summary;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

function cmdImportJson() {
  const db = openDB();
  const raw = JSON.parse(fs.readFileSync(RAW_JSON_PATH, 'utf8'));
  const media = fs.existsSync(MEDIA_JSON_PATH)
    ? JSON.parse(fs.readFileSync(MEDIA_JSON_PATH, 'utf8'))
    : {};
  const summary = upsertRowsIntoDB(db, {
    redRows: raw.redRows || [],
    blackRows: raw.blackRows || [],
    redHasRegionColumn: Boolean(raw.redHasRegionColumn),
    communityMedia: media,
    sourceOrigin: 'github_json',
  });
  db.close();
  console.log('✓ Imported JSON into SQLite:', summary);
}

function cmdImportExcel(excelPath) {
  if (!excelPath || !fs.existsSync(excelPath)) {
    console.error('请提供有效的 .xlsx 文件路径，例如：npm run db:import-excel -- exports/二次元摄影红黑榜-全量最新.xlsx');
    process.exit(1);
  }
  const wb = XLSX.readFile(excelPath);
  const redRows = [];
  const blackRows = [];
  let redHasRegionColumn = false;

  for (const name of wb.SheetNames) {
    const matrix = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: '', blankrows: false });
    const preview = matrix.slice(0, 5).flat().join(' ');
    const isRed = name.includes('红') || preview.includes('拍完测评') || preview.includes('xhs号');
    if (isRed && (preview.includes('地区') || matrix[1]?.[1] === '地区')) {
      redHasRegionColumn = true;
    }
    const rows = matrix.map((cells, i) => ({ row: i + 1, cells: cells.map((v) => String(v ?? '').trim()) }));
    if (isRed) redRows.push(...rows);
    else blackRows.push(...rows);
  }

  const db = openDB();
  const summary = upsertRowsIntoDB(db, {
    redRows,
    blackRows,
    redHasRegionColumn,
    sourceOrigin: `excel:${path.basename(excelPath)}`,
  });
  db.close();
  console.log('✓ Imported Excel into SQLite:', summary);
}

function cmdExportExcel(outPath = DEFAULT_EXPORT_XLSX) {
  const db = openDB();
  const pgs = db.prepare('SELECT * FROM photographers ORDER BY board, name').all();
  const reviews = db.prepare('SELECT * FROM reviews ORDER BY source_row, id').all();
  const socials = db.prepare('SELECT * FROM social_links').all();
  const media = db.prepare('SELECT * FROM media_assets').all();

  const revByPg = new Map();
  for (const r of reviews) {
    if (!revByPg.has(r.photographer_id)) revByPg.set(r.photographer_id, { red: [], black: [] });
    revByPg.get(r.photographer_id)[r.board].push(r.content);
  }
  const socByPg = new Map();
  for (const s of socials) {
    if (!socByPg.has(s.photographer_id)) socByPg.set(s.photographer_id, []);
    socByPg.get(s.photographer_id).push(s);
  }
  const medByPg = new Map();
  for (const m of media) {
    if (!medByPg.has(m.photographer_id)) medByPg.set(m.photographer_id, []);
    medByPg.get(m.photographer_id).push(m);
  }

  const wb = XLSX.utils.book_new();

  const summarySheet = pgs.map((p) => {
    const rv = revByPg.get(p.id) || { red: [], black: [] };
    const sc = socByPg.get(p.id) || [];
    const md = medByPg.get(p.id) || [];
    return {
      摄影名字: p.name,
      榜单归属: p.board === 'both' ? '红黑争议' : p.board === 'red' ? '红榜' : '黑榜',
      地区IP: JSON.parse(p.regions_json).join(' / '),
      参考价格: p.price_display,
      平台账号: sc.filter((x) => !x.is_url).map((x) => `${x.platform}:${x.handle_or_url}`).join(' | '),
      主页与证据链接: sc.filter((x) => x.is_url).map((x) => x.handle_or_url).join('\n'),
      红榜评价数: rv.red.length,
      黑榜避雷数: rv.black.length,
      图文附件数: md.length,
      红榜评价汇总: rv.red.join('\n---\n'),
      黑榜避雷汇总: rv.black.join('\n---\n'),
      更新时间: p.updated_at,
    };
  });

  const redSheet = summarySheet.filter((r) => r.榜单归属 === '红榜' || r.榜单归属 === '红黑争议');
  const blackSheet = summarySheet.filter((r) => r.榜单归属 === '黑榜' || r.榜单归属 === '红黑争议');
  const mediaSheet = [];
  for (const p of pgs) {
    const sc = (socByPg.get(p.id) || []).filter((x) => x.is_url);
    const md = medByPg.get(p.id) || [];
    for (const s of sc) {
      mediaSheet.push({ 摄影名字: p.name, 类型: s.label || s.platform, 链接: s.handle_or_url, 备注: '' });
    }
    for (const m of md) {
      mediaSheet.push({ 摄影名字: p.name, 类型: `图片:${m.kind}`, 链接: m.url, 备注: m.caption || '' });
    }
  }

  const setCols = (ws, widths) => {
    ws['!cols'] = widths.map((wch) => ({ wch }));
    return ws;
  };

  XLSX.utils.book_append_sheet(
    wb,
    setCols(XLSX.utils.json_to_sheet(summarySheet), [18, 12, 16, 18, 24, 34, 10, 10, 10, 48, 48, 20]),
    '汇总总表'
  );
  XLSX.utils.book_append_sheet(
    wb,
    setCols(XLSX.utils.json_to_sheet(redSheet), [18, 12, 16, 18, 24, 34, 10, 10, 10, 48, 48, 20]),
    '红榜'
  );
  XLSX.utils.book_append_sheet(
    wb,
    setCols(XLSX.utils.json_to_sheet(blackSheet), [18, 12, 16, 18, 24, 34, 10, 10, 10, 48, 48, 20]),
    '黑榜'
  );
  XLSX.utils.book_append_sheet(
    wb,
    setCols(XLSX.utils.json_to_sheet(mediaSheet.length ? mediaSheet : [{ 摄影名字: '', 类型: '', 链接: '', 备注: '暂无已审核图片或链接' }]), [18, 16, 56, 24]),
    '平台主页与图文证据'
  );

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  XLSX.writeFile(wb, outPath);
  db.prepare('INSERT INTO sync_logs (action, source, summary_json) VALUES (?, ?, ?)').run(
    'export-excel',
    path.basename(outPath),
    JSON.stringify({ totalPhotographers: pgs.length, mediaRows: mediaSheet.length })
  );
  db.close();
  console.log(`✓ Exported master Excel -> ${outPath} (${pgs.length} photographers, ${mediaSheet.length} link/media records)`);
}

function cmdStats() {
  const db = openDB();
  const total = db.prepare('SELECT COUNT(*) AS c FROM photographers').get().c;
  const byBoard = db.prepare('SELECT board, COUNT(*) AS c FROM photographers GROUP BY board').all();
  const reviews = db.prepare('SELECT COUNT(*) AS c FROM reviews').get().c;
  const socials = db.prepare('SELECT COUNT(*) AS c FROM social_links').get().c;
  const media = db.prepare('SELECT COUNT(*) AS c FROM media_assets').get().c;
  const lastLogs = db.prepare('SELECT action, source, summary_json, created_at FROM sync_logs ORDER BY id DESC LIMIT 5').all();
  db.close();

  console.log(
    JSON.stringify(
      {
        dbPath: DB_PATH,
        photographers: total,
        byBoard: Object.fromEntries(byBoard.map((r) => [r.board, r.c])),
        reviews,
        socialLinks: socials,
        mediaAssets: media,
        recentSyncLogs: lastLogs,
      },
      null,
      2
    )
  );
}

function cmdSyncGithub() {
  console.log('→ Pulling latest approved community submissions from GitHub...');
  execSync('git pull --rebase origin main', { cwd: ROOT, stdio: 'inherit' });
  cmdImportJson();
  cmdExportExcel(DEFAULT_EXPORT_XLSX);
  cmdStats();
}

const [, , cmd, arg1] = process.argv;
switch (cmd) {
  case 'init': {
    const db = openDB();
    db.close();
    console.log(`✓ SQLite initialized at ${DB_PATH}`);
    break;
  }
  case 'import-json':
    cmdImportJson();
    break;
  case 'import-excel':
    cmdImportExcel(arg1);
    break;
  case 'export-excel':
    cmdExportExcel(arg1 || DEFAULT_EXPORT_XLSX);
    break;
  case 'sync-github':
    cmdSyncGithub();
    break;
  case 'stats':
    cmdStats();
    break;
  default:
    console.log('Usage: node scripts/db-cli.mjs <init|import-json|import-excel|export-excel|sync-github|stats>');
    process.exit(1);
}
