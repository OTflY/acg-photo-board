import {
  X,
  ExternalLink,
  Bookmark,
  Scale,
  Share2,
  Sparkles,
  ShieldAlert,
  AlertCircle,
  Send,
  Filter,
  Coins,
  FileSpreadsheet,
  StickyNote,
  Camera,
  Globe,
  Plus,
  ImagePlus,
  Trash2,
  Github,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type {
  EvidencePhoto,
  EvidencePhotoKind,
  Photographer,
  PhotographerMedia,
  ProfileLink,
  ReviewComment,
  UserNote,
} from '../types';
import {
  compressImageFile,
  detectProfilePlatform,
  PROFILE_PLATFORM_LABELS,
} from '../utils/media';
import { buildGitHubSubmissionUrl } from '../utils/github';
import { BoardBadge, RegionChips, SocialCopyPill } from './BadgeHelpers';

interface DetailDrawerProps {
  photographer: Photographer | null;
  media?: PhotographerMedia;
  note?: UserNote;
  isCompared: boolean;
  onClose: () => void;
  onUpdateNote: (photographerId: string, status: UserNote['status'], memo: string) => void;
  onUpdateMedia: (photographerId: string, next: PhotographerMedia) => void;
  onOpenLightbox: (photos: EvidencePhoto[], index: number) => void;
  onToggleCompare: (id: string) => void;
  onAddComment: (photographerId: string, board: 'red' | 'black', text: string) => void;
  onCopied: (label: string, val: string) => void;
  onToast: (msg: string, tone?: 'success' | 'info' | 'warning') => void;
}

const PHOTO_KIND_META: Record<
  EvidencePhotoKind,
  { label: string; short: string; badgeClass: string }
> = {
  profile: {
    label: '平台主页截图',
    short: '主页截图',
    badgeClass: 'bg-sky-500/85 text-white',
  },
  fail: {
    label: '翻车作品 / 避雷图',
    short: '翻车作品',
    badgeClass: 'bg-zinc-950/85 text-amber-300',
  },
  showcase: {
    label: '红榜实拍例图',
    short: '实拍例图',
    badgeClass: 'bg-rose-500/85 text-white',
  },
  chat: {
    label: '聊天 / 证据截图',
    short: '聊天证据',
    badgeClass: 'bg-violet-600/85 text-white',
  },
};

export function DetailDrawer({
  photographer,
  media,
  note,
  isCompared,
  onClose,
  onUpdateNote,
  onUpdateMedia,
  onOpenLightbox,
  onToggleCompare,
  onAddComment,
  onCopied,
  onToast,
}: DetailDrawerProps) {
  const [activeTab, setActiveTab] = useState<'all' | 'red' | 'black'>('all');
  const [photoFilter, setPhotoFilter] = useState<'all' | EvidencePhotoKind>('all');
  const [hideBanter, setHideBanter] = useState(false);
  const [draftBoard, setDraftBoard] = useState<'red' | 'black'>('red');
  const [draftText, setDraftText] = useState('');
  const [memoDraft, setMemoDraft] = useState('');

  // Profile link composer
  const [addingLink, setAddingLink] = useState(false);
  const [linkUrlDraft, setLinkUrlDraft] = useState('');
  const [linkLabelDraft, setLinkLabelDraft] = useState('');

  // Photo upload controls
  const [uploadKind, setUploadKind] = useState<EvidencePhotoKind>('fail');
  const [uploadCaption, setUploadCaption] = useState('');
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!photographer) return;
    setActiveTab('all');
    setPhotoFilter('all');
    setDraftBoard(photographer.board === 'black' ? 'black' : 'red');
    setUploadKind(photographer.board === 'red' ? 'showcase' : 'fail');
    setDraftText('');
    setMemoDraft(note?.memo || '');
    setAddingLink(false);
    setLinkUrlDraft('');
    setLinkLabelDraft('');
    setUploadCaption('');
  }, [photographer?.id]);

  useEffect(() => {
    if (!photographer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [photographer, onClose]);

  const status = note?.status || 'none';
  const currentMedia: PhotographerMedia = media || {
    profileLinks: [],
    photos: [],
  };

  const filterComments = (list: ReviewComment[]) =>
    hideBanter ? list.filter((c) => !c.isBanter) : list;

  const redList = photographer ? filterComments(photographer.redComments) : [];
  const blackList = photographer ? filterComments(photographer.blackComments) : [];
  const banterCount = photographer
    ? photographer.redComments.filter((c) => c.isBanter).length +
      photographer.blackComments.filter((c) => c.isBanter).length
    : 0;

  const visiblePhotos =
    photoFilter === 'all'
      ? currentMedia.photos
      : currentMedia.photos.filter((p) => p.kind === photoFilter);

  const handleAvatarUpload = async (file: File | undefined) => {
    if (!file || !photographer) return;
    try {
      const compressed = await compressImageFile(file, { maxDim: 240, quality: 0.8 });
      onUpdateMedia(photographer.id, {
        ...currentMedia,
        avatar: compressed,
        updatedAt: new Date().toISOString(),
      });
      onToast('头像已压缩保存（点击「同步至 GitHub」可公开投稿）');
    } catch {
      onToast('头像读取失败，请更换图片格式', 'warning');
    }
  };

  const handleAddProfileLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!photographer) return;
    let url = linkUrlDraft.trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
    const platform = detectProfilePlatform(url);
    const nextLink: ProfileLink = {
      id: `pl-${Date.now()}`,
      platform,
      label: linkLabelDraft.trim() || PROFILE_PLATFORM_LABELS[platform],
      url,
      createdAt: new Date().toISOString(),
    };
    onUpdateMedia(photographer.id, {
      ...currentMedia,
      profileLinks: [nextLink, ...currentMedia.profileLinks],
      updatedAt: new Date().toISOString(),
    });
    setLinkUrlDraft('');
    setLinkLabelDraft('');
    setAddingLink(false);
    onToast('已添加平台主页直达链接');
  };

  const handleRemoveProfileLink = (linkId: string) => {
    if (!photographer) return;
    onUpdateMedia(photographer.id, {
      ...currentMedia,
      profileLinks: currentMedia.profileLinks.filter((l) => l.id !== linkId),
      updatedAt: new Date().toISOString(),
    });
  };

  const handlePhotosUpload = async (files: FileList | null) => {
    if (!files || files.length === 0 || !photographer) return;
    const added: EvidencePhoto[] = [];
    for (const file of Array.from(files).slice(0, 6)) {
      try {
        const src = await compressImageFile(file, { maxDim: 1280, quality: 0.76 });
        added.push({
          id: `ph-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind: uploadKind,
          src,
          caption: uploadCaption.trim() || undefined,
          createdAt: new Date().toISOString(),
        });
      } catch {
        // skip corrupted image
      }
    }
    if (added.length > 0) {
      onUpdateMedia(photographer.id, {
        ...currentMedia,
        photos: [...added, ...currentMedia.photos],
        updatedAt: new Date().toISOString(),
      });
      setUploadCaption('');
      onToast(`已上传并压缩 ${added.length} 张图片`);
    }
  };

  const handleRemovePhoto = (photoId: string) => {
    if (!photographer) return;
    onUpdateMedia(photographer.id, {
      ...currentMedia,
      photos: currentMedia.photos.filter((p) => p.id !== photoId),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSubmitToGitHub = () => {
    if (!photographer) return;
    const { url, markdown } = buildGitHubSubmissionUrl({
      name: photographer.name,
      board: photographer.board,
      region: photographer.regions.join(' / '),
      price: photographer.priceDisplay,
      profileUrls: currentMedia.profileLinks.map((l) => `${l.label || l.platform}: ${l.url}`),
      comment: draftText.trim() || photographer.summaryBlack || photographer.summaryRed,
      hasLocalImages: Boolean(currentMedia.avatar || currentMedia.photos.length > 0),
    });
    navigator.clipboard?.writeText(markdown).catch(() => {});
    window.open(url, '_blank', 'noopener,noreferrer');
    onToast('已打开 GitHub 投稿页并复制模板，可直接拖入截图提交');
  };

  const handleShareText = () => {
    if (!photographer) return;
    const lines = [
      `【次元摄榜】${photographer.name} (${
        photographer.board === 'both'
          ? '红黑争议'
          : photographer.board === 'red'
            ? '红榜推荐'
            : '黑榜避雷'
      })`,
      photographer.regions.length > 0 ? `地区：${photographer.regions.join(' / ')}` : '',
      `价格：${photographer.priceDisplay}`,
      ...photographer.socials.map((s) => `${s.platform.toUpperCase()}：${s.value}`),
      ...currentMedia.profileLinks.map((l) => `${l.label || '主页'}：${l.url}`),
      photographer.summaryRed ? `红榜摘要：${photographer.summaryRed}` : '',
      photographer.summaryBlack ? `黑榜摘要：${photographer.summaryBlack}` : '',
    ].filter(Boolean);
    navigator.clipboard?.writeText(lines.join('\n')).catch(() => {});
    onToast('已复制摄影资料卡片文本');
  };

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!photographer) return;
    const trimmed = draftText.trim();
    if (!trimmed) return;
    onAddComment(photographer.id, draftBoard, trimmed);
    setDraftText('');
  };

  return (
    <AnimatePresence>
      {photographer && (
        <motion.div
          key="detail-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-black/42 dark:bg-black/65 sm:backdrop-blur-sm sm:p-4"
          onClick={onClose}
        >
          <motion.div
            key={photographer.id}
            initial={{ opacity: 0, y: 40, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 380, damping: 34, mass: 0.85 }}
            onClick={(e) => e.stopPropagation()}
            className="liquid-sheet relative flex h-[92dvh] sm:h-full w-full sm:max-w-[630px] flex-col rounded-t-[34px] sm:rounded-[32px] overflow-hidden"
          >
            {/* Mobile iOS grabber pill */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-1">
              <div className="h-1.5 w-11 rounded-full bg-zinc-400/45 dark:bg-white/25" />
            </div>

            {/* Frosted Window Header */}
            <div className="shrink-0 border-b border-zinc-900/[0.07] dark:border-white/[0.08] bg-white/45 dark:bg-white/[0.03] px-5 sm:px-6 py-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  {/* Clickable Avatar Uploader */}
                  <div className="relative shrink-0">
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        handleAvatarUpload(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      title="点击上传或更换摄影师头像"
                      className="group relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-[20px] bg-gradient-to-br from-rose-500 to-violet-600 text-lg font-bold text-white shadow-md ring-2 ring-white/80 dark:ring-white/15"
                    >
                      {currentMedia.avatar ? (
                        <img
                          src={currentMedia.avatar}
                          alt={photographer.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        photographer.name.trim().slice(0, 1).toUpperCase()
                      )}
                      <span className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Camera className="h-4.5 w-4.5 text-white" />
                      </span>
                    </button>
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg sm:text-xl font-bold tracking-tight text-zinc-900 dark:text-white break-all">
                        {photographer.name}
                      </h2>
                      <BoardBadge board={photographer.board} />
                    </div>
                    {photographer.aliases.length > 0 && (
                      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                        别名：{photographer.aliases.join('、')}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <RegionChips regions={photographer.regions} />
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 dark:bg-amber-400/16 border border-amber-400/25 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-200">
                        <Coins className="h-3 w-3" />
                        {photographer.priceDisplay}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-900/[0.06] dark:bg-white/[0.1] text-zinc-500 dark:text-zinc-300 hover:bg-zinc-900/[0.12] dark:hover:bg-white/[0.18] transition"
                  aria-label="关闭预览窗口"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>

              {/* Action Capsule Row */}
              <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                {(
                  [
                    {
                      id: 'wishlist',
                      label: '想约种草',
                      active: 'bg-rose-500 text-white border-rose-400/50 shadow-xs',
                    },
                    {
                      id: 'avoid',
                      label: '避雷本',
                      active:
                        'bg-zinc-900 text-amber-300 border-zinc-700 dark:bg-amber-400 dark:text-zinc-950',
                    },
                    {
                      id: 'booked',
                      label: '已约过',
                      active: 'bg-emerald-500 text-white border-emerald-400/50 shadow-xs',
                    },
                  ] as const
                ).map((btn) => {
                  const isSelected = status === btn.id;
                  return (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() =>
                        onUpdateNote(
                          photographer.id,
                          isSelected ? 'none' : btn.id,
                          memoDraft
                        )
                      }
                      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
                        isSelected
                          ? btn.active
                          : 'border-white/70 dark:border-white/12 bg-white/65 dark:bg-white/[0.06] text-zinc-700 dark:text-zinc-200'
                      }`}
                    >
                      <Bookmark
                        className="h-3.5 w-3.5"
                        fill={isSelected ? 'currentColor' : 'none'}
                      />
                      {btn.label}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => onToggleCompare(photographer.id)}
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
                    isCompared
                      ? 'border-violet-400/60 bg-violet-600 text-white'
                      : 'border-white/70 dark:border-white/12 bg-white/65 dark:bg-white/[0.06] text-zinc-700 dark:text-zinc-200'
                  }`}
                >
                  <Scale className="h-3.5 w-3.5" />
                  {isCompared ? '已在对比' : '对比'}
                </button>

                <button
                  type="button"
                  onClick={handleShareText}
                  className="inline-flex items-center gap-1 rounded-full border border-white/70 dark:border-white/12 bg-white/65 dark:bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-200 transition active:scale-95"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  复制卡片
                </button>

                <button
                  type="button"
                  onClick={handleSubmitToGitHub}
                  className="inline-flex items-center gap-1 rounded-full bg-zinc-900 dark:bg-white px-3 py-1.5 text-xs font-semibold text-white dark:text-zinc-900 transition active:scale-95"
                  title="把补充的头像/主页链接/翻车图一键投稿到 GitHub 公开收录"
                >
                  <Github className="h-3.5 w-3.5" />
                  同步投稿
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-4 pb-safe">
              {/* Conflict / Debunked Callout */}
              {(photographer.board === 'both' || photographer.hasDebunkedNote) && (
                <div className="flex items-start gap-2.5 rounded-[22px] border border-violet-400/35 bg-violet-500/10 dark:bg-violet-500/15 p-3.5 text-xs text-violet-900 dark:text-violet-100">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-violet-600 dark:text-violet-300" />
                  <div className="space-y-0.5 leading-relaxed">
                    {photographer.board === 'both' && (
                      <p>
                        <strong>红黑双榜提示：</strong>该摄影在原表中同时出现在红榜与黑榜，建议结合双方评价、主页截图与证据图综合判断。
                      </p>
                    )}
                    {photographer.hasDebunkedNote && (
                      <p>
                        <strong>反转/澄清提示：</strong>评论中存在“已证伪”或“澄清贴”记录，请注意核实原始瓜条。
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Platform Homepage Links + Social IDs */}
              <div className="liquid-inset rounded-[22px] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-zinc-700 dark:text-zinc-200 flex items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5 text-sky-500" />
                    平台账号与主页直达链接
                  </h4>
                  <button
                    type="button"
                    onClick={() => setAddingLink((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-full bg-sky-500/12 px-2.5 py-1 text-[11px] font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-500/20 transition"
                  >
                    <Plus className="h-3 w-3" />
                    添加主页链接
                  </button>
                </div>

                {photographer.socials.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {photographer.socials.map((s, idx) => (
                      <SocialCopyPill
                        key={`${s.platform}-${s.value}-${idx}`}
                        social={s}
                        onCopied={onCopied}
                        large
                      />
                    ))}
                  </div>
                )}

                {currentMedia.profileLinks.length > 0 && (
                  <div className="space-y-1.5">
                    {currentMedia.profileLinks.map((pl) => (
                      <div
                        key={pl.id}
                        className="flex items-center justify-between gap-2 rounded-2xl bg-white/75 dark:bg-black/25 border border-white/70 dark:border-white/10 px-3 py-2 text-xs"
                      >
                        <a
                          href={pl.url}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-2 min-w-0 flex-1 hover:text-sky-600 dark:hover:text-sky-300 transition"
                        >
                          <span className="shrink-0 rounded-full bg-sky-500/12 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-300">
                            {pl.label || PROFILE_PLATFORM_LABELS[pl.platform]}
                          </span>
                          <span className="truncate font-mono text-[11px] text-zinc-600 dark:text-zinc-300">
                            {pl.url}
                          </span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                        </a>
                        <button
                          type="button"
                          onClick={() => handleRemoveProfileLink(pl.id)}
                          className="rounded-full p-1 text-zinc-400 hover:text-rose-500"
                          title="删除链接"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {photographer.socials.length === 0 &&
                  currentMedia.profileLinks.length === 0 &&
                  !addingLink && (
                    <p className="text-[11px] text-zinc-400">
                      暂未录入平台账号，点右上角可补充小红书 / 抖音 / 微博 / B站主页链接，防换 CN 找不到人。
                    </p>
                  )}

                {addingLink && (
                  <form onSubmit={handleAddProfileLink} className="space-y-2 pt-1">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={linkLabelDraft}
                        onChange={(e) => setLinkLabelDraft(e.target.value)}
                        placeholder="平台名称（留空自动识别）"
                        className="rounded-xl border border-white/70 dark:border-white/12 bg-white/80 dark:bg-black/30 px-3 py-2 text-xs focus:outline-none"
                      />
                      <input
                        required
                        type="url"
                        value={linkUrlDraft}
                        onChange={(e) => setLinkUrlDraft(e.target.value)}
                        placeholder="粘贴主页链接 https://www.xiaohongshu.com/user/..."
                        className="sm:col-span-2 rounded-xl border border-white/70 dark:border-white/12 bg-white/80 dark:bg-black/30 px-3 py-2 text-xs focus:border-sky-400 focus:outline-none"
                      />
                    </div>
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setAddingLink(false)}
                        className="rounded-full px-3 py-1 text-xs text-zinc-500"
                      >
                        取消
                      </button>
                      <button
                        type="submit"
                        className="rounded-full bg-sky-600 px-3.5 py-1 text-xs font-semibold text-white"
                      >
                        保存主页链接
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Photo Evidence Vault: Homepage Screenshots / Fail Works / Showcase / Chat */}
              <div className="liquid-inset rounded-[22px] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-zinc-700 dark:text-zinc-200 flex items-center gap-1.5">
                    <ImagePlus className="h-3.5 w-3.5 text-rose-500" />
                    主页截图 / 翻车作品 / 实拍图库 ({currentMedia.photos.length})
                  </h4>
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-full bg-zinc-900/[0.06] dark:bg-white/[0.08] px-2.5 py-1 text-[11px] font-semibold text-zinc-700 dark:text-zinc-200"
                  >
                    <Camera className="h-3 w-3" />
                    上传头像
                  </button>
                </div>

                {/* Upload Controls */}
                <div className="rounded-2xl bg-white/60 dark:bg-black/20 border border-dashed border-zinc-400/40 dark:border-white/15 p-3 space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'fail', label: '翻车作品图' },
                        { id: 'profile', label: '平台主页截图' },
                        { id: 'showcase', label: '红榜实拍图' },
                        { id: 'chat', label: '聊天/证据图' },
                      ] as const
                    ).map((k) => (
                      <button
                        key={k.id}
                        type="button"
                        onClick={() => setUploadKind(k.id)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                          uploadKind === k.id
                            ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900'
                            : 'bg-zinc-900/[0.05] dark:bg-white/[0.07] text-zinc-600 dark:text-zinc-300'
                        }`}
                      >
                        {k.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={uploadCaption}
                      onChange={(e) => setUploadCaption(e.target.value)}
                      placeholder="可选图注（如：2026.11小红书主页防换CN / 棚拍翻车原图）"
                      className="flex-1 rounded-xl border border-white/70 dark:border-white/12 bg-white/80 dark:bg-black/30 px-3 py-1.5 text-xs focus:outline-none"
                    />
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        handlePhotosUpload(e.target.files);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-rose-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-600 transition active:scale-95"
                    >
                      <ImagePlus className="h-3.5 w-3.5" />
                      选择图片上传
                    </button>
                  </div>
                </div>

                {/* Gallery Filter & Grid */}
                {currentMedia.photos.length > 0 && (
                  <>
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                      {(
                        [
                          { id: 'all', label: `全部 (${currentMedia.photos.length})` },
                          { id: 'fail', label: '翻车作品' },
                          { id: 'profile', label: '主页截图' },
                          { id: 'showcase', label: '实拍例图' },
                          { id: 'chat', label: '聊天证据' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setPhotoFilter(tab.id)}
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                            photoFilter === tab.id
                              ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900'
                              : 'bg-zinc-900/[0.05] dark:bg-white/[0.08] text-zinc-500 dark:text-zinc-400'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {visiblePhotos.map((ph, idx) => (
                        <div
                          key={ph.id}
                          className="group relative aspect-square overflow-hidden rounded-2xl border border-white/70 dark:border-white/12 bg-zinc-200/50 dark:bg-zinc-900 cursor-pointer"
                          onClick={() => onOpenLightbox(visiblePhotos, idx)}
                        >
                          <img
                            src={ph.src}
                            alt={ph.caption || PHOTO_KIND_META[ph.kind].label}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                          />
                          <span
                            className={`absolute top-1.5 left-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold backdrop-blur-md ${PHOTO_KIND_META[ph.kind].badgeClass}`}
                          >
                            {PHOTO_KIND_META[ph.kind].short}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemovePhoto(ph.id);
                            }}
                            className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white opacity-80 sm:opacity-0 group-hover:opacity-100 transition"
                            title="删除此图"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                          {ph.caption && (
                            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-2 py-1.5 text-[10px] text-white truncate">
                              {ph.caption}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* Extracted Evidence Links */}
              {photographer.evidenceLinks.length > 0 && (
                <div className="rounded-[22px] border border-amber-400/35 bg-amber-500/10 dark:bg-amber-400/10 p-4 space-y-2">
                  <h4 className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                    <ExternalLink className="h-3.5 w-3.5" />
                    原表提取瓜条 / 证据链接 ({photographer.evidenceLinks.length})
                  </h4>
                  <div className="space-y-1.5">
                    {photographer.evidenceLinks.map((link, idx) => (
                      <a
                        key={link.url}
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between gap-2 rounded-2xl bg-white/75 dark:bg-black/25 border border-white/70 dark:border-white/10 px-3.5 py-2.5 text-xs hover:border-amber-400 transition"
                      >
                        <div className="min-w-0">
                          <span className="mr-1.5 inline-block rounded-full bg-rose-500/12 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-300">
                            {link.platform === 'xhs'
                              ? '小红书'
                              : link.platform === 'weibo'
                                ? '微博'
                                : '链接'}
                            #{idx + 1}
                          </span>
                          <span className="font-medium text-zinc-800 dark:text-zinc-100 break-all">
                            {link.label}
                          </span>
                        </div>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Tags & Excel Source */}
              <div className="liquid-inset rounded-[22px] p-4 space-y-2.5">
                {(photographer.redTags.length > 0 || photographer.blackTags.length > 0) && (
                  <div className="flex flex-wrap gap-1.5">
                    {photographer.redTags.map((t) => (
                      <span
                        key={`r-${t}`}
                        className="rounded-full bg-rose-500/12 px-2.5 py-1 text-[11px] font-medium text-rose-700 dark:text-rose-200"
                      >
                        ✨ {t}
                      </span>
                    ))}
                    {photographer.blackTags.map((t) => (
                      <span
                        key={`b-${t}`}
                        className="rounded-full bg-amber-500/14 px-2.5 py-1 text-[11px] font-medium text-amber-800 dark:text-amber-200"
                      >
                        ⚠️ {t}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-500 dark:text-zinc-400">
                  <span className="inline-flex items-center gap-1">
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    原表行号：
                    {photographer.sourceRows.red.length > 0 &&
                      `红榜 #${photographer.sourceRows.red.join(', #')} `}
                    {photographer.sourceRows.black.length > 0 &&
                      `黑榜 #${photographer.sourceRows.black.join(', #')}`}
                    {photographer.isUserCreated && '社区投稿'}
                  </span>
                  {photographer.priceRaw.length > 0 && (
                    <span>原表价格：{photographer.priceRaw.join(' / ')}</span>
                  )}
                </div>
              </div>

              {/* Threaded Reviews */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {photographer.board === 'both' ? (
                      <div className="inline-flex items-center rounded-full bg-zinc-900/[0.06] dark:bg-white/[0.08] p-0.5">
                        {(
                          [
                            {
                              id: 'all',
                              label: `全部 (${redList.length + blackList.length})`,
                            },
                            { id: 'red', label: `红榜 (${redList.length})` },
                            { id: 'black', label: `黑榜 (${blackList.length})` },
                          ] as const
                        ).map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setActiveTab(t.id)}
                            className={`relative rounded-full px-3 py-1 text-xs font-semibold transition ${
                              activeTab === t.id
                                ? 'text-zinc-950 dark:text-white'
                                : 'text-zinc-500 dark:text-zinc-400'
                            }`}
                          >
                            {activeTab === t.id && (
                              <motion.span
                                layoutId="detailThreadTab"
                                transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                                className="absolute inset-0 rounded-full bg-white dark:bg-white/16 shadow-xs"
                              />
                            )}
                            <span className="relative z-10">{t.label}</span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <h4 className="text-sm font-bold text-zinc-900 dark:text-white">
                        全部评价与避雷楼层 ({redList.length + blackList.length})
                      </h4>
                    )}
                  </div>

                  {banterCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setHideBanter((v) => !v)}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                        hideBanter
                          ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900'
                          : 'bg-zinc-900/[0.06] dark:bg-white/[0.08] text-zinc-600 dark:text-zinc-300'
                      }`}
                    >
                      <Filter className="h-3 w-3" />
                      {hideBanter ? `已隐藏 ${banterCount} 条玩梗` : `过滤玩梗 (${banterCount})`}
                    </button>
                  )}
                </div>

                {(activeTab === 'all' || activeTab === 'red') && redList.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-rose-600 dark:text-rose-300 pl-1">
                      <Sparkles className="h-3.5 w-3.5" />
                      红榜测评 ({redList.length})
                    </div>
                    {redList.map((c, i) => (
                      <div
                        key={c.id}
                        className={`rounded-[20px] border p-3.5 leading-relaxed ${
                          c.isDisputed
                            ? 'border-amber-400/45 bg-amber-500/10'
                            : 'border-rose-300/35 dark:border-rose-400/18 bg-white/75 dark:bg-white/[0.05]'
                        }`}
                      >
                        <div className="mb-1.5 flex items-center justify-between text-[11px] text-zinc-400">
                          <span className="font-semibold text-rose-600/90 dark:text-rose-300">
                            #{i + 1} · {c.columnLabel || '红榜评价'}
                            {c.isUserAdded && ' · 我补充的'}
                          </span>
                          {c.isDisputed && (
                            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                              含提醒/争议
                            </span>
                          )}
                        </div>
                        <p className="whitespace-pre-wrap break-words text-zinc-800 dark:text-zinc-100 text-[13px]">
                          {c.text}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {(activeTab === 'all' || activeTab === 'black') && blackList.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-300 pl-1">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      黑榜避雷与讨论 ({blackList.length})
                    </div>
                    {blackList.map((c, i) => (
                      <div
                        key={c.id}
                        className={`rounded-[20px] border p-3.5 leading-relaxed ${
                          c.isDisputed
                            ? 'border-violet-400/45 bg-violet-500/10'
                            : 'liquid-inset'
                        }`}
                      >
                        <div className="mb-1.5 flex items-center justify-between text-[11px] text-zinc-400">
                          <span className="font-semibold text-zinc-600 dark:text-zinc-300">
                            #{i + 1} · {c.columnLabel || '瓜条记录'}
                            {c.isUserAdded && ' · 我补充的'}
                          </span>
                          {c.isDisputed && (
                            <span className="rounded-full bg-violet-500/15 px-2 py-0.5 text-[10px] font-semibold text-violet-700 dark:text-violet-300">
                              反方/澄清观点
                            </span>
                          )}
                        </div>
                        <p className="whitespace-pre-wrap break-words text-zinc-800 dark:text-zinc-100 text-[13px]">
                          {c.text}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Personal Memo */}
              <div className="liquid-inset rounded-[22px] p-4 space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-bold text-zinc-700 dark:text-zinc-200">
                  <StickyNote className="h-3.5 w-3.5 text-amber-500" />
                  私人约拍备忘（仅保存在本机）
                </label>
                <textarea
                  rows={2}
                  value={memoDraft}
                  onChange={(e) => setMemoDraft(e.target.value)}
                  onBlur={() => onUpdateNote(photographer.id, status, memoDraft)}
                  placeholder="比如：档期要提前两周约 / 适合拍暗调棚拍..."
                  className="w-full rounded-2xl border border-white/70 dark:border-white/10 bg-white/70 dark:bg-black/25 px-3.5 py-2.5 text-xs text-zinc-800 dark:text-zinc-100 focus:border-rose-400/60 focus:outline-none"
                />
              </div>

              {/* Add Comment */}
              <form
                onSubmit={handleSubmitComment}
                className="liquid-inset rounded-[22px] p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-700 dark:text-zinc-200">
                    补充一条评价 / 避雷记录
                  </span>
                  <div className="flex rounded-full bg-zinc-900/[0.06] dark:bg-white/[0.08] p-0.5 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setDraftBoard('red')}
                      className={`rounded-full px-2.5 py-0.5 transition ${
                        draftBoard === 'red'
                          ? 'bg-rose-500 text-white shadow-xs'
                          : 'text-zinc-500'
                      }`}
                    >
                      红榜好评
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraftBoard('black')}
                      className={`rounded-full px-2.5 py-0.5 transition ${
                        draftBoard === 'black'
                          ? 'bg-zinc-900 text-amber-300 shadow-xs'
                          : 'text-zinc-500'
                      }`}
                    >
                      黑榜避雷
                    </button>
                  </div>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    placeholder="输入约拍体验、IP城市或小红书链接..."
                    className="flex-1 rounded-full border border-white/70 dark:border-white/10 bg-white/75 dark:bg-black/25 px-4 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:border-rose-400/60 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!draftText.trim()}
                    className="inline-flex items-center gap-1 rounded-full bg-zinc-900 dark:bg-white px-4 py-2 text-xs font-semibold text-white dark:text-zinc-900 disabled:opacity-40 transition active:scale-95"
                  >
                    <Send className="h-3.5 w-3.5" />
                    添加
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
