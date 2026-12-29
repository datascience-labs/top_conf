import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Flame,
  MapPin,
  Sparkles,
  Star,
} from 'lucide-react';
import { formatKiiseTier, MONTH_NAMES, UI_TEXT } from '../i18n/translations';
import {
  DOMAINS,
  DOMAIN_MAP,
  EVENT_TYPE_META,
  TRACK_TYPE_META,
  type Conference,
  type DomainId,
  type Locale,
  type TrackType,
} from '../types/conference';
import { diffDays, formatFullKoDate, formatRangeKo } from '../utils/calendarUtils';

interface DashboardUpcomingViewProps {
  locale: Locale;
  conferences: Conference[];
  referenceDate: string;
  starredIds: Set<string>;
  onToggleStar: (id: string) => void;
  onSelectConference: (conf: Conference) => void;
  onOpenMonth: (year: number, monthIndex: number) => void;
  onOpenDirectoryWithDomain: (domain: DomainId | 'ALL') => void;
}

interface UpcomingDeadlineItem {
  id: string;
  conference: Conference;
  eventType: 'submission' | 'abstract' | 'rebuttal' | 'camera-ready' | 'track';
  trackType?: TrackType;
  trackLabel?: string;
  dateIso: string;
  endDateIso?: string;
  dday: number;
}

export const DashboardUpcomingView: React.FC<DashboardUpcomingViewProps> = ({
  locale,
  conferences,
  referenceDate,
  starredIds,
  onToggleStar,
  onSelectConference,
  onOpenMonth,
  onOpenDirectoryWithDomain,
}) => {
  const t = UI_TEXT[locale];
  const [selectedDomain, setSelectedDomain] = useState<DomainId | 'ALL'>('ALL');
  const [tierFilter, setTierFilter] = useState<
    'ALL' | 'IF4' | 'CORE_ASTAR' | 'CCF_A' | 'DOMESTIC'
  >('ALL');
  const [includeAux, setIncludeAux] = useState(true);

  const upcomingItems = useMemo(() => {
    const list: UpcomingDeadlineItem[] = [];
    for (const conf of conferences) {
      const ms = conf.milestones;
      if (ms.submission) {
        const d = diffDays(referenceDate, ms.submission);
        if (d >= 0 && d <= 62) {
          list.push({
            id: `${conf.id}-sub`,
            conference: conf,
            eventType: 'submission',
            dateIso: ms.submission,
            dday: d,
          });
        }
      }
      if (includeAux && ms.abstract) {
        const d = diffDays(referenceDate, ms.abstract);
        if (d >= 0 && d <= 62) {
          list.push({
            id: `${conf.id}-abs`,
            conference: conf,
            eventType: 'abstract',
            dateIso: ms.abstract,
            dday: d,
          });
        }
      }
      if (includeAux && ms.rebuttalStart) {
        const d = diffDays(referenceDate, ms.rebuttalStart);
        if (d >= 0 && d <= 62) {
          list.push({
            id: `${conf.id}-reb`,
            conference: conf,
            eventType: 'rebuttal',
            dateIso: ms.rebuttalStart,
            endDateIso: ms.rebuttalEnd,
            dday: d,
          });
        }
      }
      if (includeAux && ms.cameraReady) {
        const d = diffDays(referenceDate, ms.cameraReady);
        if (d >= 0 && d <= 62) {
          list.push({
            id: `${conf.id}-cr`,
            conference: conf,
            eventType: 'camera-ready',
            dateIso: ms.cameraReady,
            dday: d,
          });
        }
      }
      if (includeAux && conf.extraTracks) {
        for (const tr of conf.extraTracks) {
          if (tr.abstractDeadline && tr.abstractTiming) {
            const d = diffDays(referenceDate, tr.abstractDeadline);
            if (d >= 0 && d <= 62) {
              list.push({
                id: `${conf.id}-trk-${tr.id}-abs`,
                conference: conf,
                eventType: 'track',
                trackType: tr.type,
                trackLabel: `${locale === 'ko' ? tr.nameKo : tr.nameEn} ${locale === 'ko' ? '초록 마감' : 'Abstract Deadline'}`,
                dateIso: tr.abstractDeadline,
                dday: d,
              });
            }
          }
          const d = diffDays(referenceDate, tr.deadline);
          if (d >= 0 && d <= 62) {
            list.push({
              id: `${conf.id}-trk-${tr.id}`,
              conference: conf,
              eventType: 'track',
              trackType: tr.type,
              trackLabel: locale === 'ko' ? tr.nameKo : tr.nameEn,
              dateIso: tr.deadline,
              dday: d,
            });
          }
        }
      }
    }
    return list.sort((a, b) => a.dday - b.dday || b.conference.bk21If - a.conference.bk21If);
  }, [conferences, referenceDate, includeAux, locale]);

  const filteredUpcoming = useMemo(() => {
    return upcomingItems.filter((item) => {
      if (selectedDomain !== 'ALL' && item.conference.domain !== selectedDomain) return false;
      if (tierFilter === 'IF4' && item.conference.bk21If !== 4) return false;
      if (tierFilter === 'CORE_ASTAR' && item.conference.coreRank !== 'A*') return false;
      if (tierFilter === 'CCF_A' && item.conference.ccfRank !== 'A') return false;
      if (tierFilter === 'DOMESTIC' && item.conference.domain !== 'Domestic') return false;
      return true;
    });
  }, [upcomingItems, selectedDomain, tierFilter]);

  const stats = useMemo(() => {
    const topTierCount = new Set(
      conferences
        .filter((c) => c.bk21If === 4 || c.coreRank === 'A*' || c.ccfRank === 'A')
        .map((c) => c.shortName)
    ).size;
    const subWithin60 = conferences.filter((c) => {
      if (!c.milestones.submission) return false;
      const d = diffDays(referenceDate, c.milestones.submission);
      return d >= 0 && d <= 62;
    }).length;
    const koreaConfs = conferences.filter(
      (c) => c.location.includes('🇰🇷') || c.domain === 'Domestic'
    );
    return { topTierCount, subWithin60, koreaConfs };
  }, [conferences, referenceDate]);

  const domainStats = useMemo(() => {
    return DOMAINS.map((dom) => {
      const inDom = conferences.filter((c) => c.domain === dom.id);
      const uniqueShortNames = new Set(inDom.map((c) => c.shortName)).size;
      const upcomingSub = upcomingItems.filter(
        (u) =>
          u.conference.domain === dom.id &&
          (u.eventType === 'submission' || u.eventType === 'track')
      ).length;
      return {
        ...dom,
        total: uniqueShortNames,
        upcomingSub,
      };
    });
  }, [conferences, upcomingItems]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-6">
      {/* Top KPI Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl border border-[#e0e3eb] p-4 shadow-2xs flex items-center justify-between">
          <div>
            <div className="text-[12px] font-medium text-[#5f6368]">{t.kpiSub60}</div>
            <div className="text-[28px] font-bold text-[#d93025] leading-tight mt-0.5">
              {stats.subWithin60}
              <span className="text-[14px] font-medium text-[#5f6368] ml-1">{t.kpiSub60Unit}</span>
            </div>
            <div className="text-[11px] text-[#70757a] mt-1">
              {formatFullKoDate(referenceDate)} · {t.kpiSub60Sub}
            </div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[#fce8e6] flex items-center justify-center text-[#d93025]">
            <Flame className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#e0e3eb] p-4 shadow-2xs flex items-center justify-between">
          <div>
            <div className="text-[12px] font-medium text-[#5f6368]">{t.kpiTopTier}</div>
            <div className="text-[28px] font-bold text-[#1a73e8] leading-tight mt-0.5">
              {stats.topTierCount}
              <span className="text-[14px] font-medium text-[#5f6368] ml-1">
                {t.kpiTopTierUnit}
              </span>
            </div>
            <div className="text-[11px] text-[#70757a] mt-1">{t.kpiTopTierSub}</div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[#e8f0fe] flex items-center justify-center text-[#1a73e8]">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#e0e3eb] p-4 shadow-2xs flex items-center justify-between">
          <div>
            <div className="text-[12px] font-medium text-[#5f6368]">{t.kpiTotal}</div>
            <div className="text-[28px] font-bold text-[#1f1f1f] leading-tight mt-0.5">
              {conferences.length}
              <span className="text-[14px] font-medium text-[#5f6368] ml-1">{t.kpiTotalUnit}</span>
            </div>
            <div className="text-[11px] text-[#70757a] mt-1">{t.kpiTotalSub}</div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[#e6f4ea] flex items-center justify-center text-[#0b8043]">
            <Calendar className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#1a73e8] to-[#174ea6] rounded-2xl p-4 shadow-xs text-white flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-blue-100">{t.kpiKorea}</span>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/20 font-semibold">
              {stats.koreaConfs.length} {t.kpiKoreaUnit}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {stats.koreaConfs.slice(0, 5).map((c) => (
              <button
                key={c.id}
                onClick={() => onSelectConference(c)}
                className="px-2 py-0.5 rounded-lg bg-white/15 hover:bg-white/25 text-[10.5px] font-semibold transition-colors cursor-pointer"
              >
                {c.acronym}
              </button>
            ))}
          </div>
          <div className="text-[10.5px] text-blue-100 mt-1.5 truncate">{t.kpiKoreaSub}</div>
        </div>
      </div>

      {/* Section 1: Category & Research Domains */}
      <section className="bg-white rounded-[22px] border border-[#e0e3eb] p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
          <div>
            <h2 className="text-[16px] font-semibold text-[#1f1f1f]">{t.domainSectionTitle}</h2>
            <p className="text-[12px] text-[#5f6368]">{t.domainSectionSub}</p>
          </div>
          <div className="flex items-center gap-2">
            {selectedDomain !== 'ALL' && (
              <button
                onClick={() => setSelectedDomain('ALL')}
                className="text-[12px] font-medium text-[#1a73e8] hover:underline cursor-pointer"
              >
                {t.showAllDomains}
              </button>
            )}
            <button
              onClick={() => onOpenDirectoryWithDomain(selectedDomain)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[12px] font-medium bg-[#f1f3f4] hover:bg-[#e8edf5] text-[#1f1f1f] transition-colors cursor-pointer"
            >
              <span>{t.openInDirectory}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
          {domainStats.map((dom) => {
            const active = selectedDomain === dom.id;
            return (
              <button
                key={dom.id}
                onClick={() => setSelectedDomain(active ? 'ALL' : dom.id)}
                className={`text-left p-3 rounded-2xl border transition-all cursor-pointer ${
                  active
                    ? 'ring-2 ring-offset-1 shadow-xs'
                    : 'bg-[#fafbfd] hover:bg-white border-[#e0e3eb]'
                }`}
                style={
                  active
                    ? {
                        backgroundColor: dom.bgLight,
                        borderColor: dom.color,
                      }
                    : undefined
                }
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: dom.color }}
                  />
                  {dom.upcomingSub > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#fce8e6] text-[#c5221f]">
                      {t.urgentBadge} {dom.upcomingSub}
                    </span>
                  )}
                </div>
                <div className="text-[13px] font-semibold text-[#1f1f1f] mt-1.5 truncate">
                  {locale === 'ko' ? dom.shortKo : dom.shortEn}
                </div>
                <div className="text-[11px] text-[#5f6368] truncate">
                  {locale === 'ko' ? dom.labelKo : dom.labelEn}
                </div>
                <div className="text-[11px] font-medium text-[#70757a] mt-1">
                  {dom.total} {t.majorConfsCount}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 2: Upcoming 2-Month Deadlines */}
      <section className="bg-white rounded-[22px] border border-[#e0e3eb] overflow-hidden shadow-2xs">
        <div className="px-5 py-4 border-b border-[#eceff1] flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-[#d93025]" />
              <h2 className="text-[17px] font-semibold text-[#1f1f1f]">{t.upcomingTitle}</h2>
              <span className="px-2.5 py-0.5 rounded-full text-[12px] font-bold bg-[#fce8e6] text-[#c5221f]">
                {filteredUpcoming.length}
              </span>
            </div>
            <p className="text-[12px] text-[#5f6368] mt-0.5">{t.upcomingSub}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-[#f1f3f4] p-0.5 rounded-full text-[12px]">
              {(
                [
                  { id: 'ALL', label: t.allGrades },
                  { id: 'IF4', label: 'BK21 IF 4' },
                  { id: 'CORE_ASTAR', label: 'CORE A*' },
                  { id: 'CCF_A', label: 'CCF A' },
                  { id: 'DOMESTIC', label: locale === 'ko' ? '국내 학회' : 'KR Domestic' },
                ] as const
              ).map((tf) => (
                <button
                  key={tf.id}
                  onClick={() => setTierFilter(tf.id)}
                  className={`px-2.5 py-1 rounded-full font-medium transition-all cursor-pointer ${
                    tierFilter === tf.id
                      ? 'bg-white text-[#1a73e8] shadow-2xs'
                      : 'text-[#5f6368] hover:text-[#1f1f1f]'
                  }`}
                >
                  {tf.label}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-1.5 text-[12px] text-[#444746] px-3 py-1.5 rounded-full border border-[#dadce0] bg-white cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeAux}
                onChange={(e) => setIncludeAux(e.target.checked)}
                className="accent-[#1a73e8]"
              />
              {t.includeAux}
            </label>
          </div>
        </div>

        {filteredUpcoming.length === 0 ? (
          <div className="py-16 text-center text-[#5f6368]">
            <p className="text-[14px] font-medium">{t.noUpcoming}</p>
            <p className="text-[12px] mt-1">{t.noUpcomingHint}</p>
          </div>
        ) : (
          <div className="divide-y divide-[#f1f3f4]">
            {filteredUpcoming.map((item) => {
              const conf = item.conference;
              const dom = DOMAIN_MAP[conf.domain];
              const evMeta = EVENT_TYPE_META[item.eventType];
              const isStarred = starredIds.has(conf.id);
              const [y, m] = item.dateIso.split('-').map(Number);

              const ddayBg =
                item.dday <= 14
                  ? 'bg-[#d93025] text-white'
                  : item.dday <= 30
                  ? 'bg-[#f29900] text-white'
                  : 'bg-[#e8f0fe] text-[#174ea6]';

              const typeBadgeLabel =
                item.eventType === 'track' && item.trackType
                  ? `TRK · ${
                      locale === 'ko'
                        ? TRACK_TYPE_META[item.trackType].labelKo
                        : TRACK_TYPE_META[item.trackType].labelEn
                    }`
                  : `${evMeta.shortTag} · ${
                      item.eventType === 'submission'
                        ? locale === 'ko'
                          ? '투고 마감'
                          : 'Submission'
                        : item.eventType === 'abstract'
                        ? locale === 'ko'
                          ? '초록 마감'
                          : 'Abstract'
                        : item.eventType === 'camera-ready'
                        ? locale === 'ko' ? '최종본 마감' : 'Camera-ready'
                        : locale === 'ko'
                        ? '리버털'
                        : 'Rebuttal'
                    }`;

              return (
                <div
                  key={item.id}
                  onClick={() => onSelectConference(conf)}
                  className="px-5 py-3.5 hover:bg-[#f8fafd] transition-colors flex flex-col md:flex-row md:items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                    <div
                      className={`w-[64px] shrink-0 text-center py-1.5 rounded-xl font-bold text-[13px] tracking-tight ${ddayBg}`}
                    >
                      {item.dday === 0 ? 'D-Day' : `D-${item.dday}`}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className="px-2 py-0.5 rounded-md text-[11px] font-bold"
                          style={{
                            backgroundColor: evMeta.bgSoft,
                            color: evMeta.textColor,
                          }}
                        >
                          {typeBadgeLabel}
                        </span>

                        <span className="text-[15px] font-bold text-[#1f1f1f]">{conf.acronym}</span>

                        <span
                          className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold"
                          style={{
                            backgroundColor: dom.bgLight,
                            color: dom.textDark,
                          }}
                        >
                          {locale === 'ko' ? dom.shortKo : dom.shortEn}
                        </span>

                        {conf.bk21If > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full text-[10.5px] font-bold bg-[#1a73e8]/10 text-[#174ea6]">
                            BK21 IF {conf.bk21If}
                          </span>
                        )}

                        {conf.coreRank !== 'N/A' && (
                          <span className="px-1.5 py-0.5 rounded-full text-[10.5px] font-bold bg-[#f3e8fd] text-[#681da8]">
                            CORE {conf.coreRank}
                          </span>
                        )}

                        {conf.ccfRank !== 'N/A' && (
                          <span className="px-1.5 py-0.5 rounded-full text-[10.5px] font-bold bg-[#e0f2f1] text-[#00695c]">
                            CCF {conf.ccfRank}
                          </span>
                        )}

                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${
                            conf.kiiseTier === '최우수'
                              ? 'bg-[#fce8e6] text-[#c5221f]'
                              : conf.kiiseTier === '우수'
                              ? 'bg-[#e6f4ea] text-[#137333]'
                              : 'bg-[#eceff1] text-[#37474f]'
                          }`}
                        >
                          {formatKiiseTier(conf.kiiseTier, locale)}
                        </span>

                        {conf.dateStatus === 'confirmed' ? (
                          <span className="inline-flex items-center gap-0.5 text-[11px] text-[#137333]">
                            <CheckCircle2 className="w-3 h-3" /> {t.confirmed}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 text-[11px] text-[#b06000]">
                            <Clock className="w-3 h-3" /> {t.estimated}
                          </span>
                        )}
                      </div>

                      <div className="text-[12px] text-[#5f6368] mt-1 truncate">
                        {item.trackLabel ? `${item.trackLabel} · ` : ''}
                        {conf.fullName}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-3 shrink-0 pl-[78px] md:pl-0">
                    <div className="text-left md:text-right">
                      <div className="font-mono text-[13px] font-semibold text-[#1f1f1f]">
                        {item.endDateIso
                          ? formatRangeKo(item.dateIso, item.endDateIso)
                          : formatFullKoDate(item.dateIso)}
                      </div>
                      <div className="text-[11px] text-[#5f6368] inline-flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3" />
                        <span>{conf.location}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenMonth(y, m - 1);
                        }}
                        className="px-2.5 py-1.5 rounded-full text-[11px] font-medium bg-[#e8f0fe] hover:bg-[#d2e3fc] text-[#174ea6] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {locale === 'ko'
                          ? `${m}${t.monthCalendarJump}`
                          : `${MONTH_NAMES.en[m - 1].slice(0, 3)}${t.monthCalendarJump}`}
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleStar(conf.id);
                        }}
                        className="p-1.5 rounded-full hover:bg-[#e8edf5] transition-colors cursor-pointer"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            isStarred ? 'fill-[#f9ab00] text-[#f9ab00]' : 'text-[#9aa0a6]'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
