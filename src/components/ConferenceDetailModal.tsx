import React from 'react';
import {
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  GraduationCap,
  Layers,
  MapPin,
  Star,
  X,
} from 'lucide-react';
import { getRateColor } from './AcceptanceGuideView';
import { formatKiiseTier, UI_TEXT } from '../i18n/translations';
import {
  DOMAIN_MAP,
  EVENT_TYPE_META,
  TRACK_TYPE_META,
  type Conference,
  type DeadlineTiming,
  type Locale,
} from '../types/conference';
import {
  diffDays,
  downloadICS,
  formatFullKoDate,
  formatRangeKo,
  projectConferenceEvents,
} from '../utils/calendarUtils';
import { deadlineKstLabel, deadlineOfficialLabel } from '../utils/deadlineUtils';

interface ConferenceDetailModalProps {
  locale: Locale;
  conference: Conference | null;
  referenceDate: string;
  isStarred: boolean;
  onToggleStar: (id: string) => void;
  onClose: () => void;
  onJumpToMonth: (year: number, monthIndex: number) => void;
}

export const ConferenceDetailModal: React.FC<ConferenceDetailModalProps> = ({
  locale,
  conference,
  referenceDate,
  isStarred,
  onToggleStar,
  onClose,
  onJumpToMonth,
}) => {
  if (!conference) return null;

  const t = UI_TEXT[locale];
  const domainMeta = DOMAIN_MAP[conference.domain];
  const ms = conference.milestones;

  const handleJumpDate = (iso?: string) => {
    if (!iso) return;
    const [y, m] = iso.split('-').map(Number);
    onJumpToMonth(y, m - 1);
    onClose();
  };

  const handleDownloadSingleICS = () => {
    const events = projectConferenceEvents([conference], [], locale);
    downloadICS(events, `${conference.id}.ics`, `${conference.acronym} Schedule`);
  };

  const timelineRows: {
    key: string;
    type: 'abstract' | 'submission' | 'rebuttal' | 'notification' | 'camera-ready' | 'conference';
    label: string;
    dateText: string;
    iso?: string;
    dday?: number | null;
    timing?: DeadlineTiming;
  }[] = [
    {
      key: 'abs',
      type: 'abstract',
      label: locale === 'ko' ? '초록 등록 마감 (Abstract)' : 'Abstract Deadline',
      dateText: ms.abstract ? formatFullKoDate(ms.abstract) : '-',
      iso: ms.abstract,
      timing: ms.abstractTiming,
      dday: ms.abstract ? diffDays(referenceDate, ms.abstract) : null,
    },
    {
      key: 'sub',
      type: 'submission',
      label: locale === 'ko' ? '논문 제출 마감 (Submission)' : 'Full Paper Submission',
      dateText: ms.submission ? formatFullKoDate(ms.submission) : '-',
      iso: ms.submission,
      timing: ms.submissionTiming,
      dday: ms.submission ? diffDays(referenceDate, ms.submission) : null,
    },
    {
      key: 'reb',
      type: 'rebuttal',
      label: locale === 'ko' ? '리버털 기간 (Rebuttal)' : 'Rebuttal Period',
      dateText: ms.rebuttalStart ? formatRangeKo(ms.rebuttalStart, ms.rebuttalEnd) : '-',
      iso: ms.rebuttalStart,
      dday: ms.rebuttalStart ? diffDays(referenceDate, ms.rebuttalStart) : null,
    },
    {
      key: 'noti',
      type: 'notification',
      label: locale === 'ko' ? '합격 통보 (Notification)' : 'Author Notification',
      dateText: ms.notification ? formatFullKoDate(ms.notification) + (ms.notificationApproximate ? (locale === 'ko' ? ' (예정)' : ' (approx.)') : '') : '-',
      iso: ms.notification,
      dday: ms.notification ? diffDays(referenceDate, ms.notification) : null,
    },
    ...(ms.cameraReady ? [{
      key: 'cr',
      type: 'camera-ready' as const,
      label: locale === 'ko' ? '최종본 제출 마감 (Camera-ready)' : 'Camera-ready Deadline',
      dateText: formatFullKoDate(ms.cameraReady),
      iso: ms.cameraReady,
      timing: ms.cameraReadyTiming,
      dday: diffDays(referenceDate, ms.cameraReady),
    }] : []),
    {
      key: 'conf',
      type: 'conference',
      label: locale === 'ko' ? '학회 본 행사 (Conference)' : 'Conference Dates',
      dateText: ms.conferenceStart
        ? formatRangeKo(ms.conferenceStart, ms.conferenceEnd)
        : locale === 'ko'
        ? '2028년 개최 예정'
        : 'Scheduled for 2028',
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
        className="w-full max-w-xl bg-white rounded-[24px] shadow-2xl border border-[#dadce0] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Action Bar */}
        <div className="flex items-center justify-between px-5 pt-4 pb-2.5 bg-[#f8fafd] border-b border-[#eceff1]">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
              style={{
                backgroundColor: domainMeta.bgLight,
                color: domainMeta.textDark,
              }}
            >
              {locale === 'ko' ? domainMeta.shortKo : domainMeta.shortEn}
            </span>
            {conference.bk21If > 0 ? (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#1a73e8] text-white">
                BK21 IF {conference.bk21If}
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#00695c] text-white">
                {conference.societyName || (locale === 'ko' ? '국내 주요 학회' : 'KR Domestic')}
              </span>
            )}
            {conference.coreRank !== 'N/A' && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#f3e8fd] text-[#681da8]">
                CORE {conference.coreRank}
              </span>
            )}
            {conference.ccfRank !== 'N/A' && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#e0f2f1] text-[#00695c]">
                CCF {conference.ccfRank}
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
              {formatKiiseTier(conference.kiiseTier, locale)}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => onToggleStar(conference.id)}
              className="p-2 rounded-full hover:bg-[#e8edf5] transition-colors cursor-pointer"
              title={t.starred}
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
              title=".ics"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              aria-label="Close"
              className="p-2 rounded-full hover:bg-[#e8edf5] text-[#444746] transition-colors cursor-pointer"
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
                  {t.confirmedFull}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#fef7e0] text-[#b06000]">
                  <Clock className="w-3 h-3" />
                  {t.estimatedFull}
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
                {locale === 'ko' ? conference.basisNote : conference.basisNoteEn || conference.basisNote}
              </span>
            </div>
          </div>

          {/* Main Milestones */}
          <div className="space-y-2">
            <div className="text-[12px] font-semibold text-[#5f6368] uppercase tracking-wider">
              {t.timelineHeader}
            </div>
            <div className="divide-y divide-[#f1f3f4] border border-[#e0e3eb] rounded-2xl overflow-hidden">
              {timelineRows.map((row) => {
                const meta = EVENT_TYPE_META[row.type];
                const clickable = Boolean(row.iso);
                return (
                  <div
                    key={row.key}
                    onClick={() => clickable && handleJumpDate(row.iso)}
                    className={`flex items-center justify-between px-4 py-2.5 text-[13px] transition-colors ${
                      clickable ? 'hover:bg-[#f8fafd] cursor-pointer' : 'opacity-50 bg-[#fafafa]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: meta.color }}
                      />
                      <span className="font-medium text-[#1f1f1f] truncate">{row.label}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 ml-2">
                      <span className="font-mono text-[13px] font-medium text-[#3c4043] text-right">
                        {row.timing ? deadlineKstLabel(row.timing) : row.dateText}
                        {row.timing && (
                          <span className="block text-[10px] text-[#5f6368]">
                            {deadlineOfficialLabel(row.timing)}
                          </span>
                        )}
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

          {/* Extra Tracks (Demo, Short, Student, Special, Industry, Workshop) */}
          {conference.extraTracks && conference.extraTracks.length > 0 && (
            <div className="space-y-2">
              <div className="text-[12px] font-semibold text-[#00695c] uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                {t.extraTracksHeader}
              </div>
              <div className="divide-y divide-[#f1f3f4] border border-[#b2dfdb] rounded-2xl overflow-hidden bg-[#f8fdfc]">
                {conference.extraTracks.map((tr) => {
                  const tm = TRACK_TYPE_META[tr.type];
                  const dday = diffDays(referenceDate, tr.deadline);
                  return (
                    <div
                      key={tr.id}
                      onClick={() => handleJumpDate(tr.deadline)}
                      className="flex items-center justify-between px-4 py-2.5 text-[12.5px] hover:bg-[#e0f2f1]/50 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="px-2 py-0.5 rounded-md text-[10.5px] font-bold shrink-0"
                          style={{ backgroundColor: tm.bg, color: tm.color }}
                        >
                          {locale === 'ko' ? tm.labelKo : tm.labelEn}
                        </span>
                        <span className="font-medium text-[#1f1f1f] truncate">
                          {locale === 'ko' ? tr.nameKo : tr.nameEn}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 ml-2">
                        <span className="font-mono text-[12.5px] font-semibold text-[#004d40] text-right">
                          {tr.deadlineTiming ? deadlineKstLabel(tr.deadlineTiming) : formatFullKoDate(tr.deadline)}
                          {tr.deadlineTiming && (
                            <span className="block text-[10px] text-[#5f6368]">
                              {deadlineOfficialLabel(tr.deadlineTiming)}
                            </span>
                          )}
                          {tr.abstractTiming && (
                            <span className="block text-[10px] text-[#5f6368]" title={deadlineOfficialLabel(tr.abstractTiming)}>
                              {locale === 'ko' ? '초록: ' : 'Abstract: '}{deadlineKstLabel(tr.abstractTiming)}
                            </span>
                          )}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${
                            dday < 0
                              ? 'bg-[#f1f3f4] text-[#70757a]'
                              : dday <= 60
                              ? 'bg-[#e0f2f1] text-[#00695c]'
                              : 'bg-[#e8f0fe] text-[#174ea6]'
                          }`}
                        >
                          {dday === 0 ? 'D-Day' : dday > 0 ? `D-${dday}` : `D+${Math.abs(dday)}`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Per-Track Acceptance Rates */}
          {conference.acceptanceRates && conference.acceptanceRates.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[12px] font-semibold text-[#174ea6] uppercase tracking-wider">
                <span className="inline-flex items-center gap-1.5">
                  <BarChart3 className="w-3.5 h-3.5" />
                  {locale === 'ko'
                    ? '트랙별 채택률 (Acceptance Rate)'
                    : 'Acceptance Rate by Track'}
                </span>
                <span className="text-[11px] font-normal text-[#5f6368] normal-case">
                  {conference.acceptanceRateYear}{' '}
                  {conference.acceptanceRateBasis === 'official'
                    ? locale === 'ko'
                      ? '공식 통계'
                      : 'official stats'
                    : locale === 'ko'
                    ? '예년 평균'
                    : 'historical avg'}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl border border-[#d2e3fc] bg-[#f8fbff] space-y-2">
                {conference.acceptanceRates.map((tr, idx) => {
                  const col = getRateColor(tr.rate);
                  return (
                    <div key={idx} className="space-y-0.5">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-medium text-[#1f1f1f]">
                          {locale === 'ko' ? tr.trackKo : tr.trackEn}
                          {(locale === 'ko' ? tr.noteKo : tr.noteEn) && (
                            <span className="text-[10.5px] text-[#5f6368] ml-1.5">
                              ({locale === 'ko' ? tr.noteKo : tr.noteEn})
                            </span>
                          )}
                        </span>
                        <span className="font-mono font-bold" style={{ color: col.text }}>
                          {tr.rate.toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-2 w-full bg-[#e8edf5] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, Math.max(3, tr.rate))}%`,
                            backgroundColor: col.bar,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Student Recommendation Box if curated */}
          {conference.recommendation && (
            <div className="p-3.5 rounded-2xl border border-[#a8dab5] bg-[#f4fbf6] space-y-1 text-[12.5px]">
              <div className="font-semibold text-[#137333] flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4" />
                {locale === 'ko'
                  ? '대학원생 · 학부생(3–4학년) 참가 가이드'
                  : 'Graduate / Undergrad (3rd–4th Yr) Guide'}
              </div>
              <p className="text-[#3c4043] leading-relaxed">
                {locale === 'ko'
                  ? conference.recommendation.reasonKo
                  : conference.recommendation.reasonEn}
              </p>
              <div className="text-[11.5px] font-medium text-[#137333]">
                {locale === 'ko' ? '추천 트랙: ' : 'Recommended Tracks: '}
                {locale === 'ko'
                  ? conference.recommendation.recommendedTracksKo
                  : conference.recommendation.recommendedTracksEn}
              </div>
            </div>
          )}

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
              {t.officialWebsite}
            </a>
            {(ms.submission || ms.conferenceStart) && (
              <button
                onClick={() => handleJumpDate(ms.submission || ms.conferenceStart)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-medium bg-[#1a73e8] hover:bg-[#1557b0] text-white shadow-xs transition-colors cursor-pointer"
              >
                <Calendar className="w-4 h-4" />
                {t.viewInMonthCal}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
