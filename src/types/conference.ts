export type Locale = 'ko' | 'en';

export type DomainId =
  | 'AI/ML'
  | 'CV'
  | 'NLP'
  | 'DB/DM/Web'
  | 'Systems/Arch'
  | 'Network/Mobile'
  | 'Security/Crypto'
  | 'SE/PL'
  | 'HCI/Graphics/MM'
  | 'Theory/Robotics'
  | 'Domestic';

export type KiiseTier = '최우수' | '우수' | '국내주요';
export type CoreRank = 'A*' | 'A' | 'B' | 'C' | 'N/A';
export type CcfRank = 'A' | 'B' | 'C' | 'N/A';
export type DateStatus = 'confirmed' | 'estimated';

export type TrackType = 'demo' | 'short' | 'student' | 'special' | 'industry' | 'workshop';

// Verified time on the publisher's calendar, separate from the app's KST planning date.
export type DeadlineTiming = {
  officialDate: string; // YYYY-MM-DD, published date
  sourceUrl: string;
} & (
  | { time: '23:59'; zone: 'AoE' } // UTC-12
  | { time: '17:00'; zone: 'Pacific Time' } // America/Los_Angeles, PST or PDT
);

export interface ExtraTrack {
  id: string;
  type: TrackType;
  nameKo: string;
  nameEn: string;
  deadline: string; // YYYY-MM-DD
  abstractDeadline?: string;
  deadlineTiming?: DeadlineTiming;
  abstractTiming?: DeadlineTiming;
  notification?: string;
}

export type EventType =
  | 'submission'
  | 'abstract'
  | 'rebuttal'
  | 'notification'
  | 'camera-ready'
  | 'conference'
  | 'track'
  | 'custom';

export interface ConferenceMilestones {
  abstract?: string; // YYYY-MM-DD
  submission?: string; // YYYY-MM-DD
  abstractTiming?: DeadlineTiming;
  submissionTiming?: DeadlineTiming;
  rebuttalStart?: string; // YYYY-MM-DD
  rebuttalEnd?: string; // YYYY-MM-DD
  notification?: string; // YYYY-MM-DD
  notificationApproximate?: boolean;
  cameraReady?: string; // YYYY-MM-DD
  cameraReadyTiming?: DeadlineTiming;
  conferenceStart?: string; // YYYY-MM-DD
  conferenceEnd?: string; // YYYY-MM-DD
}

export interface TrackAcceptanceRate {
  trackKo: string;
  trackEn: string;
  rate: number; // percentage e.g. 22.1
  year: number; // reference year e.g. 2025 or 2026
  noteKo?: string;
  noteEn?: string;
}

export type AudienceTag = 'grad-top' | 'grad-strategic' | 'undergrad-global' | 'undergrad-domestic';

export interface AudienceRecommendation {
  level: AudienceTag;
  reasonKo: string;
  reasonEn: string;
  recommendedTracksKo: string;
  recommendedTracksEn: string;
}

export interface Conference {
  id: string;
  acronym: string;
  shortName: string;
  edition: 2027 | 2028;
  fullName: string;
  domain: DomainId;
  subTags: string[];
  bk21If: 4 | 3 | 2 | 1 | 0;
  kiiseTier: KiiseTier;
  coreRank: CoreRank;
  ccfRank: CcfRank;
  societyName?: string;
  dateStatus: DateStatus;
  basisNote: string;
  basisNoteEn?: string;
  location: string;
  website: string;
  cycleNote?: string;
  lastCheckedAt?: string;
  milestones: ConferenceMilestones;
  extraTracks?: ExtraTrack[];
  mainAcceptanceRate?: number;
  acceptanceRateYear?: number;
  acceptanceRateBasis?: 'official' | 'typical';
  acceptanceRates?: TrackAcceptanceRate[];
  audienceTags?: AudienceTag[];
  recommendation?: AudienceRecommendation;
}

export interface UpdateMeta {
  lastRunAt: string;
  scheduleCron: string;
  policyKo: string;
  policyEn: string;
  confirmedLockedCount: number;
  estimatedCheckedCount: number;
  updatedIds: string[];
}

export interface CalendarEvent {
  id: string;
  conferenceId?: string;
  acronym: string;
  title: string;
  shortLabel: string;
  type: EventType;
  trackType?: TrackType;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  domain: DomainId | 'Custom';
  bk21If?: 4 | 3 | 2 | 1 | 0;
  kiiseTier?: KiiseTier;
  coreRank?: CoreRank;
  ccfRank?: CcfRank;
  isEstimated?: boolean;
  deadlineTiming?: DeadlineTiming;
  location?: string;
  note?: string;
}

export interface CustomUserEvent {
  id: string;
  title: string;
  type: EventType;
  startDate: string;
  endDate: string;
  note?: string;
}

export type AppView = 'dashboard' | 'annual-months' | 'directory' | 'gcal-month' | 'rates-guide';

export interface DomainMeta {
  id: DomainId;
  labelKo: string;
  labelEn: string;
  shortKo: string;
  shortEn: string;
  color: string;
  bgLight: string;
  textDark: string;
  border: string;
}

export const DOMAINS: DomainMeta[] = [
  {
    id: 'AI/ML',
    labelKo: '인공지능 · 기계학습',
    labelEn: 'AI & Machine Learning',
    shortKo: 'AI / ML',
    shortEn: 'AI / ML',
    color: '#1a73e8',
    bgLight: '#e8f0fe',
    textDark: '#174ea6',
    border: '#aecbfa',
  },
  {
    id: 'CV',
    labelKo: '컴퓨터 비전',
    labelEn: 'Computer Vision',
    shortKo: 'Vision',
    shortEn: 'Vision',
    color: '#e37400',
    bgLight: '#fef7e0',
    textDark: '#b06000',
    border: '#fdd663',
  },
  {
    id: 'NLP',
    labelKo: '자연어처리 · 음성',
    labelEn: 'NLP & Speech',
    shortKo: 'NLP / Speech',
    shortEn: 'NLP / Speech',
    color: '#9334e6',
    bgLight: '#f3e8fd',
    textDark: '#681da8',
    border: '#d7aefb',
  },
  {
    id: 'DB/DM/Web',
    labelKo: 'DB · 데이터마이닝 · 웹/IR',
    labelEn: 'DB, Data Mining & Web/IR',
    shortKo: 'DB / DM / Web',
    shortEn: 'DB / DM / Web',
    color: '#00897b',
    bgLight: '#e0f2f1',
    textDark: '#00695c',
    border: '#80cbc4',
  },
  {
    id: 'Systems/Arch',
    labelKo: '시스템 · OS · 컴퓨터구조',
    labelEn: 'Systems, OS & Architecture',
    shortKo: 'Systems / Arch',
    shortEn: 'Systems / Arch',
    color: '#3949ab',
    bgLight: '#e8eaf6',
    textDark: '#283593',
    border: '#9fa8da',
  },
  {
    id: 'Network/Mobile',
    labelKo: '네트워크 · 모바일 · IoT',
    labelEn: 'Networking, Mobile & IoT',
    shortKo: 'Network / Mobile',
    shortEn: 'Network / Mobile',
    color: '#039be5',
    bgLight: '#e1f5fe',
    textDark: '#0277bd',
    border: '#81d4fa',
  },
  {
    id: 'Security/Crypto',
    labelKo: '정보보안 · 암호학',
    labelEn: 'Security & Cryptography',
    shortKo: 'Security / Crypto',
    shortEn: 'Security / Crypto',
    color: '#d93025',
    bgLight: '#fce8e6',
    textDark: '#a50e0e',
    border: '#f6aea9',
  },
  {
    id: 'SE/PL',
    labelKo: '소프트웨어공학 · PL',
    labelEn: 'Software Eng. & PL',
    shortKo: 'SE / PL',
    shortEn: 'SE / PL',
    color: '#0b8043',
    bgLight: '#e6f4ea',
    textDark: '#137333',
    border: '#a8dab5',
  },
  {
    id: 'HCI/Graphics/MM',
    labelKo: 'HCI · 그래픽스 · 멀티미디어',
    labelEn: 'HCI, Graphics & Multimedia',
    shortKo: 'HCI / Graphics',
    shortEn: 'HCI / Graphics',
    color: '#c2185b',
    bgLight: '#fce4ec',
    textDark: '#880e4f',
    border: '#f48fb1',
  },
  {
    id: 'Theory/Robotics',
    labelKo: '이론 · 알고리즘 · 로보틱스',
    labelEn: 'Theory & Robotics',
    shortKo: 'Theory / Robotics',
    shortEn: 'Theory / Robotics',
    color: '#546e7a',
    bgLight: '#eceff1',
    textDark: '#37474f',
    border: '#b0bec5',
  },
  {
    id: 'Domestic',
    labelKo: '국내 주요 학회 (정보과학·콘텐츠·정보통신·멀티미디어)',
    labelEn: 'Korean Domestic Societies (KIISE·KOCONA·KIICE·KICS·KMMS)',
    shortKo: '국내 주요 학회',
    shortEn: 'KR Domestic',
    color: '#00695c',
    bgLight: '#e0f2f1',
    textDark: '#004d40',
    border: '#80cbc4',
  },
];

export const DOMAIN_MAP: Record<DomainId, DomainMeta> = DOMAINS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<DomainId, DomainMeta>
);

export interface EventTypeMeta {
  id: EventType;
  labelKo: string;
  labelEn: string;
  shortTag: string;
  color: string;
  bgSoft: string;
  textColor: string;
  borderColor: string;
}

export const EVENT_TYPE_META: Record<EventType, EventTypeMeta> = {
  submission: {
    id: 'submission',
    labelKo: '논문 제출 마감 (Submission)',
    labelEn: 'Full Paper Submission',
    shortTag: 'SUB',
    color: '#d93025',
    bgSoft: '#fce8e6',
    textColor: '#b31412',
    borderColor: '#f6aea9',
  },
  abstract: {
    id: 'abstract',
    labelKo: '초록 등록 마감 (Abstract)',
    labelEn: 'Abstract Deadline',
    shortTag: 'ABS',
    color: '#f29900',
    bgSoft: '#fef7e0',
    textColor: '#b06000',
    borderColor: '#fdd663',
  },
  rebuttal: {
    id: 'rebuttal',
    labelKo: '리버털 기간 (Rebuttal)',
    labelEn: 'Rebuttal Period',
    shortTag: 'REB',
    color: '#8e24aa',
    bgSoft: '#f3e5f5',
    textColor: '#6a1b9a',
    borderColor: '#ce93d8',
  },
  notification: {
    id: 'notification',
    labelKo: '합격 통보 (Notification)',
    labelEn: 'Notification',
    shortTag: 'NOTI',
    color: '#039be5',
    bgSoft: '#e1f5fe',
    textColor: '#0277bd',
    borderColor: '#81d4fa',
  },
  'camera-ready': {
    id: 'camera-ready',
    labelKo: '최종본 제출 마감 (Camera-ready)',
    labelEn: 'Camera-ready Deadline',
    shortTag: 'CR',
    color: '#5e35b1',
    bgSoft: '#ede7f6',
    textColor: '#4527a0',
    borderColor: '#b39ddb',
  },
  conference: {
    id: 'conference',
    labelKo: '학회 행사 기간 (Conference)',
    labelEn: 'Conference Dates',
    shortTag: 'CONF',
    color: '#0b8043',
    bgSoft: '#e6f4ea',
    textColor: '#137333',
    borderColor: '#a8dab5',
  },
  track: {
    id: 'track',
    labelKo: '추가 트랙 (Demo · Short · Student · Special)',
    labelEn: 'Extra Tracks (Demo / Short / Student / Special)',
    shortTag: 'TRK',
    color: '#00897b',
    bgSoft: '#e0f2f1',
    textColor: '#00695c',
    borderColor: '#80cbc4',
  },
  custom: {
    id: 'custom',
    labelKo: '내 일정 (Custom)',
    labelEn: 'My Custom Events',
    shortTag: 'MY',
    color: '#b80672',
    bgSoft: '#fce4ec',
    textColor: '#880e4f',
    borderColor: '#f48fb1',
  },
};

export const EVENT_TYPES_ORDER: EventType[] = [
  'submission',
  'abstract',
  'rebuttal',
  'notification',
  'camera-ready',
  'conference',
  'track',
  'custom',
];

export const TRACK_TYPE_META: Record<
  TrackType,
  { labelKo: string; labelEn: string; color: string; bg: string }
> = {
  demo: { labelKo: 'Demo', labelEn: 'Demo', color: '#00695c', bg: '#e0f2f1' },
  short: { labelKo: 'Short', labelEn: 'Short', color: '#e65100', bg: '#fff3e0' },
  student: { labelKo: 'Student / DC', labelEn: 'Student / DC', color: '#1565c0', bg: '#e3f2fd' },
  special: { labelKo: 'Special Track', labelEn: 'Special Track', color: '#6a1b9a', bg: '#f3e5f5' },
  industry: { labelKo: 'Industry', labelEn: 'Industry', color: '#37474f', bg: '#eceff1' },
  workshop: { labelKo: 'Workshop / LBR', labelEn: 'Workshop / LBR', color: '#ad1457', bg: '#fce4ec' },
};
