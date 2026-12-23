import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Calendar as CalendarIcon, Filter } from 'lucide-react';
import {
  DOMAINS,
  EVENT_TYPES_ORDER,
  EVENT_TYPE_META,
  type CalendarEvent,
  type Conference,
  type DomainId,
  type EventType,
} from '../types/conference';
import { formatShortKoDate } from '../utils/calendarUtils';

interface AnnualMonthsViewProps {
  year: number;
  events: CalendarEvent[];
  conferenceMap: Map<string, Conference>;
  onSelectMonth: (year: number, monthIndex: number) => void;
  onSelectConference: (conf: Conference) => void;
}

const MONTH_META = [
  { index: 0, ko: '1월', en: 'January' },
  { index: 1, ko: '2월', en: 'February' },
  { index: 2, ko: '3월', en: 'March' },
  { index: 3, ko: '4월', en: 'April' },
  { index: 4, ko: '5월', en: 'May' },
  { index: 5, ko: '6월', en: 'June' },
  { index: 6, ko: '7월', en: 'July' },
  { index: 7, ko: '8월', en: 'August' },
  { index: 8, ko: '9월', en: 'September' },
  { index: 9, ko: '10월', en: 'October' },
  { index: 10, ko: '11월', en: 'November' },
  { index: 11, ko: '12월', en: 'December' },
];

export const AnnualMonthsView: React.FC<AnnualMonthsViewProps> = ({
  year,
  events,
  conferenceMap,
  onSelectMonth,
  onSelectConference,
}) => {
  const [visibleTypes, setVisibleTypes] = useState<Set<EventType>>(
    new Set(['submission', 'rebuttal', 'conference', 'notification', 'custom'])
  );
  const [selectedDomain, setSelectedDomain] = useState<DomainId | 'ALL'>('ALL');
  const [onlyIf4, setOnlyIf4] = useState(false);

  const toggleType = (t: EventType) => {
    setVisibleTypes((prev) => {
      const next = new Set(prev);
      if (next.has(t)) {
        if (next.size > 1) next.delete(t);
      } else {
        next.add(t);
      }
      return next;
    });
  };

  const monthlyBuckets = useMemo(() => {
    return MONTH_META.map((m) => {
      const monthStr = `${year}-${String(m.index + 1).padStart(2, '0')}`;
      const monthStart = `${monthStr}-01`;
      const monthEnd = `${monthStr}-31`;

      const inMonth = events
        .filter((ev) => {
          if (!visibleTypes.has(ev.type)) return false;
          if (selectedDomain !== 'ALL' && ev.domain !== selectedDomain && ev.domain !== 'Custom')
            return false;
          if (onlyIf4 && ev.bk21If !== 4 && ev.domain !== 'Custom') return false;
          return ev.startDate <= monthEnd && ev.endDate >= monthStart;
        })
        .sort((a, b) => {
          if (a.startDate !== b.startDate) return a.startDate.localeCompare(b.startDate);
          const order: Record<EventType, number> = {
            submission: 0,
            abstract: 1,
            rebuttal: 2,
            conference: 3,
            notification: 4,
            custom: 5,
          };
          return order[a.type] - order[b.type];
        });

      const subCount = inMonth.filter((e) => e.type === 'submission').length;
      const rebCount = inMonth.filter((e) => e.type === 'rebuttal').length;
      const confCount = inMonth.filter((e) => e.type === 'conference').length;

      return {
        ...m,
        items: inMonth,
        subCount,
        rebCount,
        confCount,
      };
    });
  }, [year, events, visibleTypes, selectedDomain, onlyIf4]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Header + Color Legend & Filters */}
      <div className="bg-white rounded-[22px] border border-[#e0e3eb] p-4 sm:p-5 shadow-2xs space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[19px] font-semibold text-[#1f1f1f]">
              {year}년 연간 월별 학술대회 타임라인
            </h1>
            <p className="text-[12px] text-[#5f6368] mt-0.5">
              색상 배지로 <strong>SUBMISSION(투고 마감)</strong> · <strong>REBUTTAL(리버털)</strong> ·{' '}
              <strong>CONFERENCE(학회 행사)</strong>를 구분합니다.{' '}
              <span className="text-[#1a73e8] font-medium">
                원하는 월을 클릭하면 구글 캘린더 스타일 월간 뷰가 열립니다.
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 text-[12px] text-[#444746] bg-[#f1f3f4] px-3 py-1.5 rounded-full">
              <Filter className="w-3.5 h-3.5 text-[#5f6368]" />
              <select
                value={selectedDomain}
                onChange={(e) => setSelectedDomain(e.target.value as DomainId | 'ALL')}
                className="bg-transparent font-medium outline-none cursor-pointer"
              >
                <option value="ALL">전체 CS 분야</option>
                {DOMAINS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.shortKo} ({d.labelKo})
                  </option>
                ))}
              </select>
            </div>

            <label className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#174ea6] bg-[#e8f0fe] px-3 py-1.5 rounded-full cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyIf4}
                onChange={(e) => setOnlyIf4(e.target.checked)}
                className="accent-[#1a73e8]"
              />
              BK21 IF 4만 보기
            </label>
          </div>
        </div>

        {/* Interactive Color Legend Toggles */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#f1f3f4]">
          <span className="text-[11px] font-semibold text-[#5f6368] mr-1">일정 색상 필터:</span>
          {EVENT_TYPES_ORDER.map((typeKey) => {
            const meta = EVENT_TYPE_META[typeKey];
            const active = visibleTypes.has(typeKey);
            return (
              <button
                key={typeKey}
                onClick={() => toggleType(typeKey)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-medium border transition-all cursor-pointer ${
                  active ? 'shadow-2xs' : 'opacity-40 bg-white border-[#dadce0] text-[#5f6368]'
                }`}
                style={
                  active
                    ? {
                        backgroundColor: meta.bgSoft,
                        borderColor: meta.borderColor,
                        color: meta.textColor,
                      }
                    : undefined
                }
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: meta.color }}
                />
                <span>{meta.shortTag}</span>
                <span className="hidden sm:inline opacity-80">
                  {typeKey === 'submission'
                    ? '투고 마감'
                    : typeKey === 'abstract'
                    ? '초록 마감'
                    : typeKey === 'rebuttal'
                    ? '리버털'
                    : typeKey === 'notification'
                    ? '합격 통보'
                    : typeKey === 'conference'
                    ? '학회 행사'
                    : '내 일정'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 12 Month Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {monthlyBuckets.map((month) => (
          <div
            key={month.index}
            className="bg-white rounded-[22px] border border-[#dadce0] hover:border-[#1a73e8] hover:shadow-md transition-all flex flex-col overflow-hidden group"
          >
            {/* Clickable Month Header -> Jumps to Google Calendar Month View */}
            <button
              onClick={() => onSelectMonth(year, month.index)}
              className="w-full px-4 py-3.5 bg-[#f8fafd] group-hover:bg-[#edf3fe] border-b border-[#e0e3eb] flex items-center justify-between transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white border border-[#dadce0] group-hover:border-[#1a73e8] flex flex-col items-center justify-center shadow-2xs">
                  <span className="text-[9px] font-bold text-[#1a73e8] uppercase leading-none">
                    {month.en.slice(0, 3)}
                  </span>
                  <span className="text-[14px] font-bold text-[#1f1f1f] leading-tight">
                    {month.index + 1}
                  </span>
                </div>
                <div>
                  <div className="text-[15px] font-bold text-[#1f1f1f] flex items-center gap-1.5">
                    <span>
                      {year}년 {month.ko}
                    </span>
                    <span className="text-[12px] font-normal text-[#5f6368]">{month.en}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] mt-0.5">
                    <span className="text-[#c5221f] font-semibold">마감 {month.subCount}</span>
                    <span className="text-[#dadce0]">·</span>
                    <span className="text-[#6a1b9a] font-semibold">리버털 {month.rebCount}</span>
                    <span className="text-[#dadce0]">·</span>
                    <span className="text-[#137333] font-semibold">행사 {month.confCount}</span>
                  </div>
                </div>
              </div>

              <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-white border border-[#dadce0] text-[#1a73e8] group-hover:bg-[#1a73e8] group-hover:text-white group-hover:border-[#1a73e8] transition-colors">
                <CalendarIcon className="w-3 h-3" />
                <span>구글 캘린더</span>
                <ArrowUpRight className="w-3 h-3" />
              </div>
            </button>

            {/* Color-coded Monthly Events List */}
            <div className="p-3 space-y-1.5 max-h-[300px] overflow-y-auto flex-1">
              {month.items.length === 0 ? (
                <div className="py-10 text-center text-[12px] text-[#80868b]">
                  선택된 필터에 해당하는 일정이 없습니다.
                </div>
              ) : (
                month.items.map((ev) => {
                  const meta = EVENT_TYPE_META[ev.type];
                  const conf = ev.conferenceId ? conferenceMap.get(ev.conferenceId) : undefined;
                  const dateLabel =
                    ev.startDate !== ev.endDate
                      ? `${formatShortKoDate(ev.startDate)}–${formatShortKoDate(ev.endDate)}`
                      : formatShortKoDate(ev.startDate);

                  return (
                    <div
                      key={ev.id}
                      onClick={() => {
                        if (conf) onSelectConference(conf);
                        else onSelectMonth(year, month.index);
                      }}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl hover:bg-[#f1f3f4] transition-colors cursor-pointer text-[12px]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 text-white"
                          style={{ backgroundColor: meta.color }}
                        >
                          {meta.shortTag}
                        </span>
                        <span className="font-semibold text-[#1f1f1f] truncate">
                          {ev.acronym}
                        </span>
                        {ev.bk21If === 4 && (
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-[#e8f0fe] text-[#174ea6] shrink-0">
                            IF4
                          </span>
                        )}
                        {ev.isEstimated && (
                          <span
                            className="text-[10px] text-[#b06000] shrink-0"
                            title="2026 일정 기반 예상"
                          >
                            (예상)
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[11px] text-[#5f6368] shrink-0">
                        {dateLabel}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
