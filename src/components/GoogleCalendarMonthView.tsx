import React, { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  LayoutGrid,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  DOMAINS,
  EVENT_TYPES_ORDER,
  EVENT_TYPE_META,
  type CalendarEvent,
  type Conference,
  type DomainId,
  type EventType,
} from '../types/conference';
import {
  buildMonthGrid,
  formatFullKoDate,
  formatRangeKo,
  layoutWeekEvents,
} from '../utils/calendarUtils';

interface GoogleCalendarMonthViewProps {
  year: number;
  monthIndex: number; // 0-11
  referenceDate: string;
  events: CalendarEvent[];
  conferenceMap: Map<string, Conference>;
  sidebarOpen: boolean;
  searchQuery: string;
  onChangeSearch: (q: string) => void;
  onSelectMonth: (year: number, monthIndex: number) => void;
  onSelectConference: (conf: Conference) => void;
  onOpenCreateEvent: (dateIso: string) => void;
  onDeleteCustomEvent: (id: string) => void;
  onJumpAnnualMonths: () => void;
  onExportMonthICS: (monthEvents: CalendarEvent[]) => void;
  starredOnly: boolean;
  onToggleStarredOnly: () => void;
}

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MINI_WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const MAX_LANES_5_WEEKS = 4;
const MAX_LANES_6_WEEKS = 3;
const LANE_HEIGHT_PX = 21;

export const GoogleCalendarMonthView: React.FC<GoogleCalendarMonthViewProps> = ({
  year,
  monthIndex,
  referenceDate,
  events,
  conferenceMap,
  sidebarOpen,
  searchQuery,
  onChangeSearch,
  onSelectMonth,
  onSelectConference,
  onOpenCreateEvent,
  onDeleteCustomEvent,
  onJumpAnnualMonths,
  onExportMonthICS,
  starredOnly,
  onToggleStarredOnly,
}) => {
  // Sidebar local calendar filters (Google Calendar "My calendars" & "Other calendars")
  const [enabledTypes, setEnabledTypes] = useState<Set<EventType>>(
    new Set(['submission', 'abstract', 'rebuttal', 'notification', 'conference', 'custom'])
  );
  const [enabledDomains, setEnabledDomains] = useState<Set<DomainId>>(
    new Set(DOMAINS.map((d) => d.id))
  );
  const [enabledIfs, setEnabledIfs] = useState<Set<number>>(new Set([4, 3, 2, 1, 0]));

  const [myCalExpanded, setMyCalExpanded] = useState(true);
  const [ifExpanded, setIfExpanded] = useState(true);
  const [domainExpanded, setDomainExpanded] = useState(true);

  const [selectedDayPopover, setSelectedDayPopover] = useState<string | null>(null);
  const [selectedCustomEvent, setSelectedCustomEvent] = useState<CalendarEvent | null>(null);

  const toggleType = (t: EventType) => {
    setEnabledTypes((prev) => {
      const next = new Set(prev);
      if (next.has(t)) next.delete(t);
      else next.add(t);
      return next;
    });
  };

  const toggleDomain = (d: DomainId) => {
    setEnabledDomains((prev) => {
      const next = new Set(prev);
      if (next.has(d)) next.delete(d);
      else next.add(d);
      return next;
    });
  };

  const toggleIf = (score: number) => {
    setEnabledIfs((prev) => {
      const next = new Set(prev);
      if (next.has(score)) next.delete(score);
      else next.add(score);
      return next;
    });
  };

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      if (!enabledTypes.has(ev.type)) return false;
      if (ev.domain !== 'Custom') {
        if (!enabledDomains.has(ev.domain)) return false;
        if (ev.bk21If !== undefined && !enabledIfs.has(ev.bk21If)) return false;
      }
      return true;
    });
  }, [events, enabledTypes, enabledDomains, enabledIfs]);

  const monthGrid = useMemo(() => buildMonthGrid(year, monthIndex), [year, monthIndex]);

  // Mini calendar busy date lookup
  const busyDates = useMemo(() => {
    const map = new Map<string, Set<EventType>>();
    for (const ev of filteredEvents) {
      // mark start date for quick indicator
      if (!map.has(ev.startDate)) map.set(ev.startDate, new Set());
      map.get(ev.startDate)!.add(ev.type);
    }
    return map;
  }, [filteredEvents]);

  // Events visible in the current displayed month (for ICS export & stats)
  const currentMonthEvents = useMemo(() => {
    const firstIso = monthGrid.weeks[0].dates[0].iso;
    const lastWeek = monthGrid.weeks[monthGrid.weeks.length - 1];
    const lastIso = lastWeek.dates[6].iso;
    return filteredEvents.filter((ev) => ev.startDate <= lastIso && ev.endDate >= firstIso);
  }, [filteredEvents, monthGrid]);

  // Events for the active day popover
  const popoverEvents = useMemo(() => {
    if (!selectedDayPopover) return [];
    return filteredEvents
      .filter((ev) => ev.startDate <= selectedDayPopover && ev.endDate >= selectedDayPopover)
      .sort((a, b) => a.type.localeCompare(b.type));
  }, [filteredEvents, selectedDayPopover]);

  const handleEventClick = (ev: CalendarEvent, e: React.MouseEvent) => {
    e.stopPropagation();
    if (ev.conferenceId) {
      const conf = conferenceMap.get(ev.conferenceId);
      if (conf) {
        onSelectConference(conf);
        return;
      }
    }
    setSelectedCustomEvent(ev);
  };

  const handleMiniPrev = () => {
    if (monthIndex === 0) onSelectMonth(year - 1, 11);
    else onSelectMonth(year, monthIndex - 1);
  };

  const handleMiniNext = () => {
    if (monthIndex === 11) onSelectMonth(year + 1, 0);
    else onSelectMonth(year, monthIndex + 1);
  };

  const allDomainsSelected = enabledDomains.size === DOMAINS.length;

  return (
    <div className="flex h-[calc(100vh-61px)] bg-[#f8fafd] overflow-hidden">
      {/* ==================== LEFT SIDEBAR (Google Calendar style) ==================== */}
      {sidebarOpen && (
        <aside className="w-[256px] shrink-0 h-full overflow-y-auto px-3.5 py-3 space-y-5 hidden md:block select-none">
          {/* "+ Create" Floating Pill Button */}
          <div>
            <button
              onClick={() =>
                onOpenCreateEvent(
                  `${year}-${String(monthIndex + 1).padStart(2, '0')}-15`
                )
              }
              className="inline-flex items-center gap-3 px-4 py-3.5 bg-white hover:bg-[#edf2fa] rounded-[16px] shadow-[0_1px_3px_0_rgba(60,64,67,0.3),0_4px_8px_3px_rgba(60,64,67,0.15)] hover:shadow-[0_2px_6px_2px_rgba(60,64,67,0.2)] transition-all cursor-pointer text-[14px] font-medium text-[#1f1f1f]"
            >
              {/* Google 4-color Plus Icon */}
              <svg width="24" height="24" viewBox="0 0 36 36">
                <path fill="#34A853" d="M16 16v14h4V20z" />
                <path fill="#4285F4" d="M30 16H20l-4 4h14z" />
                <path fill="#FBBC05" d="M6 16v4h10l4-4z" />
                <path fill="#EA4335" d="M20 16V6h-4v14z" />
              </svg>
              <span>일정 추가</span>
              <ChevronDown className="w-4 h-4 text-[#5f6368]" />
            </button>
          </div>

          {/* Mini Month Calendar */}
          <div className="px-1">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[13px] font-medium text-[#1f1f1f] pl-1">
                {FULL_MONTHS[monthIndex]} {year}
              </span>
              <div className="flex items-center gap-0.5">
                <button
                  onClick={handleMiniPrev}
                  className="p-1 rounded-full hover:bg-[#e8edf5] text-[#444746] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={handleMiniNext}
                  className="p-1 rounded-full hover:bg-[#e8edf5] text-[#444746] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 text-center text-[10px] font-medium text-[#5f6368] mb-1">
              {MINI_WEEKDAYS.map((d, idx) => (
                <div key={idx} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-y-0.5 text-center">
              {monthGrid.weeks.flatMap((w) =>
                w.dates.map((cell) => {
                  const isToday = cell.iso === referenceDate;
                  const dayTypes = busyDates.get(cell.iso);
                  const hasSub = dayTypes?.has('submission');
                  const hasAny = Boolean(dayTypes && dayTypes.size > 0);
                  return (
                    <button
                      key={cell.iso}
                      onClick={() => {
                        if (!cell.inCurrentMonth) {
                          onSelectMonth(cell.year, cell.month);
                        } else {
                          setSelectedDayPopover(cell.iso);
                        }
                      }}
                      className={`relative mx-auto w-7 h-7 rounded-full flex items-center justify-center text-[11px] transition-colors cursor-pointer ${
                        isToday
                          ? 'bg-[#1a73e8] text-white font-semibold'
                          : cell.inCurrentMonth
                          ? 'text-[#1f1f1f] hover:bg-[#e8edf5]'
                          : 'text-[#9aa0a6] hover:bg-[#e8edf5]'
                      }`}
                    >
                      {cell.day}
                      {hasAny && !isToday && (
                        <span
                          className={`absolute bottom-0.5 w-1 h-1 rounded-full ${
                            hasSub ? 'bg-[#d93025]' : 'bg-[#0b8043]'
                          }`}
                        />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Quick Month Jump Strip (2027 1월~12월) */}
          <div className="px-1">
            <div className="text-[11px] font-semibold text-[#5f6368] mb-1.5 px-1">
              2027 빠른 월 이동
            </div>
            <div className="grid grid-cols-4 gap-1">
              {Array.from({ length: 12 }, (_, idx) => {
                const active = year === 2027 && monthIndex === idx;
                return (
                  <button
                    key={idx}
                    onClick={() => onSelectMonth(2027, idx)}
                    className={`py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1a73e8] text-white shadow-2xs'
                        : 'bg-[#e9eef6] text-[#3c4043] hover:bg-[#d2e3fc] hover:text-[#174ea6]'
                    }`}
                  >
                    {idx + 1}월
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search box like Google Calendar "Search for people" */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#5f6368] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onChangeSearch(e.target.value)}
              placeholder="학회 검색..."
              className="w-full pl-9 pr-3 py-2 text-[13px] bg-[#e9eef6] focus:bg-white focus:ring-2 focus:ring-[#1a73e8] rounded-lg outline-none transition-all placeholder:text-[#5f6368]"
            />
          </div>

          {/* My Calendars: Event Types */}
          <div>
            <button
              onClick={() => setMyCalExpanded((v) => !v)}
              className="w-full flex items-center justify-between px-1 py-1 text-[13px] font-medium text-[#1f1f1f] hover:bg-[#e8edf5] rounded-lg cursor-pointer"
            >
              <span>일정 구분 (Event Types)</span>
              {myCalExpanded ? (
                <ChevronUp className="w-4 h-4 text-[#5f6368]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#5f6368]" />
              )}
            </button>
            {myCalExpanded && (
              <div className="mt-1 space-y-0.5">
                {EVENT_TYPES_ORDER.map((t) => {
                  const meta = EVENT_TYPE_META[t];
                  const checked = enabledTypes.has(t);
                  return (
                    <button
                      key={t}
                      onClick={() => toggleType(t)}
                      className="w-full flex items-center gap-2.5 px-1.5 py-1.5 rounded-lg hover:bg-[#e8edf5] text-left transition-colors cursor-pointer"
                    >
                      <span
                        className="w-4 h-4 rounded-[4px] flex items-center justify-center border-2 transition-colors shrink-0"
                        style={{
                          backgroundColor: checked ? meta.color : 'transparent',
                          borderColor: meta.color,
                        }}
                      >
                        {checked && <Check className="w-3 h-3 text-white stroke-[3]" />}
                      </span>
                      <span className="text-[12.5px] text-[#3c4043] truncate">
                        {t === 'submission'
                          ? 'Submission (투고 마감)'
                          : t === 'abstract'
                          ? 'Abstract (초록 마감)'
                          : t === 'rebuttal'
                          ? 'Rebuttal (리버털)'
                          : t === 'notification'
                          ? 'Notification (합격 통보)'
                          : t === 'conference'
                          ? 'Conference (학회 행사)'
                          : '내 일정 (Custom)'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* BK21 Tier Filter */}
          <div>
            <button
              onClick={() => setIfExpanded((v) => !v)}
              className="w-full flex items-center justify-between px-1 py-1 text-[13px] font-medium text-[#1f1f1f] hover:bg-[#e8edf5] rounded-lg cursor-pointer"
            >
              <span>BK21 · KIISE 등급</span>
              {ifExpanded ? (
                <ChevronUp className="w-4 h-4 text-[#5f6368]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#5f6368]" />
              )}
            </button>
            {ifExpanded && (
              <div className="mt-1 space-y-0.5">
                {[
                  { score: 4, label: 'BK21 IF 4 (최우수)', color: '#1a73e8' },
                  { score: 3, label: 'BK21 IF 3 (우수 상위)', color: '#00897b' },
                  { score: 2, label: 'BK21 IF 2 (우수)', color: '#f29900' },
                  { score: 1, label: 'BK21 IF 1 (전문)', color: '#795548' },
                  { score: 0, label: 'KIISE 국내주요 (KCC/KSC)', color: '#546e7a' },
                ].map((tier) => {
                  const checked = enabledIfs.has(tier.score);
                  return (
                    <button
                      key={tier.score}
                      onClick={() => toggleIf(tier.score)}
                      className="w-full flex items-center gap-2.5 px-1.5 py-1.5 rounded-lg hover:bg-[#e8edf5] text-left cursor-pointer"
                    >
                      <span
                        className="w-4 h-4 rounded-[4px] flex items-center justify-center border-2 shrink-0"
                        style={{
                          backgroundColor: checked ? tier.color : 'transparent',
                          borderColor: tier.color,
                        }}
                      >
                        {checked && <Check className="w-3 h-3 text-white stroke-[3]" />}
                      </span>
                      <span className="text-[12.5px] text-[#3c4043] truncate">{tier.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Other Calendars: CS Research Domains */}
          <div className="pb-4">
            <div className="flex items-center justify-between px-1 py-1">
              <button
                onClick={() => setDomainExpanded((v) => !v)}
                className="flex items-center gap-1 text-[13px] font-medium text-[#1f1f1f] cursor-pointer"
              >
                <span>연구 분야 (Domains)</span>
                {domainExpanded ? (
                  <ChevronUp className="w-4 h-4 text-[#5f6368]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#5f6368]" />
                )}
              </button>
              <button
                onClick={() =>
                  setEnabledDomains(
                    allDomainsSelected ? new Set(['AI/ML']) : new Set(DOMAINS.map((d) => d.id))
                  )
                }
                className="text-[11px] font-medium text-[#1a73e8] hover:underline cursor-pointer"
              >
                {allDomainsSelected ? 'AI만' : '전체'}
              </button>
            </div>
            {domainExpanded && (
              <div className="mt-1 space-y-0.5">
                {DOMAINS.map((dom) => {
                  const checked = enabledDomains.has(dom.id);
                  return (
                    <button
                      key={dom.id}
                      onClick={() => toggleDomain(dom.id)}
                      className="w-full flex items-center gap-2.5 px-1.5 py-1.5 rounded-lg hover:bg-[#e8edf5] text-left cursor-pointer"
                    >
                      <span
                        className="w-4 h-4 rounded-[4px] flex items-center justify-center border-2 shrink-0"
                        style={{
                          backgroundColor: checked ? dom.color : 'transparent',
                          borderColor: dom.color,
                        }}
                      >
                        {checked && <Check className="w-3 h-3 text-white stroke-[3]" />}
                      </span>
                      <span className="text-[12.5px] text-[#3c4043] truncate">{dom.labelKo}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      )}

      {/* ==================== MAIN GOOGLE CALENDAR WHITE ROUNDED SURFACE ==================== */}
      <main className="flex-1 flex flex-col min-w-0 p-2 sm:p-3 overflow-hidden">
        <div className="flex-1 flex flex-col bg-white rounded-[24px] border border-[#dadce0] shadow-2xs overflow-hidden">
          {/* Weekday Header Row */}
          <div className="grid grid-cols-7 border-b border-[#dadce0] bg-white shrink-0">
            {WEEKDAYS.map((day, idx) => (
              <div
                key={day}
                className={`py-2 text-center text-[11px] font-medium tracking-wider ${
                  idx === 0
                    ? 'text-[#d93025]'
                    : idx === 6
                    ? 'text-[#1a73e8]'
                    : 'text-[#70757a]'
                }`}
              >
                {day}
              </div>
            ))}
          </div>

          {/* Month Weeks Grid */}
          <div
            className="flex-1 grid overflow-y-auto"
            style={{
              gridTemplateRows: `repeat(${monthGrid.weeks.length}, minmax(${
                monthGrid.weeks.length === 6 ? 118 : 136
              }px, 1fr))`,
            }}
          >
            {monthGrid.weeks.map((week, wIdx) => {
              const weekStartIso = week.dates[0].iso;
              const weekEndIso = week.dates[6].iso;
              const positioned = layoutWeekEvents(weekStartIso, weekEndIso, filteredEvents);
              const maxLanes =
                monthGrid.weeks.length === 6 ? MAX_LANES_6_WEEKS : MAX_LANES_5_WEEKS;

              const visiblePositioned = positioned.filter((p) => p.lane < maxLanes);

              // Count hidden events per column for "+N more"
              const hiddenPerCol = Array(7).fill(0);
              for (const p of positioned) {
                if (p.lane >= maxLanes) {
                  for (let c = p.startCol; c < p.startCol + p.span; c++) {
                    hiddenPerCol[c]++;
                  }
                }
              }

              return (
                <div
                  key={wIdx}
                  className="relative grid grid-cols-7 border-b border-[#dadce0] last:border-b-0"
                >
                  {/* Layer 1: Background 7 Day Cells */}
                  {week.dates.map((cell, cIdx) => {
                    const isToday = cell.iso === referenceDate;
                    const showMonthPrefix = cell.day === 1;
                    return (
                      <div
                        key={cell.iso}
                        onClick={() => setSelectedDayPopover(cell.iso)}
                        className={`relative border-r border-[#dadce0] last:border-r-0 pt-1.5 px-1 transition-colors hover:bg-[#f8fafd]/70 cursor-pointer ${
                          !cell.inCurrentMonth ? 'bg-[#fafbfd]/60' : 'bg-white'
                        }`}
                      >
                        {/* Centered Date Number like Google Calendar screenshot */}
                        <div className="flex justify-center">
                          <span
                            className={`inline-flex items-center justify-center min-w-[24px] h-[24px] px-1.5 rounded-full text-[12px] font-medium leading-none ${
                              isToday
                                ? 'bg-[#1a73e8] text-white font-semibold shadow-2xs'
                                : cell.inCurrentMonth
                                ? cIdx === 0
                                  ? 'text-[#d93025]'
                                  : 'text-[#3c4043]'
                                : 'text-[#80868b]'
                            }`}
                          >
                            {showMonthPrefix && !isToday
                              ? `${SHORT_MONTHS[cell.month]} ${cell.day}`
                              : cell.day}
                          </span>
                        </div>

                        {/* "+N more" overflow trigger at bottom of cell */}
                        {hiddenPerCol[cIdx] > 0 && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedDayPopover(cell.iso);
                            }}
                            className="absolute bottom-1 left-1.5 right-1.5 text-left px-1.5 py-0.5 rounded text-[11px] font-semibold text-[#3c4043] hover:bg-[#e8edf5] transition-colors cursor-pointer z-20"
                          >
                            +{hiddenPerCol[cIdx]} more
                          </button>
                        )}
                      </div>
                    );
                  })}

                  {/* Layer 2: Multi-day Spanning Bars & Single-day Event Pills */}
                  <div className="pointer-events-none absolute inset-x-0 top-[29px] bottom-[22px]">
                    {visiblePositioned.map((p) => {
                      const ev = p.event;
                      const meta = EVENT_TYPE_META[ev.type];
                      const leftPct = (p.startCol / 7) * 100;
                      const widthPct = (p.span / 7) * 100;
                      const topPx = p.lane * LANE_HEIGHT_PX;

                      // Solid pill bar for multi-day events (Conference / Rebuttal / Custom) AND high-priority Submission Deadlines
                      const isSolidBar =
                        p.isMultiDay || ev.type === 'submission' || ev.type === 'custom';

                      return (
                        <button
                          key={`${ev.id}-w${wIdx}`}
                          onClick={(e) => handleEventClick(ev, e)}
                          title={`${ev.title} (${formatRangeKo(ev.startDate, ev.endDate)})${
                            ev.isEstimated ? ' [2026 기준 예상]' : ''
                          }`}
                          className={`pointer-events-auto absolute h-[19px] flex items-center gap-1 px-1.5 text-[11px] leading-none truncate transition-all cursor-pointer z-10 ${
                            isSolidBar
                              ? 'text-white font-medium hover:brightness-95 shadow-[0_1px_1px_rgba(0,0,0,0.08)]'
                              : 'text-[#1f1f1f] font-normal hover:bg-[#e8edf5] rounded-[4px]'
                          }`}
                          style={{
                            left: `calc(${leftPct}% + ${p.isStart ? 3 : 0}px)`,
                            width: `calc(${widthPct}% - ${(p.isStart ? 3 : 0) + (p.isEnd ? 4 : 0)}px)`,
                            top: `${topPx}px`,
                            backgroundColor: isSolidBar ? meta.color : 'transparent',
                            borderTopLeftRadius: p.isStart ? '5px' : '0px',
                            borderBottomLeftRadius: p.isStart ? '5px' : '0px',
                            borderTopRightRadius: p.isEnd ? '5px' : '0px',
                            borderBottomRightRadius: p.isEnd ? '5px' : '0px',
                          }}
                        >
                          {!isSolidBar && (
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: meta.color }}
                            />
                          )}
                          <span className="truncate">
                            {isSolidBar
                              ? ev.type === 'submission'
                                ? `[SUB] ${ev.acronym}${ev.isEstimated ? '*' : ''}`
                                : ev.type === 'rebuttal'
                                ? `[REB] ${ev.acronym}`
                                : ev.shortLabel
                              : `${meta.shortTag} ${ev.acronym}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>

      {/* ==================== RIGHT GOOGLE WORKSPACE MINI RAIL ==================== */}
      <aside className="hidden lg:flex flex-col items-center w-13 py-3 gap-3 bg-[#f8fafd] border-l border-[#eceff1] shrink-0">
        <button
          onClick={() =>
            onOpenCreateEvent(`${year}-${String(monthIndex + 1).padStart(2, '0')}-15`)
          }
          className="w-9 h-9 rounded-full hover:bg-[#e8edf5] flex items-center justify-center text-[#1a73e8] cursor-pointer"
          title="새 일정 추가"
        >
          <Plus className="w-5 h-5" />
        </button>
        <button
          onClick={onJumpAnnualMonths}
          className="w-9 h-9 rounded-full hover:bg-[#e8edf5] flex items-center justify-center text-[#444746] cursor-pointer"
          title="12개월 연간 뷰로 돌아가기"
        >
          <LayoutGrid className="w-4 h-4" />
        </button>
        <button
          onClick={onToggleStarredOnly}
          className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
            starredOnly ? 'bg-[#fef7e0] text-[#f9ab00]' : 'hover:bg-[#e8edf5] text-[#444746]'
          }`}
          title="관심 학회만 필터"
        >
          <Star className={`w-4 h-4 ${starredOnly ? 'fill-[#f9ab00]' : ''}`} />
        </button>
        <button
          onClick={() => onExportMonthICS(currentMonthEvents)}
          className="w-9 h-9 rounded-full hover:bg-[#e8edf5] flex items-center justify-center text-[#0b8043] cursor-pointer"
          title="이번 달 일정 .ics 내보내기"
        >
          <Download className="w-4 h-4" />
        </button>
      </aside>

      {/* ==================== DAY OVERFLOW POPOVER MODAL ==================== */}
      {selectedDayPopover && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/25 p-4"
          onClick={() => setSelectedDayPopover(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-[24px] shadow-2xl border border-[#dadce0] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#f8fafd] border-b border-[#eceff1]">
              <div className="flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-[#1a73e8]" />
                <span className="text-[15px] font-semibold text-[#1f1f1f]">
                  {formatFullKoDate(selectedDayPopover)} 일정 ({popoverEvents.length}건)
                </span>
              </div>
              <button
                onClick={() => setSelectedDayPopover(null)}
                className="p-1.5 rounded-full hover:bg-[#e8edf5] text-[#444746] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 max-h-[60vh] overflow-y-auto space-y-2">
              {popoverEvents.length === 0 ? (
                <div className="py-8 text-center text-[13px] text-[#5f6368]">
                  등록된 학술대회 일정이 없습니다.
                </div>
              ) : (
                popoverEvents.map((ev) => {
                  const meta = EVENT_TYPE_META[ev.type];
                  return (
                    <button
                      key={ev.id}
                      onClick={(e) => {
                        setSelectedDayPopover(null);
                        handleEventClick(ev, e);
                      }}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-[#e0e3eb] hover:bg-[#f8fafd] text-left transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: meta.color }}
                        />
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold text-[#1f1f1f] truncate">
                            {ev.title}
                          </div>
                          <div className="text-[11px] text-[#5f6368]">
                            {formatRangeKo(ev.startDate, ev.endDate)}
                            {ev.isEstimated ? ' · 2026 기준 예상' : ''}
                          </div>
                        </div>
                      </div>
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 text-white"
                        style={{ backgroundColor: meta.color }}
                      >
                        {meta.shortTag}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            <div className="px-4 py-3 bg-[#f8fafd] border-t border-[#eceff1] flex justify-end">
              <button
                onClick={() => {
                  const target = selectedDayPopover;
                  setSelectedDayPopover(null);
                  onOpenCreateEvent(target);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[12px] font-medium bg-[#1a73e8] hover:bg-[#1557b0] text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />이 날짜에 일정 추가
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== CUSTOM EVENT DETAIL POPOVER ==================== */}
      {selectedCustomEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
          onClick={() => setSelectedCustomEvent(null)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-[24px] shadow-2xl border border-[#dadce0] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3 bg-[#f8fafd] border-b border-[#eceff1]">
              <span className="text-[12px] font-semibold text-[#5f6368]">내 일정 상세</span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    onDeleteCustomEvent(selectedCustomEvent.id);
                    setSelectedCustomEvent(null);
                  }}
                  className="p-1.5 rounded-full hover:bg-[#fce8e6] text-[#d93025] cursor-pointer"
                  title="일정 삭제"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setSelectedCustomEvent(null)}
                  className="p-1.5 rounded-full hover:bg-[#e8edf5] text-[#444746] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-5 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <span
                  className="w-3.5 h-3.5 rounded-sm shrink-0"
                  style={{
                    backgroundColor: EVENT_TYPE_META[selectedCustomEvent.type].color,
                  }}
                />
                <h3 className="text-[18px] font-semibold text-[#1f1f1f]">
                  {selectedCustomEvent.title}
                </h3>
              </div>
              <div className="text-[13px] text-[#5f6368] font-mono">
                {formatRangeKo(selectedCustomEvent.startDate, selectedCustomEvent.endDate)}
              </div>
              {selectedCustomEvent.note && (
                <p className="text-[13px] text-[#3c4043] bg-[#f8fafd] p-3 rounded-xl border border-[#eceff1]">
                  {selectedCustomEvent.note}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
