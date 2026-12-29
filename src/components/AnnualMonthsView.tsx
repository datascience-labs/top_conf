import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Calendar as CalendarIcon, Filter } from 'lucide-react';
import { MONTH_NAMES, UI_TEXT } from '../i18n/translations';
import {
  DOMAINS,
  EVENT_TYPES_ORDER,
  EVENT_TYPE_META,
  type CalendarEvent,
  type Conference,
  type DomainId,
  type EventType,
  type Locale,
} from '../types/conference';
import { formatShortKoDate } from '../utils/calendarUtils';

interface AnnualMonthsViewProps {
  locale: Locale;
  year: number;
  events: CalendarEvent[];
  conferenceMap: Map<string, Conference>;
  onSelectMonth: (year: number, monthIndex: number) => void;
  onSelectConference: (conf: Conference) => void;
}

export const AnnualMonthsView: React.FC<AnnualMonthsViewProps> = ({
  locale,
  year,
  events,
  conferenceMap,
  onSelectMonth,
  onSelectConference,
}) => {
  const t = UI_TEXT[locale];
  const [visibleTypes, setVisibleTypes] = useState<Set<EventType>>(
    new Set(['submission', 'track', 'rebuttal', 'conference', 'notification', 'camera-ready', 'custom'])
  );
  const [selectedDomain, setSelectedDomain] = useState<DomainId | 'ALL'>('ALL');
  const [onlyTopTier, setOnlyTopTier] = useState(false);

  const toggleType = (typeKey: EventType) => {
    setVisibleTypes((prev) => {
      const next = new Set(prev);
      if (next.has(typeKey)) {
        if (next.size > 1) next.delete(typeKey);
      } else {
        next.add(typeKey);
      }
      return next;
    });
  };

  const monthlyBuckets = useMemo(() => {
    return Array.from({ length: 12 }, (_, index) => {
      const monthStr = `${year}-${String(index + 1).padStart(2, '0')}`;
      const monthStart = `${monthStr}-01`;
      const monthEnd = `${monthStr}-31`;

      const inMonth = events
        .filter((ev) => {
          if (!visibleTypes.has(ev.type)) return false;
          if (selectedDomain !== 'ALL' && ev.domain !== selectedDomain && ev.domain !== 'Custom')
            return false;
          if (
            onlyTopTier &&
            ev.bk21If !== 4 &&
            ev.coreRank !== 'A*' &&
            ev.domain !== 'Custom'
          )
            return false;
          return ev.startDate <= monthEnd && ev.endDate >= monthStart;
        })
        .sort((a, b) => {
          if (a.startDate !== b.startDate) return a.startDate.localeCompare(b.startDate);
          const order: Record<EventType, number> = {
            submission: 0,
            track: 1,
            abstract: 2,
            rebuttal: 3,
            conference: 4,
            notification: 5,
            'camera-ready': 6,
            custom: 7,
          };
          return order[a.type] - order[b.type];
        });

      return {
        index,
        ko: MONTH_NAMES.ko[index],
        en: MONTH_NAMES.en[index],
        items: inMonth,
        subCount: inMonth.filter((e) => e.type === 'submission').length,
        trackCount: inMonth.filter((e) => e.type === 'track').length,
        rebCount: inMonth.filter((e) => e.type === 'rebuttal').length,
        confCount: inMonth.filter((e) => e.type === 'conference').length,
      };
    });
  }, [year, events, visibleTypes, selectedDomain, onlyTopTier]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Header + Color Legend & Filters */}
      <div className="bg-white rounded-[22px] border border-[#e0e3eb] p-4 sm:p-5 shadow-2xs space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[19px] font-semibold text-[#1f1f1f]">
              {year}
              {t.annualTitle}
            </h1>
            <p className="text-[12px] text-[#5f6368] mt-0.5">{t.annualSub}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 text-[12px] text-[#444746] bg-[#f1f3f4] px-3 py-1.5 rounded-full">
              <Filter className="w-3.5 h-3.5 text-[#5f6368]" />
              <select
                value={selectedDomain}
                onChange={(e) => setSelectedDomain(e.target.value as DomainId | 'ALL')}
                className="bg-transparent font-medium outline-none cursor-pointer"
              >
                <option value="ALL">{t.allDomainsOpt}</option>
                {DOMAINS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {locale === 'ko' ? `${d.shortKo} (${d.labelKo})` : d.labelEn}
                  </option>
                ))}
              </select>
            </div>

            <label className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#174ea6] bg-[#e8f0fe] px-3 py-1.5 rounded-full cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyTopTier}
                onChange={(e) => setOnlyTopTier(e.target.checked)}
                className="accent-[#1a73e8]"
              />
              {t.onlyTopTier}
            </label>
          </div>
        </div>

        {/* Interactive Color Legend Toggles */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#f1f3f4]">
          <span className="text-[11px] font-semibold text-[#5f6368] mr-1">
            {t.colorFilterLabel}
          </span>
          {EVENT_TYPES_ORDER.map((typeKey) => {
            const meta = EVENT_TYPE_META[typeKey];
            const active = visibleTypes.has(typeKey);
            return (
              <button
                key={typeKey}
                onClick={() => toggleType(typeKey)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-medium border transition-all cursor-pointer ${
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
                <span className="hidden sm:inline opacity-85">
                  {locale === 'ko'
                    ? meta.labelKo.split(' (')[0]
                    : meta.labelEn.split(' (')[0]}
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
                      {locale === 'ko' ? `${year}년 ${month.ko}` : `${month.en} ${year}`}
                    </span>
                    {locale === 'ko' && (
                      <span className="text-[12px] font-normal text-[#5f6368]">{month.en}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] mt-0.5 flex-wrap">
                    <span className="text-[#c5221f] font-semibold">
                      {t.countSub} {month.subCount}
                    </span>
                    <span className="text-[#dadce0]">·</span>
                    <span className="text-[#00695c] font-semibold">
                      {t.countTrack} {month.trackCount}
                    </span>
                    <span className="text-[#dadce0]">·</span>
                    <span className="text-[#6a1b9a] font-semibold">
                      {t.countReb} {month.rebCount}
                    </span>
                    <span className="text-[#dadce0]">·</span>
                    <span className="text-[#137333] font-semibold">
                      {t.countConf} {month.confCount}
                    </span>
                  </div>
                </div>
              </div>

              <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-white border border-[#dadce0] text-[#1a73e8] group-hover:bg-[#1a73e8] group-hover:text-white group-hover:border-[#1a73e8] transition-colors shrink-0">
                <CalendarIcon className="w-3 h-3" />
                <span>{t.gcalButton}</span>
                <ArrowUpRight className="w-3 h-3" />
              </div>
            </button>

            <div className="p-3 space-y-1.5 max-h-[300px] overflow-y-auto flex-1">
              {month.items.length === 0 ? (
                <div className="py-10 text-center text-[12px] text-[#80868b]">{t.noMonthEvents}</div>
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
                        <span className="font-semibold text-[#1f1f1f] truncate">{ev.acronym}</span>
                        {ev.coreRank === 'A*' && (
                          <span className="text-[9.5px] font-bold px-1 py-0.2 rounded bg-[#f3e8fd] text-[#681da8] shrink-0">
                            A*
                          </span>
                        )}
                        {ev.isEstimated && (
                          <span className="text-[10px] text-[#b06000] shrink-0">
                            ({t.estimated})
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
