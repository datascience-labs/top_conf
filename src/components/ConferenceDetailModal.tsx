import React from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  MapPin,
  Star,
  X,
} from 'lucide-react';
import {
  DOMAIN_MAP,
  EVENT_TYPE_META,
  type Conference,
} from '../types/conference';
import {
  diffDays,
  downloadICS,
  formatFullKoDate,
  formatRangeKo,
  projectConferenceEvents,
} from '../utils/calendarUtils';

interface ConferenceDetailModalProps {
  conference: Conference | null;
  referenceDate: string;
  isStarred: boolean;
  onToggleStar: (id: string) => void;
  onClose: () => void;
  onJumpToMonth: (year: number, monthIndex: number) => void;
}

export const ConferenceDetailModal: React.FC<ConferenceDetailModalProps> = ({
  conference,
  referenceDate,
  isStarred,
  onToggleStar,
  onClose,
  onJumpToMonth,
}) => {
  if (!conference) return null;

  const domainMeta = DOMAIN_MAP[conference.domain];
  const ms = conference.milestones;

  const handleJumpDate = (iso?: string) => {
    if (!iso) return;
    const [y, m] = iso.split('-').map(Number);
    onJumpToMonth(y, m - 1);
    onClose();
  };

  const handleDownloadSingleICS = () => {
    const events = projectConferenceEvents([conference], []);
    downloadICS(events, `${conference.id}.ics`, `${conference.acronym} Schedule`);
  };

  const timelineRows: {
    key: string;
    type: 'abstract' | 'submission' | 'rebuttal' | 'notification' | 'conference';
    label: string;
    dateText: string;
    iso?: string;
    dday?: number | null;
  }[] = [
    {
      key: 'abs',
      type: 'abstract',
      label: '초록 등록 마감 (Abstract)',
      dateText: ms.abstract ? formatFullKoDate(ms.abstract) : '별도 없음 / 미공고',
      iso: ms.abstract,
      dday: ms.abstract ? diffDays(referenceDate, ms.abstract) : null,
    },
    {
      key: 'sub',
      type: 'submission',
      label: '논문 제출 마감 (Submission)',
      dateText: ms.submission ? formatFullKoDate(ms.submission) : '롤링 / 미공고',
      iso: ms.submission,
      dday: ms.submission ? diffDays(referenceDate, ms.submission) : null,
    },
    {
      key: 'reb',
      type: 'rebuttal',
      label: '리버털 기간 (Rebuttal)',
      dateText: ms.rebuttalStart
        ? formatRangeKo(ms.rebuttalStart, ms.rebuttalEnd)
        : '해당 없음 / 미공고',
      iso: ms.rebuttalStart,
      dday: ms.rebuttalStart ? diffDays(referenceDate, ms.rebuttalStart) : null,
    },
    {
      key: 'noti',
      type: 'notification',
      label: '합격 통보 (Notification)',
      dateText: ms.notification ? formatFullKoDate(ms.notification) : '미공고',
      iso: ms.notification,
      dday: ms.notification ? diffDays(referenceDate, ms.notification) : null,
    },
    {
      key: 'conf',
      type: 'conference',
      label: '학회 본 행사 (Conference)',
      dateText: ms.conferenceStart
        ? formatRangeKo(ms.conferenceStart, ms.conferenceEnd)
        : '2028년 개최 예정',
      iso: ms.conferenceStart,
      dday: ms.conferenceStart ? diffDays(referenceDate, ms.conferenceStart) : null,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[1px] p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={conference.acronym}
        className="w-full max-w-xl bg-white rounded-[24px] shadow-2xl border border-[#dadce0] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Action Bar like Google Calendar Event Popover */}
        <div className="flex items-center justify-between px-5 pt-4 pb-2 bg-[#f8fafd] border-b border-[#eceff1]">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
              style={{
                backgroundColor: domainMeta.bgLight,
                color: domainMeta.textDark,
              }}
            >
              {domainMeta.labelKo}
            </span>
            {conference.bk21If > 0 ? (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#1a73e8] text-white">
                BK21 IF {conference.bk21If}
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#546e7a] text-white">
                KIISE 국내주요
              </span>
            )}
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                conference.kiiseTier === '최우수'
                  ? 'bg-[#fce8e6] text-[#c5221f]'
                  : conference.kiiseTier === '우수'
                  ? 'bg-[#e6f4ea] text-[#137333]'
                  : 'bg-[#eceff1] text-[#37474f]'
              }`}
            >
              정보과학회 {conference.kiiseTier}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => onToggleStar(conference.id)}
              className="p-2 rounded-full hover:bg-[#e8edf5] transition-colors cursor-pointer"
              title="관심 학회 즐겨찾기"
            >
              <Star
                className={`w-4 h-4 ${
                  isStarred ? 'fill-[#f9ab00] text-[#f9ab00]' : 'text-[#5f6368]'
                }`}
              />
            </button>
            <button
              onClick={handleDownloadSingleICS}
              className="p-2 rounded-full hover:bg-[#e8edf5] text-[#444746] transition-colors cursor-pointer"
              title="이 학회 일정 .ics 다운로드"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-[#e8edf5] text-[#444746] transition-colors cursor-pointer"
              title="닫기"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5 max-h-[80vh] overflow-y-auto">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-[22px] font-semibold text-[#1f1f1f] tracking-tight">
                {conference.acronym}
              </h2>
              {conference.dateStatus === 'confirmed' ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#e6f4ea] text-[#137333]">
                  <CheckCircle2 className="w-3 h-3" />
                  2027 공식 확정
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#fef7e0] text-[#b06000]">
                  <Clock className="w-3 h-3" />
                  2026 기준 예상
                </span>
              )}
            </div>
            <p className="text-[13px] text-[#5f6368] mt-1 leading-relaxed">
              {conference.fullName}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-3 text-[13px] text-[#3c4043]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#5f6368]" />
                {conference.location}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#5f6368]">
                <Award className="w-4 h-4" />
                {conference.basisNote}
              </span>
            </div>
          </div>

          {/* Color-coded Milestone Schedule */}
          <div className="space-y-2">
            <div className="text-[12px] font-semibold text-[#5f6368] uppercase tracking-wider">
              주요 일정 타임라인 (클릭 시 월간 구글 캘린더 이동)
            </div>
            <div className="divide-y divide-[#f1f3f4] border border-[#e0e3eb] rounded-2xl overflow-hidden">
              {timelineRows.map((row) => {
                const meta = EVENT_TYPE_META[row.type];
                const clickable = Boolean(row.iso);
                return (
                  <div
                    key={row.key}
                    onClick={() => clickable && handleJumpDate(row.iso)}
                    className={`flex items-center justify-between px-4 py-3 text-[13px] transition-colors ${
                      clickable
                        ? 'hover:bg-[#f8fafd] cursor-pointer'
                        : 'opacity-55 bg-[#fafafa]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: meta.color }}
                      />
                      <span className="font-medium text-[#1f1f1f] truncate">
                        {row.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 ml-2">
                      <span className="font-mono text-[13px] font-medium text-[#3c4043]">
                        {row.dateText}
                      </span>
                      {row.dday !== null && row.dday !== undefined && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            row.dday < 0
                              ? 'bg-[#f1f3f4] text-[#70757a]'
                              : row.dday <= 14
                              ? 'bg-[#fce8e6] text-[#c5221f]'
                              : row.dday <= 60
                              ? 'bg-[#fef7e0] text-[#b06000]'
                              : 'bg-[#e8f0fe] text-[#174ea6]'
                          }`}
                        >
                          {row.dday === 0
                            ? 'D-Day'
                            : row.dday > 0
                            ? `D-${row.dday}`
                            : `D+${Math.abs(row.dday)}`}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Sub Tags */}
          <div className="flex flex-wrap gap-1.5">
            {conference.subTags.map((tag) => (
              <span
                key={tag}
                className="px-2.5 py-1 rounded-lg text-[12px] bg-[#f1f3f4] text-[#444746]"
              >
                #{tag}
              </span>
            ))}
          </div>

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#eceff1]">
            <a
              href={conference.website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-medium text-[#1a73e8] hover:bg-[#e8f0fe] transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              공식 학회 홈페이지
            </a>
            <div className="flex items-center gap-2">
              {(ms.submission || ms.conferenceStart) && (
                <button
                  onClick={() => handleJumpDate(ms.submission || ms.conferenceStart)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-medium bg-[#1a73e8] hover:bg-[#1557b0] text-white shadow-xs transition-colors cursor-pointer"
                >
                  <Calendar className="w-4 h-4" />
                  월간 캘린더에서 보기
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
