import {
  X,
  Upload,
  FileSpreadsheet,
  Download,
  RotateCcw,
  ExternalLink,
  PlusCircle,
  CheckCircle2,
  AlertCircle,
  Smartphone,
  Camera,
  ImagePlus,
  Github,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type {
  EvidencePhoto,
  EvidencePhotoKind,
  Photographer,
  ProfileLink,
  RawBoardDataset,
} from '../types';
import {
  exportCleanedExcel,
  exportJsonBackup,
  importWorkbookFile,
  type ImportResult,
} from '../utils/excel';
import {
  compressImageFile,
  detectProfilePlatform,
  PROFILE_PLATFORM_LABELS,
} from '../utils/media';
import { buildGitHubSubmissionUrl, GITHUB_REPO_URL } from '../utils/github';
import { submitAnonymously } from '../utils/submitRelay';

export interface NewPhotographerPayload {
  name: string;
  board: 'red' | 'black';
  region: string;
  price: string;
  xhs: string;
  dy: string;
  comment: string;
  avatar?: string;
  profileLinks: ProfileLink[];
  photos: EvidencePhoto[];
}

interface DataHubModalProps {
  open: boolean;
  initialTab: 'import' | 'submit';
  dataset: RawBoardDataset;
  photographers: Photographer[];
  onClose: () => void;
  onImported: (result: ImportResult) => void;
  onResetDefault: () => void;
  onCreatePhotographer: (payload: NewPhotographerPayload) => void;
  onToast: (msg: string, tone?: 'success' | 'info' | 'warning') => void;
}

export function DataHubModal({
  open,
  initialTab,
  dataset,
  photographers,
  onClose,
  onImported,
  onResetDefault,
  onCreatePhotographer,
  onToast,
}: DataHubModalProps) {
  const [tab, setTab] = useState<'import' | 'submit'>(initialTab);
  const [dragging, setDragging] = useState(false);

  const [statusMsg, setStatusMsg] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const profileShotRef = useRef<HTMLInputElement>(null);
  const workPhotoRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [board, setBoard] = useState<'red' | 'black'>('black');
  const [region, setRegion] = useState('');
  const [price, setPrice] = useState('');
  const [xhs, setXhs] = useState('');
  const [dy, setDy] = useState('');
  const [profileUrlsText, setProfileUrlsText] = useState('');
  const [comment, setComment] = useState('');
  const [avatarPreview, setAvatarPreview] = useState<string | undefined>(undefined);
  const [uploadedPhotos, setUploadedPhotos] = useState<EvidencePhoto[]>([]);
  const [submittingCloud, setSubmittingCloud] = useState(false);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setStatusMsg(null);
    }
  }, [open, initialTab]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setStatusMsg(null);
    try {
      const result = await importWorkbookFile(file);
      onImported(result);
      setStatusMsg({
        type: 'ok',
        text: `解析成功！识别页签：${result.stats.sheetsParsed.join('、')}，合并去重后共 ${result.stats.mergedCount} 位摄影（含 ${result.stats.conflictCount} 位红黑双榜争议）。`,
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : '表格解析失败，请检查文件格式',
      });
    }
  };

  const handlePickAvatar = async (file: File | undefined) => {
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, { maxDim: 240, quality: 0.8 });
      setAvatarPreview(dataUrl);
    } catch {
      onToast('头像压缩失败，请更换图片', 'warning');
    }
  };

  const handlePickPhotos = async (files: FileList | null, kind: EvidencePhotoKind) => {
    if (!files || files.length === 0) return;
    const next: EvidencePhoto[] = [];
    for (const f of Array.from(files).slice(0, 6)) {
      try {
        const src = await compressImageFile(f, { maxDim: 1280, quality: 0.76 });
        next.push({
          id: `up-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind,
          src,
          createdAt: new Date().toISOString(),
        });
      } catch {
        // skip
      }
    }
    if (next.length > 0) {
      setUploadedPhotos((prev) => [...next, ...prev]);
    }
  };

  const parseProfileLinks = (): ProfileLink[] => {
    return profileUrlsText
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((raw, idx) => {
        const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
        const platform = detectProfilePlatform(url);
        return {
          id: `new-pl-${Date.now()}-${idx}`,
          platform,
          label: PROFILE_PLATFORM_LABELS[platform],
          url,
          createdAt: new Date().toISOString(),
        };
      });
  };

  const resetForm = () => {
    setName('');
    setRegion('');
    setPrice('');
    setXhs('');
    setDy('');
    setProfileUrlsText('');
    setComment('');
    setAvatarPreview(undefined);
    setUploadedPhotos([]);
  };

  const handleSubmitNew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !comment.trim() || submittingCloud) return;
    const links = parseProfileLinks();
    setSubmittingCloud(true);

    // 1. Immediately save to local board so user sees it right away
    onCreatePhotographer({
      name: name.trim(),
      board,
      region: region.trim(),
      price: price.trim(),
      xhs: xhs.trim(),
      dy: dy.trim(),
      comment: comment.trim(),
      avatar: avatarPreview,
      profileLinks: links,
      photos: uploadedPhotos,
    });

    // 2. Also submit anonymously (no GitHub account required) to /api/submit cloud relay if enabled
    const res = await submitAnonymously({
      name: name.trim(),
      board,
      region: region.trim(),
      price: price.trim(),
      xhs: xhs.trim(),
      dy: dy.trim(),
      profileUrls: links.map((l) => l.url),
      comment: comment.trim(),
      avatar: avatarPreview,
      photos: uploadedPhotos,
    });

    setSubmittingCloud(false);
    onToast(res.message, res.mode === 'cloud' ? 'success' : 'info');
    resetForm();
    onClose();
  };

  const handleOpenGitHubIssue = () => {
    if (!name.trim()) {
      onToast('请先填写摄影师名字 / CN', 'warning');
      return;
    }
    const links = parseProfileLinks().map((l) => `${l.label}: ${l.url}`);
    const { url, markdown } = buildGitHubSubmissionUrl({
      name: name.trim(),
      board,
      region: region.trim(),
      price: price.trim(),
      profileUrls: links,
      comment: comment.trim(),
      hasLocalImages: Boolean(avatarPreview || uploadedPhotos.length > 0),
    });
    navigator.clipboard?.writeText(markdown).catch(() => {});
    window.open(url, '_blank', 'noopener,noreferrer');
    onToast('已打开 GitHub 投稿页并复制模板，可直接拖入截图提交');
  };

  const conflictCount = photographers.filter((p) => p.board === 'both').length;
  const linkCount = photographers.reduce(
    (sum, p) => sum + p.evidenceLinks.length,
    0
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="datahub-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/42 dark:bg-black/65 sm:backdrop-blur-sm p-0 sm:p-5"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 32, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="liquid-sheet w-full max-w-2xl max-h-[90dvh] flex flex-col rounded-t-[34px] sm:rounded-[32px] overflow-hidden"
          >
            <div className="sm:hidden flex justify-center pt-2.5 pb-1">
              <div className="h-1.5 w-11 rounded-full bg-zinc-400/45 dark:bg-white/25" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between border-b border-zinc-900/[0.07] dark:border-white/[0.08] px-5 py-4">
              <div className="inline-flex items-center rounded-full bg-zinc-900/[0.06] dark:bg-white/[0.08] p-1">
                <button
                  type="button"
                  onClick={() => setTab('submit')}
                  className={`relative rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition ${
                    tab === 'submit'
                      ? 'text-white'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {tab === 'submit' && (
                    <motion.span
                      layoutId="dataHubTabPill"
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-rose-500 shadow-xs"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <PlusCircle className="h-3.5 w-3.5" />
                    避雷 / 种草投稿
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('import')}
                  className={`relative rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition ${
                    tab === 'import'
                      ? 'text-zinc-950 dark:text-white'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {tab === 'import' && (
                    <motion.span
                      layoutId="dataHubTabPill"
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-white dark:bg-white/16 shadow-xs"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    Excel 数据中心
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-900/[0.06] dark:bg-white/[0.1] text-zinc-500 dark:text-zinc-300"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 pb-safe">
              {tab === 'import' ? (
                <>
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragging(false);
                      handleFile(e.dataTransfer.files[0]);
                    }}
                    onClick={() => fileRef.current?.click()}
                    className={`cursor-pointer rounded-[24px] border-2 border-dashed p-6 text-center transition ${
                      dragging
                        ? 'border-rose-500 bg-rose-500/10'
                        : 'border-zinc-400/40 dark:border-white/15 hover:border-rose-400/60 bg-white/50 dark:bg-white/[0.04]'
                    }`}
                  >
                    <input
                      ref={fileRef}
                      type="file"
                      accept=".xlsx,.xls,.csv,.json"
                      className="hidden"
                      onChange={(e) => handleFile(e.target.files?.[0])}
                    />
                    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-zinc-900/[0.06] dark:bg-white/[0.1] text-zinc-600 dark:text-zinc-200">
                      <Upload className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-bold text-zinc-900 dark:text-white">
                      点击选择或拖入 Excel (.xlsx / .csv / .json)
                    </p>
                    <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
                      按需加载解析引擎（不占首页首屏流量），自动清洗合并红黑分页并标注双榜争议。
                    </p>
                  </div>

                  {statusMsg && (
                    <div
                      className={`flex items-start gap-2 rounded-2xl p-3.5 text-xs font-medium ${
                        statusMsg.type === 'ok'
                          ? 'bg-emerald-500/12 text-emerald-800 dark:text-emerald-200 border border-emerald-500/25'
                          : 'bg-rose-500/12 text-rose-700 dark:text-rose-200 border border-rose-500/25'
                      }`}
                    >
                      {statusMsg.type === 'ok' ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      )}
                      <span>{statusMsg.text}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="liquid-inset rounded-[20px] p-3.5">
                      <div className="text-[11px] text-zinc-400">去重摄影师</div>
                      <div className="mt-1 text-xl font-bold">{photographers.length}</div>
                    </div>
                    <div className="liquid-inset rounded-[20px] p-3.5">
                      <div className="text-[11px] text-zinc-400">红黑争议</div>
                      <div className="mt-1 text-xl font-bold text-violet-600 dark:text-violet-300">
                        {conflictCount}
                      </div>
                    </div>
                    <div className="liquid-inset rounded-[20px] p-3.5">
                      <div className="text-[11px] text-zinc-400">证据链提取</div>
                      <div className="mt-1 text-xl font-bold text-amber-600 dark:text-amber-300">
                        {linkCount}
                      </div>
                    </div>
                    <div className="liquid-inset rounded-[20px] p-3.5">
                      <div className="text-[11px] text-zinc-400">原始表格行</div>
                      <div className="mt-1 text-xl font-bold">
                        {dataset.redRows.length + dataset.blackRows.length}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void exportCleanedExcel(photographers)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-zinc-900 dark:bg-white px-4.5 py-2.5 text-xs font-semibold text-white dark:text-zinc-900 shadow-sm hover:opacity-90 transition active:scale-95"
                      >
                        <Download className="h-3.5 w-3.5" />
                        导出清洗版 Excel (.xlsx)
                      </button>
                      <button
                        type="button"
                        onClick={() => exportJsonBackup(dataset)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/70 dark:border-white/12 bg-white/60 dark:bg-white/[0.06] px-4 py-2.5 text-xs font-semibold text-zinc-700 dark:text-zinc-200 transition active:scale-95"
                      >
                        <Download className="h-3.5 w-3.5" />
                        导出 JSON
                      </button>
                      <button
                        type="button"
                        onClick={onResetDefault}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/70 dark:border-white/12 bg-white/60 dark:bg-white/[0.06] px-4 py-2.5 text-xs font-semibold text-zinc-500 hover:text-rose-500 transition active:scale-95"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        恢复内置最新数据
                      </button>
                    </div>

                    <div className="liquid-inset rounded-[20px] p-4 text-xs text-zinc-600 dark:text-zinc-400 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-zinc-800 dark:text-zinc-200 truncate">
                          数据源：{dataset.title}（{dataset.updatedAt}）
                        </span>
                        <a
                          href={GITHUB_REPO_URL}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex shrink-0 items-center gap-1 text-rose-600 dark:text-rose-300 font-semibold hover:underline"
                        >
                          <Github className="h-3.5 w-3.5" />
                          GitHub 开源仓库
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                      <p className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                        <Smartphone className="h-3.5 w-3.5 shrink-0" />
                        基于 PolyForm Noncommercial 1.0.0 + CC BY-NC-SA 4.0 协议开源，严禁任何商业变现。
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <form onSubmit={handleSubmitNew} className="space-y-4">
                  {/* Avatar + Basic Identity */}
                  <div className="flex items-center gap-3.5">
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        void handlePickAvatar(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      className="flex h-16 w-16 shrink-0 flex-col items-center justify-center overflow-hidden rounded-[22px] border border-dashed border-zinc-400/50 dark:border-white/20 bg-white/70 dark:bg-white/[0.06] text-zinc-500 hover:border-rose-400 transition"
                    >
                      {avatarPreview ? (
                        <img
                          src={avatarPreview}
                          alt="头像预览"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <>
                          <Camera className="h-5 w-5" />
                          <span className="mt-0.5 text-[10px]">传头像</span>
                        </>
                      )}
                    </button>

                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                          摄影名字 / CN *
                        </label>
                        <input
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="如：红桑 / 银樂"
                          className="w-full rounded-2xl border border-white/70 dark:border-white/12 bg-white/75 dark:bg-black/25 px-3 py-2 text-sm focus:border-rose-400/60 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                          归属榜单 *
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => setBoard('black')}
                            className={`rounded-2xl py-2 text-xs font-bold border transition ${
                              board === 'black'
                                ? 'bg-zinc-900 text-amber-300 border-zinc-700'
                                : 'border-white/70 dark:border-white/12 bg-white/50 dark:bg-white/[0.05] text-zinc-600 dark:text-zinc-300'
                            }`}
                          >
                            ⚠️ 黑榜避雷
                          </button>
                          <button
                            type="button"
                            onClick={() => setBoard('red')}
                            className={`rounded-2xl py-2 text-xs font-bold border transition ${
                              board === 'red'
                                ? 'bg-rose-500 text-white border-rose-400'
                                : 'border-white/70 dark:border-white/12 bg-white/50 dark:bg-white/[0.05] text-zinc-600 dark:text-zinc-300'
                            }`}
                          >
                            ✨ 红榜种草
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                        常驻地区 / IP
                      </label>
                      <input
                        value={region}
                        onChange={(e) => setRegion(e.target.value)}
                        placeholder="上海 / 杭州 / 成都"
                        className="w-full rounded-2xl border border-white/70 dark:border-white/12 bg-white/75 dark:bg-black/25 px-3 py-2 text-xs focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                        参考价格
                      </label>
                      <input
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        placeholder="单人400 / 场照80 / 互勉"
                        className="w-full rounded-2xl border border-white/70 dark:border-white/12 bg-white/75 dark:bg-black/25 px-3 py-2 text-xs focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                        小红书号
                      </label>
                      <input
                        value={xhs}
                        onChange={(e) => setXhs(e.target.value)}
                        placeholder="选填"
                        className="w-full rounded-2xl border border-white/70 dark:border-white/12 bg-white/75 dark:bg-black/25 px-3 py-2 text-xs focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                        抖音 / 微信 / QQ
                      </label>
                      <input
                        value={dy}
                        onChange={(e) => setDy(e.target.value)}
                        placeholder="v:xxxx 或抖音号"
                        className="w-full rounded-2xl border border-white/70 dark:border-white/12 bg-white/75 dark:bg-black/25 px-3 py-2 text-xs focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                      各平台主页链接（每行一条，支持小红书 / 抖音 / 微博 / B站 / LOFTER）
                    </label>
                    <textarea
                      rows={2}
                      value={profileUrlsText}
                      onChange={(e) => setProfileUrlsText(e.target.value)}
                      placeholder={"https://www.xiaohongshu.com/user/profile/...\nhttps://www.douyin.com/user/..."}
                      className="w-full rounded-2xl border border-white/70 dark:border-white/12 bg-white/75 dark:bg-black/25 px-3 py-2 text-xs font-mono focus:outline-none"
                    />
                  </div>

                  {/* Screenshots & Fail Works Upload */}
                  <div className="liquid-inset rounded-2xl p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                        上传主页截图 / 翻车作品图 / 实拍例图 ({uploadedPhotos.length})
                      </span>
                      <div className="flex items-center gap-1.5">
                        <input
                          ref={profileShotRef}
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={(e) => {
                            void handlePickPhotos(e.target.files, 'profile');
                            e.target.value = '';
                          }}
                        />
                        <input
                          ref={workPhotoRef}
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={(e) => {
                            void handlePickPhotos(
                              e.target.files,
                              board === 'black' ? 'fail' : 'showcase'
                            );
                            e.target.value = '';
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => profileShotRef.current?.click()}
                          className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-700 dark:text-sky-300"
                        >
                          <ImagePlus className="h-3 w-3" />
                          主页截图
                        </button>
                        <button
                          type="button"
                          onClick={() => workPhotoRef.current?.click()}
                          className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300"
                        >
                          <ImagePlus className="h-3 w-3" />
                          {board === 'black' ? '翻车作品图' : '实拍例图'}
                        </button>
                      </div>
                    </div>

                    {uploadedPhotos.length > 0 && (
                      <div className="flex gap-2 overflow-x-auto pb-1">
                        {uploadedPhotos.map((ph) => (
                          <div
                            key={ph.id}
                            className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-white/60 dark:border-white/15"
                          >
                            <img src={ph.src} alt="" className="h-full w-full object-cover" />
                            <button
                              type="button"
                              onClick={() =>
                                setUploadedPhotos((prev) =>
                                  prev.filter((x) => x.id !== ph.id)
                                )
                              }
                              className="absolute top-0.5 right-0.5 rounded-full bg-black/70 p-0.5 text-white"
                            >
                              <Trash2 className="h-2.5 w-2.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                      拍完测评 / 避雷详情 *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="客观描述拍摄体验、返图效率、沟通态度或翻车经过..."
                      className="w-full rounded-2xl border border-white/70 dark:border-white/12 bg-white/75 dark:bg-black/25 px-3 py-2 text-xs focus:border-rose-400/60 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-2">
                    <button
                      type="submit"
                      disabled={submittingCloud}
                      className="w-full rounded-full bg-zinc-900 dark:bg-white py-3 text-sm font-bold text-white dark:text-zinc-900 shadow-sm hover:opacity-90 disabled:opacity-50 transition active:scale-[0.98]"
                    >
                      {submittingCloud ? '正在提交投稿...' : '免登录直接提交投稿（无需 GitHub 账号）'}
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenGitHubIssue}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-zinc-200 dark:border-white/12 bg-zinc-100/80 dark:bg-white/[0.06] py-2 text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 transition"
                    >
                      <Github className="h-3.5 w-3.5" />
                      有 GitHub 账号？也可以直接发 Issue
                    </button>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
