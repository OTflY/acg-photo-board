export type BoardType = 'red' | 'black' | 'both';

export type PriceTier = 'free' | 'budget' | 'mid' | 'premium' | 'unknown';

export type SocialPlatform = 'xhs' | 'dy' | 'wechat' | 'qq' | 'weibo' | 'all' | 'other';

export type ProfileLinkPlatform =
  | 'xhs'
  | 'dy'
  | 'weibo'
  | 'bilibili'
  | 'lofter'
  | 'mihuashi'
  | 'other';

export interface SocialHandle {
  platform: SocialPlatform;
  value: string;
}

export interface ProfileLink {
  id: string;
  platform: ProfileLinkPlatform;
  label?: string;
  url: string;
  createdAt?: string;
}

export type EvidencePhotoKind = 'profile' | 'fail' | 'showcase' | 'chat';

export interface EvidencePhoto {
  id: string;
  kind: EvidencePhotoKind;
  src: string;
  caption?: string;
  createdAt: string;
}

export interface PhotographerMedia {
  avatar?: string;
  profileLinks: ProfileLink[];
  photos: EvidencePhoto[];
  updatedAt?: string;
}

export interface EvidenceLink {
  url: string;
  label: string;
  platform: 'xhs' | 'weibo' | 'bilibili' | 'douyin' | 'other';
  sourceBoard: 'red' | 'black';
}

export interface ReviewComment {
  id: string;
  board: 'red' | 'black';
  text: string;
  columnLabel?: string;
  rowNumber?: number;
  isReply?: boolean;
  isDisputed?: boolean;
  isBanter?: boolean;
  isUserAdded?: boolean;
  createdAt?: string;
  links: EvidenceLink[];
}

export interface Photographer {
  id: string;
  name: string;
  aliases: string[];
  board: BoardType;
  regions: string[];
  priceRaw: string[];
  priceDisplay: string;
  priceMin: number | null;
  priceMax: number | null;
  priceTier: PriceTier;
  socials: SocialHandle[];
  redTags: string[];
  blackTags: string[];
  summaryRed: string;
  summaryBlack: string;
  redComments: ReviewComment[];
  blackComments: ReviewComment[];
  evidenceLinks: EvidenceLink[];
  hasDebunkedNote: boolean;
  hasConflictInBlack: boolean;
  sourceRows: {
    red: number[];
    black: number[];
  };
  heatScore: number;
  isUserCreated?: boolean;
}

export interface RawSheetRow {
  row: number;
  cells: string[];
}

export interface RawBoardDataset {
  title: string;
  sourceUrl: string;
  updatedAt: string;
  redBanner?: string;
  blackBanner?: string;
  redHasRegionColumn?: boolean;
  redRows: RawSheetRow[];
  blackRows: RawSheetRow[];
}

export interface UserNote {
  photographerId: string;
  status: 'wishlist' | 'avoid' | 'booked' | 'none';
  memo: string;
  updatedAt: string;
}

export type SortMode =
  | 'heat'
  | 'order'
  | 'red_first'
  | 'black_first'
  | 'price_asc'
  | 'name';

export interface FilterState {
  query: string;
  board: 'all' | BoardType;
  region: string;
  priceTier: 'all' | PriceTier;
  tag: string;
  onlyWithEvidence: boolean;
  onlyBookmarked: boolean;
  sort: SortMode;
}
