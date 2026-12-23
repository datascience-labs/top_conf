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
import {
  DOMAINS,
  DOMAIN_MAP,
  EVENT_TYPE_META,
  type Conference,
  type DomainId,
} from '../types/conference';
import {
  diffDays,
  formatFullKoDate,
  formatRangeKo,
} from '../utils/calendarUtils';

interface DashboardUpcomingViewProps {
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
  eventType: 'submission' | 'abstract' | 'rebuttal';
  dateIso: string;
  endDateIso?: string;
  dday: number;
}

export const DashboardUpcomingView: React.FC<DashboardUpcomingViewProps> = ({
  conferences,
  referenceDate,
  starredIds,
  onToggleStar,
  onSelectConference,
  onOpenMonth,
  onOpenDirectoryWithDomain,
}) => {
  const [selectedDomain, setSelectedDomain] = useState<DomainId | 'ALL'>('ALL');
  const [tierFilter, setTierFilter] = useState<'ALL' | 'IF4' | 'IF3' | 'IF12' | 'KIISE'>('ALL');
  const [includeRebuttalAndAbstract, setIncludeRebuttalAndAbstract] = useState(true);

  // Collect all items within 0..62 days (2 months) from referenceDate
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
      if (includeRebuttalAndAbstract && ms.abstract) {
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
      if (includeRebuttalAndAbstract && ms.rebuttalStart) {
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
    }
    return list.sort((a, b) => a.dday - b.dday || (b.conference.bk21If - a.conference.bk21If));
  }, [conferences, referenceDate, includeRebuttalAndAbstract]);

  const filteredUpcoming = useMemo(() => {
    return upcomingItems.filter((item) => {
      if (selectedDomain !== 'ALL' && item.conference.domain !== selectedDomain) return false;
      if (tierFilter === 'IF4' && item.conference.bk21If !== 4) return false;
      if (tierFilter === 'IF3' && item.conference.bk21If !== 3) return false;
      if (tierFilter === 'IF12' && !(item.conference.bk21If === 1 || item.conference.bk21If === 2))
        return false;
      if (tierFilter === 'KIISE' && item.conference.kiiseTier !== '최우수') return false;
      return true;
    });
  }, [upcomingItems, selectedDomain, tierFilter]);

  // Stats
  const stats = useMemo(() => {
    const total2027 = conferences.filter((c) => c.edition === 2027).length;
    const if4Count = new Set(conferences.filter((c) => c.bk21If === 4).map((c) => c.shortName)).size;
    const subWithin60 = conferences.filter((c) => {
      if (!c.milestones.submission) return false;
      const d = diffDays(referenceDate, c.milestones.submission);
      return d >= 0 && d <= 62;
    }).length;
    const seoulConfs = conferences.filter((c) => c.location.includes('🇰🇷'));
    return { total2027, if4Count, subWithin60, seoulConfs };
  }, [conferences, referenceDate]);

  // Domain counts (total & upcoming submission in 60 days)
  const domainStats = useMemo(() => {
    return DOMAINS.map((dom) => {
      const inDom = conferences.filter((c) => c.domain === dom.id);
      const uniqueShortNames = new Set(inDom.map((c) => c.shortName)).size;
      const upcomingSub = upcomingItems.filter(
        (u) => u.conference.domain === dom.id && u.eventType === 'submission'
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
            <div className="text-[12px] font-medium text-[#5f6368]">2달 이내 투고 마감</div>
            <div className="text-[28px] font-bold text-[#d93025] leading-tight mt-0.5">
              {stats.subWithin60}
              <span className="text-[14px] font-medium text-[#5f6368] ml-1">건</span>
            </div>
            <div className="text-[11px] text-[#70757a] mt-1">
              기준일 {formatFullKoDate(referenceDate)} ~ 60일 이내
            </div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[#fce8e6] flex items-center justify-center text-[#d93025]">
            <Flame className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#e0e3eb] p-4 shadow-2xs flex items-center justify-between">
          <div>
            <div className="text-[12px] font-medium text-[#5f6368]">BK21 IF 4 최우수 학회</div>
            <div className="text-[28px] font-bold text-[#1a73e8] leading-tight mt-0.5">
              {stats.if4Count}
              <span className="text-[14px] font-medium text-[#5f6368] ml-1">개 주요 학회</span>
            </div>
            <div className="text-[11px] text-[#70757a] mt-1">
              4단계 BK21 CS 분야 · KIISE 최우수
            </div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[#e8f0fe] flex items-center justify-center text-[#1a73e8]">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#e0e3eb] p-4 shadow-2xs flex items-center justify-between">
          <div>
            <div className="text-[12px] font-medium text-[#5f6368]">2027 전체 등록 사이클</div>
            <div className="text-[28px] font-bold text-[#1f1f1f] leading-tight mt-0.5">
              {conferences.length}
              <span className="text-[14px] font-medium text-[#5f6368] ml-1">개 일정</span>
            </div>
            <div className="text-[11px] text-[#70757a] mt-1">
              2027 개최 {stats.total2027}개 + 2028 하반기 투고 포함
            </div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[#e6f4ea] flex items-center justify-center text-[#0b8043]">
            <Calendar className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#1a73e8] to-[#174ea6] rounded-2xl p-4 shadow-xs text-white flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-blue-100">2027 국내(한국) 개최 하이라이트</span>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/20 font-semibold">
              {stats.seoulConfs.length}개 학회
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {stats.seoulConfs.slice(0, 4).map((c) => (
              <button
                key={c.id}
                onClick={() => onSelectConference(c)}
                className="px-2 py-0.5 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-semibold transition-colors cursor-pointer"
              >
                {c.acronym}
              </button>
            ))}
          </div>
          <div className="text-[11px] text-blue-100 mt-1.5">
            ICRA · NDSS · UbiComp 서울 개최 + KCC/KSC/KCSE
          </div>
        </div>
      </div>

      {/* Section 1: Category & Research Domains */}
      <section className="bg-white rounded-[22px] border border-[#e0e3eb] p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
          <div>
            <h2 className="text-[16px] font-semibold text-[#1f1f1f]">
              카테고리 및 연구 분야별 필터 (10개 CS 분야)
            </h2>
            <p className="text-[12px] text-[#5f6368]">
              분야를 클릭하면 아래 마감 임박 리스트가 즉시 필터링됩니다.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {selectedDomain !== 'ALL' && (
              <button
                onClick={() => setSelectedDomain('ALL')}
                className="text-[12px] font-medium text-[#1a73e8] hover:underline cursor-pointer"
              >
                전체 분야 보기
              </button>
            )}
            <button
              onClick={() => onOpenDirectoryWithDomain(selectedDomain)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[12px] font-medium bg-[#f1f3f4] hover:bg-[#e8edf5] text-[#1f1f1f] transition-colors cursor-pointer"
            >
              <span>전체 학회 리스트에서 보기</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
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
                      임박 {dom.upcomingSub}
                    </span>
                  )}
                </div>
                <div className="text-[13px] font-semibold text-[#1f1f1f] mt-1.5 truncate">
                  {dom.shortKo}
                </div>
                <div className="text-[11px] text-[#5f6368] truncate">{dom.labelKo}</div>
                <div className="text-[11px] font-medium text-[#70757a] mt-1">
                  주요 학회 {dom.total}개
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 2: Upcoming 2-Month Deadlines & Rebuttals */}
      <section className="bg-white rounded-[22px] border border-[#e0e3eb] overflow-hidden shadow-2xs">
        <div className="px-5 py-4 border-b border-[#eceff1] flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-[#d93025]" />
              <h2 className="text-[17px] font-semibold text-[#1f1f1f]">
                2달 이내 마감 임박 컨퍼런스 리스트
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[12px] font-bold bg-[#fce8e6] text-[#c5221f]">
                {filteredUpcoming.length}건
              </span>
            </div>
            <p className="text-[12px] text-[#5f6368] mt-0.5">
              기준일({formatFullKoDate(referenceDate)})로부터 60일 이내 도래하는 논문 마감·초록 마감·리버털 일정입니다.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-[#f1f3f4] p-0.5 rounded-full text-[12px]">
              {(
                [
                  { id: 'ALL', label: '전체 등급' },
                  { id: 'IF4', label: 'BK21 IF 4' },
                  { id: 'IF3', label: 'BK21 IF 3' },
                  { id: 'IF12', label: 'IF 1~2' },
                  { id: 'KIISE', label: '정보과학회 최우수' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTierFilter(t.id)}
                  className={`px-2.5 py-1 rounded-full font-medium transition-all cursor-pointer ${
                    tierFilter === t.id
                      ? 'bg-white text-[#1a73e8] shadow-2xs'
                      : 'text-[#5f6368] hover:text-[#1f1f1f]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-1.5 text-[12px] text-[#444746] px-3 py-1.5 rounded-full border border-[#dadce0] bg-white cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeRebuttalAndAbstract}
                onChange={(e) => setIncludeRebuttalAndAbstract(e.target.checked)}
                className="accent-[#1a73e8]"
              />
              초록·리버털 포함
            </label>
          </div>
        </div>

        {filteredUpcoming.length === 0 ? (
          <div className="py-16 text-center text-[#5f6368]">
            <p className="text-[14px] font-medium">
              선택한 조건에 해당하는 2달 이내 마감 일정이 없습니다.
            </p>
            <p className="text-[12px] mt-1">
              상단의 기준일을 변경하거나 분야·등급 필터를 초기화해보세요.
            </p>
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

              return (
                <div
                  key={item.id}
                  onClick={() => onSelectConference(conf)}
                  className="px-5 py-3.5 hover:bg-[#f8fafd] transition-colors flex flex-col md:flex-row md:items-center justify-between gap-3 cursor-pointer"
                >
                  {/* Left: D-Day + Type + Title */}
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                    <div
                      className={`w-[64px] shrink-0 text-center py-1.5 rounded-xl font-bold text-[13px] tracking-tight ${ddayBg}`}
                    >
                      {item.dday === 0 ? 'D-Day' : `D-${item.dday}`}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className="px-2 py-0.5 rounded-md text-[11px] font-bold"
                          style={{
                            backgroundColor: evMeta.bgSoft,
                            color: evMeta.textColor,
                          }}
                        >
                          {evMeta.shortTag} ·{' '}
                          {item.eventType === 'submission'
                            ? '투고 마감'
                            : item.eventType === 'abstract'
                            ? '초록 마감'
                            : '리버털'}
                        </span>

                        <span className="text-[15px] font-bold text-[#1f1f1f]">
                          {conf.acronym}
                        </span>

                        <span
                          className="px-2 py-0.5 rounded-full text-[11px] font-semibold"
                          style={{
                            backgroundColor: dom.bgLight,
                            color: dom.textDark,
                          }}
                        >
                          {dom.shortKo}
                        </span>

                        {conf.bk21If > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#1a73e8]/10 text-[#174ea6]">
                            BK21 IF {conf.bk21If}
                          </span>
                        )}

                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            conf.kiiseTier === '최우수'
                              ? 'bg-[#fce8e6] text-[#c5221f]'
                              : conf.kiiseTier === '우수'
                              ? 'bg-[#e6f4ea] text-[#137333]'
                              : 'bg-[#eceff1] text-[#37474f]'
                          }`}
                        >
                          KIISE {conf.kiiseTier}
                        </span>

                        {conf.dateStatus === 'confirmed' ? (
                          <span className="inline-flex items-center gap-0.5 text-[11px] text-[#137333]">
                            <CheckCircle2 className="w-3 h-3" /> 확정
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 text-[11px] text-[#b06000]">
                            <Clock className="w-3 h-3" /> 예상
                          </span>
                        )}
                      </div>

                      <div className="text-[12px] text-[#5f6368] mt-1 truncate">
                        {conf.fullName}
                        {conf.cycleNote ? ` · ${conf.cycleNote}` : ''}
                      </div>
                    </div>
                  </div>

                  {/* Right: Date + Location + Actions */}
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
                        title="구글 캘린더 월간 뷰로 바로 이동"
                      >
                        {m}월 캘린더 →
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleStar(conf.id);
                        }}
                        className="p-1.5 rounded-full hover:bg-[#e8edf5] transition-colors cursor-pointer"
                        title="관심 학회 등록"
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
