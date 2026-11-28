import type { Photographer, RawBoardDataset, RawSheetRow } from '../types';
import { buildPhotographersFromRaw, normalizeUploadedRows } from './parser';

export interface ImportResult {
  dataset: RawBoardDataset;
  photographers: Photographer[];
  stats: {
    sheetsParsed: string[];
    redRowCount: number;
    blackRowCount: number;
    mergedCount: number;
    conflictCount: number;
  };
}

export async function importWorkbookFile(file: File): Promise<ImportResult> {
  const ext = file.name.split('.').pop()?.toLowerCase();

  if (ext === 'json') {
    const text = await file.text();
    const parsed = JSON.parse(text) as RawBoardDataset;
    if (!Array.isArray(parsed.redRows) && !Array.isArray(parsed.blackRows)) {
      throw new Error('JSON 文件格式不匹配，需要包含 redRows 或 blackRows 字段');
    }
    const dataset: RawBoardDataset = {
      title: parsed.title || file.name,
      sourceUrl: parsed.sourceUrl || '',
      updatedAt: new Date().toLocaleString('zh-CN'),
      redHasRegionColumn: parsed.redHasRegionColumn,
      redRows: parsed.redRows || [],
      blackRows: parsed.blackRows || [],
    };
    const photographers = buildPhotographersFromRaw(dataset);
    return {
      dataset,
      photographers,
      stats: {
        sheetsParsed: ['JSON 导入'],
        redRowCount: dataset.redRows.length,
        blackRowCount: dataset.blackRows.length,
        mergedCount: photographers.length,
        conflictCount: photographers.filter((p) => p.board === 'both').length,
      },
    };
  }

  // Lazy-load SheetJS (~425KB) only when user actually imports an Excel/CSV file
  const XLSX = await import('xlsx');
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });

  const redRows: RawSheetRow[] = [];
  const blackRows: RawSheetRow[] = [];
  const sheetsParsed: string[] = [];

  for (const name of workbook.SheetNames) {
    const sheet = workbook.Sheets[name];
    if (!sheet) continue;
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: '',
      blankrows: false,
    });
    if (matrix.length === 0) continue;

    const firstRowStr = (matrix[0] || []).map((v) => String(v ?? '')).join('|');
    if (firstRowStr.includes('榜单归属') && firstRowStr.includes('小红书号')) {
      sheetsParsed.push(`${name} (结构化表)`);
      for (let i = 1; i < matrix.length; i++) {
        const r = matrix[i].map((v) => String(v ?? '').trim());
        const [pgName, boardStr, region, price, xhs, dy, redText, blackText] = r;
        if (!pgName) continue;
        if (boardStr.includes('红') || redText) {
          redRows.push({
            row: i + 1,
            cells: [pgName, region || '', xhs || '', dy || '', price || '', redText || ''],
          });
        }
        if (boardStr.includes('黑') || blackText) {
          blackRows.push({
            row: i + 1,
            cells: [pgName, region || '', price || '', blackText || ''],
          });
        }
      }
      continue;
    }

    const { boardHint, rows } = normalizeUploadedRows(name, matrix);
    sheetsParsed.push(`${name} (${boardHint === 'red' ? '红榜' : '黑榜'})`);
    if (boardHint === 'red') redRows.push(...rows);
    else blackRows.push(...rows);
  }

  if (redRows.length === 0 && blackRows.length === 0) {
    throw new Error('未能从表格中识别出有效数据行，请确认上传的是腾讯文档导出的 Excel 或 CSV 文件');
  }

  const dataset: RawBoardDataset = {
    title: file.name.replace(/\.(xlsx|xls|csv)$/i, ''),
    sourceUrl: 'https://docs.qq.com/sheet/DUUxESGNRQWxnaGFQ?tab=000001',
    updatedAt: new Date().toLocaleString('zh-CN'),
    redRows,
    blackRows,
  };

  const photographers = buildPhotographersFromRaw(dataset);
  return {
    dataset,
    photographers,
    stats: {
      sheetsParsed,
      redRowCount: redRows.length,
      blackRowCount: blackRows.length,
      mergedCount: photographers.length,
      conflictCount: photographers.filter((p) => p.board === 'both').length,
    },
  };
}

export async function exportCleanedExcel(
  photographers: Photographer[],
  filename = '次元摄榜-清洗版.xlsx'
): Promise<void> {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();

  const summaryRows = photographers.map((p) => ({
    摄影名字: p.name,
    榜单归属: p.board === 'both' ? '红黑双榜(争议)' : p.board === 'red' ? '红榜' : '黑榜',
    地区IP: p.regions.join(' / '),
    参考价格: p.priceDisplay,
    小红书号: p.socials.filter((s) => s.platform === 'xhs').map((s) => s.value).join(', '),
    抖音号: p.socials.filter((s) => s.platform === 'dy').map((s) => s.value).join(', '),
    其他联系: p.socials
      .filter((s) => s.platform !== 'xhs' && s.platform !== 'dy')
      .map((s) => `${s.platform}:${s.value}`)
      .join(', '),
    红榜测评: p.redComments.map((c) => c.text).join('\n---\n'),
    黑榜瓜条: p.blackComments.map((c) => c.text).join('\n---\n'),
    证据链接: p.evidenceLinks.map((l) => l.url).join('\n'),
    标签: [...p.redTags, ...p.blackTags].join('、'),
  }));

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), '次元摄榜汇总');

  const redOnly = photographers
    .filter((p) => p.board === 'red' || p.board === 'both')
    .map((p) => ({
      摄影名字: p.name,
      地区IP: p.regions.join(' / '),
      价格: p.priceDisplay,
      小红书号: p.socials.filter((s) => s.platform === 'xhs').map((s) => s.value).join(', '),
      抖音号: p.socials.filter((s) => s.platform === 'dy').map((s) => s.value).join(', '),
      标签: p.redTags.join('、'),
      拍完测评: p.redComments.map((c) => c.text).join('\n---\n'),
    }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(redOnly), '红榜');

  const blackOnly = photographers
    .filter((p) => p.board === 'black' || p.board === 'both')
    .map((p) => ({
      摄影名字: p.name,
      地区IP: p.regions.join(' / '),
      价格: p.priceDisplay,
      避雷标签: p.blackTags.join('、'),
      瓜条详情: p.blackComments.map((c) => c.text).join('\n---\n'),
      证据链接: p.evidenceLinks.map((l) => l.url).join('\n'),
    }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(blackOnly), '黑榜');

  XLSX.writeFile(wb, filename);
}

export function exportJsonBackup(dataset: RawBoardDataset, filename = '次元摄榜-数据包.json'): void {
  const blob = new Blob([JSON.stringify(dataset, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
