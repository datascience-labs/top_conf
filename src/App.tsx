import { useEffect, useMemo, useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import { AcceptanceGuideView } from './components/AcceptanceGuideView';
import { AnnualDirectoryView } from './components/AnnualDirectoryView';
import { AnnualMonthsView } from './components/AnnualMonthsView';
import { ConferenceDetailModal } from './components/ConferenceDetailModal';
import { CustomEventModal } from './components/CustomEventModal';
import { DashboardUpcomingView } from './components/DashboardUpcomingView';
import { GoogleCalendarMonthView } from './components/GoogleCalendarMonthView';
import { IcsExportModal } from './components/IcsExportModal';
import { TopNavBar } from './components/TopNavBar';
import { CONFERENCES_2027, UPDATE_META } from './data/conferences2027';
import { UI_TEXT } from './i18n/translations';
import type {
  AppView,
  Conference,
  CustomUserEvent,
  DomainId,
  Locale,
} from './types/conference';
import { diffDays, projectConferenceEvents } from './utils/calendarUtils';

const STORAGE_STARRED_KEY = 'ai_conf_watch_starred_ids_v2';
const STORAGE_CUSTOM_EVENTS_KEY = 'ai_conf_watch_custom_events_v2';
const STORAGE_LOCALE_KEY = 'ai_conf_watch_locale_v1';

const DEFAULT_REF_DATE = '2026-12-24';

export function App() {
  const [locale, setLocale] = useState<Locale>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LOCALE_KEY);
      if (saved === 'ko' || saved === 'en') return saved;
    } catch {
      // ignore
    }
    return 'ko';
  });

  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [currentYear, setCurrentYear] = useState<number>(2027);
  const [currentMonth, setCurrentMonth] = useState<number>(0); // Jan 2027
  const [referenceDate, setReferenceDate] = useState<string>(DEFAULT_REF_DATE);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [starredOnly, setStarredOnly] = useState<boolean>(false);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [directoryDomainInit, setDirectoryDomainInit] = useState<DomainId | 'ALL'>('ALL');

  const [selectedConference, setSelectedConference] = useState<Conference | null>(null);
  const [createEventDate, setCreateEventDate] = useState<string | null>(null);
  const [icsModalOpen, setIcsModalOpen] = useState<boolean>(false);

  const [starredIds, setStarredIds] = useState<Set<string>>(() => {
    try {
      const saved =
        localStorage.getItem(STORAGE_STARRED_KEY) ||
        localStorage.getItem('bk21_2027_starred_ids_v1');
      if (saved) return new Set(JSON.parse(saved));
    } catch {
      // ignore
    }
    return new Set(['icml-2027', 'cvpr-2027', 'acl-2027', 'kdd-2027', 'neurips-2027']);
  });

  const [customEvents, setCustomEvents] = useState<CustomUserEvent[]>(() => {
    try {
      const saved =
        localStorage.getItem(STORAGE_CUSTOM_EVENTS_KEY) ||
        localStorage.getItem('bk21_2027_custom_events_v1');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LOCALE_KEY, locale);
      document.documentElement.lang = locale;
    } catch {
      // ignore
    }
  }, [locale]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_STARRED_KEY, JSON.stringify(Array.from(starredIds)));
    } catch {
      // ignore
    }
  }, [starredIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CUSTOM_EVENTS_KEY, JSON.stringify(customEvents));
    } catch {
      // ignore
    }
  }, [customEvents]);

  const t = UI_TEXT[locale];

  const conferenceMap = useMemo(() => {
    const map = new Map<string, Conference>();
    for (const c of CONFERENCES_2027) {
      map.set(c.id, c);
    }
    return map;
  }, []);

  const filteredConferences = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CONFERENCES_2027.filter((c) => {
      if (starredOnly && !starredIds.has(c.id)) return false;
      if (q) {
        const tracks = (c.extraTracks || [])
          .map((tr) => `${tr.type} ${tr.nameKo} ${tr.nameEn}`)
          .join(' ');
        const hay = `${c.acronym} ${c.fullName} ${c.domain} ${c.location} ${c.subTags.join(' ')} ${c.kiiseTier} IF${c.bk21If} CORE ${c.coreRank} CCF ${c.ccfRank} ${c.societyName || ''} ${tracks}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [searchQuery, starredOnly, starredIds]);

  const allProjectedEvents = useMemo(
    () => projectConferenceEvents(filteredConferences, customEvents, locale),
    [filteredConferences, customEvents, locale]
  );

  const upcomingCount = useMemo(() => {
    let count = 0;
    for (const c of filteredConferences) {
      const ms = c.milestones;
      if (ms.submission) {
        const d = diffDays(referenceDate, ms.submission);
        if (d >= 0 && d <= 62) count++;
      }
    }
    return count;
  }, [filteredConferences, referenceDate]);

  const handleToggleStar = (id: string) => {
    setStarredIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleOpenMonth = (year: number, monthIndex: number) => {
    setCurrentYear(year);
    setCurrentMonth(monthIndex);
    setActiveView('gcal-month');
  };

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentYear((y) => y - 1);
      setCurrentMonth(11);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentYear((y) => y + 1);
      setCurrentMonth(0);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    const [y, m] = referenceDate.split('-').map(Number);
    setCurrentYear(y);
    setCurrentMonth(m - 1);
  };

  const handleAddCustomEvent = (ev: CustomUserEvent) => {
    setCustomEvents((prev) => [...prev, ev]);
  };

  const handleDeleteCustomEvent = (id: string) => {
    setCustomEvents((prev) => prev.filter((e) => e.id !== id));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafd] text-[#1f1f1f]">
      <TopNavBar
        locale={locale}
        onToggleLocale={() => setLocale((l) => (l === 'ko' ? 'en' : 'ko'))}
        activeView={activeView}
        onChangeView={setActiveView}
        currentYear={currentYear}
        currentMonth={currentMonth}
        onPrevMonth={handlePrevMonth}
        onNextMonth={handleNextMonth}
        onJumpToday={handleJumpToday}
        referenceDate={referenceDate}
        onChangeReferenceDate={setReferenceDate}
        searchQuery={searchQuery}
        onChangeSearch={setSearchQuery}
        starredOnly={starredOnly}
        onToggleStarredOnly={() => setStarredOnly((v) => !v)}
        starredCount={starredIds.size}
        onOpenIcsModal={() => setIcsModalOpen(true)}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        upcomingCount={upcomingCount}
      />

      <div className="px-4 py-1.5 bg-[#f8fafd] border-b border-[#e0e3eb] text-[11px] text-[#5f6368] text-center">
        {locale === 'ko'
          ? '시간이 확인된 마감은 한국시간(KST) 기준 · 그 외 일정은 공지 날짜 기준'
          : 'Verified deadline times use Korea Standard Time (KST); other events use the published dates.'}
      </div>
      <div className="flex-1">
        {activeView === 'dashboard' && (
          <DashboardUpcomingView
            locale={locale}
            conferences={filteredConferences}
            referenceDate={referenceDate}
            starredIds={starredIds}
            onToggleStar={handleToggleStar}
            onSelectConference={setSelectedConference}
            onOpenMonth={handleOpenMonth}
            onOpenDirectoryWithDomain={(dom) => {
              setDirectoryDomainInit(dom);
              setActiveView('directory');
            }}
          />
        )}

        {activeView === 'annual-months' && (
          <AnnualMonthsView
            locale={locale}
            year={2027}
            events={allProjectedEvents}
            conferenceMap={conferenceMap}
            onSelectMonth={handleOpenMonth}
            onSelectConference={setSelectedConference}
          />
        )}

        {activeView === 'gcal-month' && (
          <GoogleCalendarMonthView
            locale={locale}
            year={currentYear}
            monthIndex={currentMonth}
            referenceDate={referenceDate}
            events={allProjectedEvents}
            conferenceMap={conferenceMap}
            sidebarOpen={sidebarOpen}
            searchQuery={searchQuery}
            onChangeSearch={setSearchQuery}
            onSelectMonth={handleOpenMonth}
            onSelectConference={setSelectedConference}
            onOpenCreateEvent={(dateIso) => setCreateEventDate(dateIso)}
            onDeleteCustomEvent={handleDeleteCustomEvent}
            onJumpAnnualMonths={() => setActiveView('annual-months')}
            onOpenIcsModal={() => setIcsModalOpen(true)}
            starredOnly={starredOnly}
            onToggleStarredOnly={() => setStarredOnly((v) => !v)}
          />
        )}

        {activeView === 'directory' && (
          <AnnualDirectoryView
            locale={locale}
            conferences={filteredConferences}
            referenceDate={referenceDate}
            initialDomainFilter={directoryDomainInit}
            globalSearchQuery={searchQuery}
            onChangeGlobalSearch={setSearchQuery}
            starredIds={starredIds}
            onToggleStar={handleToggleStar}
            onSelectConference={setSelectedConference}
            onJumpToMonth={handleOpenMonth}
          />
        )}

        {activeView === 'rates-guide' && (
          <AcceptanceGuideView
            locale={locale}
            conferences={filteredConferences}
            referenceDate={referenceDate}
            starredIds={starredIds}
            onToggleStar={handleToggleStar}
            onSelectConference={setSelectedConference}
            onOpenMonth={handleOpenMonth}
          />
        )}
      </div>

      {/* Footer: Dong-A Univ Data Science Lab License & Monthly Auto-Update Status */}
      <footer className="bg-white border-t border-[#e0e3eb] px-4 py-2 text-[11px] text-[#5f6368]">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-medium text-[#3c4043]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#1a73e8] shrink-0" />
            <span>
              <strong>AI Conference Watch</strong> · {t.footerLicense}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#5f6368]">
            <span className="inline-flex items-center gap-1">
              <RefreshCw className="w-3 h-3 text-[#0b8043]" />
              {locale === 'ko' ? UPDATE_META.policyKo : UPDATE_META.policyEn}
            </span>
            <span className="font-mono text-[10.5px] px-2 py-0.5 rounded-full bg-[#f1f3f4] text-[#3c4043]">
              {t.lastChecked}: {UPDATE_META.lastRunAt.slice(0, 10)} ·{' '}
              {locale === 'ko'
                ? `확정 ${UPDATE_META.confirmedLockedCount} / 추정 ${UPDATE_META.estimatedCheckedCount}`
                : `Confirmed ${UPDATE_META.confirmedLockedCount} / Est. ${UPDATE_META.estimatedCheckedCount}`}
            </span>
          </div>
        </div>
      </footer>

      {/* Conference Detail Modal */}
      <ConferenceDetailModal
        locale={locale}
        conference={selectedConference}
        referenceDate={referenceDate}
        isStarred={selectedConference ? starredIds.has(selectedConference.id) : false}
        onToggleStar={handleToggleStar}
        onClose={() => setSelectedConference(null)}
        onJumpToMonth={handleOpenMonth}
      />

      {/* Create Custom Event Modal */}
      <CustomEventModal
        locale={locale}
        isOpen={Boolean(createEventDate)}
        defaultDate={createEventDate || referenceDate}
        onClose={() => setCreateEventDate(null)}
        onSave={handleAddCustomEvent}
      />

      {/* Selective ICS Export Modal */}
      <IcsExportModal
        isOpen={icsModalOpen}
        locale={locale}
        allConferences={CONFERENCES_2027}
        filteredConferences={filteredConferences}
        starredIds={starredIds}
        customEvents={customEvents}
        onClose={() => setIcsModalOpen(false)}
      />
    </div>
  );
}

export default App;
