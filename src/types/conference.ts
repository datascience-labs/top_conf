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
  | 'Theory/Robotics';

export type KiiseTier = '최우수' | '우수' | '국내주요';

export type DateStatus = 'confirmed' | 'estimated';

export type EventType =
  | 'submission'
  | 'abstract'
  | 'rebuttal'
  | 'notification'
  | 'conference'
  | 'custom';

export interface ConferenceMilestones {
  abstract?: string; // YYYY-MM-DD
  submission?: string; // YYYY-MM-DD
  rebuttalStart?: string; // YYYY-MM-DD
  rebuttalEnd?: string; // YYYY-MM-DD
  notification?: string; // YYYY-MM-DD
  conferenceStart?: string; // YYYY-MM-DD
  conferenceEnd?: string; // YYYY-MM-DD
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
  dateStatus: DateStatus;
  basisNote: string;
  location: string;
  website: string;
  cycleNote?: string;
  milestones: ConferenceMilestones;
}

export interface CalendarEvent {
  id: string;
  conferenceId?: string;
  acronym: string;
  title: string;
  shortLabel: string;
  type: EventType;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  domain: DomainId | 'Custom';
  bk21If?: 4 | 3 | 2 | 1 | 0;
  kiiseTier?: KiiseTier;
  isEstimated?: boolean;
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

export type AppView = 'dashboard' | 'annual-months' | 'directory' | 'gcal-month';

export interface DomainMeta {
  id: DomainId;
  labelKo: string;
  shortKo: string;
  color: string;
  bgLight: string;
  textDark: string;
  border: string;
}

export const DOMAINS: DomainMeta[] = [
  {
    id: 'AI/ML',
    labelKo: '인공지능 · 기계학습',
    shortKo: 'AI / ML',
    color: '#1a73e8',
    bgLight: '#e8f0fe',
    textDark: '#174ea6',
    border: '#aecbfa',
  },
  {
    id: 'CV',
    labelKo: '컴퓨터 비전',
    shortKo: 'Vision',
    color: '#e37400',
    bgLight: '#fef7e0',
    textDark: '#b06000',
    border: '#fdd663',
  },
  {
    id: 'NLP',
    labelKo: '자연어처리 · 음성',
    shortKo: 'NLP / Speech',
    color: '#9334e6',
    bgLight: '#f3e8fd',
    textDark: '#681da8',
    border: '#d7aefb',
  },
  {
    id: 'DB/DM/Web',
    labelKo: 'DB · 데이터마이닝 · 웹/IR',
    shortKo: 'DB / DM / Web',
    color: '#00897b',
    bgLight: '#e0f2f1',
    textDark: '#00695c',
    border: '#80cbc4',
  },
  {
    id: 'Systems/Arch',
    labelKo: '시스템 · OS · 컴퓨터구조',
    shortKo: 'Systems / Arch',
    color: '#3949ab',
    bgLight: '#e8eaf6',
    textDark: '#283593',
    border: '#9fa8da',
  },
  {
    id: 'Network/Mobile',
    labelKo: '네트워크 · 모바일 · IoT',
    shortKo: 'Network / Mobile',
    color: '#039be5',
    bgLight: '#e1f5fe',
    textDark: '#0277bd',
    border: '#81d4fa',
  },
  {
    id: 'Security/Crypto',
    labelKo: '정보보안 · 암호학',
    shortKo: 'Security / Crypto',
    color: '#d93025',
    bgLight: '#fce8e6',
    textDark: '#a50e0e',
    border: '#f6aea9',
  },
  {
    id: 'SE/PL',
    labelKo: '소프트웨어공학 · PL',
    shortKo: 'SE / PL',
    color: '#0b8043',
    bgLight: '#e6f4ea',
    textDark: '#137333',
    border: '#a8dab5',
  },
  {
    id: 'HCI/Graphics/MM',
    labelKo: 'HCI · 그래픽스 · 멀티미디어',
    shortKo: 'HCI / Graphics',
    color: '#c2185b',
    bgLight: '#fce4ec',
    textDark: '#880e4f',
    border: '#f48fb1',
  },
  {
    id: 'Theory/Robotics',
    labelKo: '이론 · 로보틱스 · KIISE 국내',
    shortKo: 'Theory / Robotics',
    color: '#546e7a',
    bgLight: '#eceff1',
    textDark: '#37474f',
    border: '#b0bec5',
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
  shortTag: string;
  color: string; // Google Calendar crisp solid bar / dot color
  bgSoft: string;
  textColor: string;
  borderColor: string;
}

export const EVENT_TYPE_META: Record<EventType, EventTypeMeta> = {
  submission: {
    id: 'submission',
    labelKo: '논문 제출 마감 (Submission)',
    shortTag: 'SUB',
    color: '#d93025',
    bgSoft: '#fce8e6',
    textColor: '#b31412',
    borderColor: '#f6aea9',
  },
  abstract: {
    id: 'abstract',
    labelKo: '초록 등록 마감 (Abstract)',
    shortTag: 'ABS',
    color: '#f29900',
    bgSoft: '#fef7e0',
    textColor: '#b06000',
    borderColor: '#fdd663',
  },
  rebuttal: {
    id: 'rebuttal',
    labelKo: '리버털 기간 (Rebuttal)',
    shortTag: 'REB',
    color: '#8e24aa',
    bgSoft: '#f3e5f5',
    textColor: '#6a1b9a',
    borderColor: '#ce93d8',
  },
  notification: {
    id: 'notification',
    labelKo: '합격 통보 (Notification)',
    shortTag: 'NOTI',
    color: '#039be5',
    bgSoft: '#e1f5fe',
    textColor: '#0277bd',
    borderColor: '#81d4fa',
  },
  conference: {
    id: 'conference',
    labelKo: '학회 행사 기간 (Conference)',
    shortTag: 'CONF',
    color: '#0b8043',
    bgSoft: '#e6f4ea',
    textColor: '#137333',
    borderColor: '#a8dab5',
  },
  custom: {
    id: 'custom',
    labelKo: '내 일정 (Custom)',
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
  'conference',
  'custom',
];
