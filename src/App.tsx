import { useEffect, useMemo, useState } from 'react';
import { AnnualDirectoryView } from './components/AnnualDirectoryView';
import { AnnualMonthsView } from './components/AnnualMonthsView';
import { ConferenceDetailModal } from './components/ConferenceDetailModal';
import { CustomEventModal } from './components/CustomEventModal';
import { DashboardUpcomingView } from './components/DashboardUpcomingView';
import { GoogleCalendarMonthView } from './components/GoogleCalendarMonthView';
import { TopNavBar } from './components/TopNavBar';
import { CONFERENCES_2027 } from './data/conferences2027';
import type {
  AppView,
  CalendarEvent,
  Conference,
  CustomUserEvent,
  DomainId,
} from './types/conference';
import {
  diffDays,
  downloadICS,
  projectConferenceEvents,
} from './utils/calendarUtils';

const STORAGE_STARRED_KEY = 'bk21_2027_starred_ids_v1';
const STORAGE_CUSTOM_EVENTS_KEY = 'bk21_2027_custom_events_v1';

// Default reference date matches current date (2026-12-23) so upcoming 2-month deadlines immediately showcase Jan-Feb 2027
const DEFAULT_REF_DATE = '2026-12-23';

export function App() {
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [currentYear, setCurrentYear] = useState<number>(2027);
  const [currentMonth, setCurrentMonth] = useState<number>(0); // 0 = Jan 2027
  const [referenceDate, setReferenceDate] = useState<string>(DEFAULT_REF_DATE);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [starredOnly, setStarredOnly] = useState<boolean>(false);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [directoryDomainInit, setDirectoryDomainInit] = useState<DomainId | 'ALL'>('ALL');

  const [selectedConference, setSelectedConference] = useState<Conference | null>(null);
  const [createEventDate, setCreateEventDate] = useState<string | null>(null);

  const [starredIds, setStarredIds] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_STARRED_KEY);
      if (saved) return new Set(JSON.parse(saved));
    } catch {
      // ignore storage errors
    }
    return new Set(['icml-2027', 'cvpr-2027', 'acl-2027', 'kdd-2027', 'neurips-2027']);
  });

  const [customEvents, setCustomEvents] = useState<CustomUserEvent[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CUSTOM_EVENTS_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore storage errors
    }
    return [];
  });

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

  const conferenceMap = useMemo(() => {
    const map = new Map<string, Conference>();
    for (const c of CONFERENCES_2027) {
      map.set(c.id, c);
    }
    return map;
  }, []);

  // Global search + starred filter applied to base conferences
  const filteredConferences = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CONFERENCES_2027.filter((c) => {
      if (starredOnly && !starredIds.has(c.id)) return false;
      if (q) {
        const hay = `${c.acronym} ${c.fullName} ${c.domain} ${c.location} ${c.subTags.join(' ')} ${c.kiiseTier} IF${c.bk21If}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [searchQuery, starredOnly, starredIds]);

  const allProjectedEvents = useMemo(
    () => projectConferenceEvents(filteredConferences, customEvents),
    [filteredConferences, customEvents]
  );

  // Badge count for top nav: upcoming submission/abstract/rebuttal within 62 days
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

  const handleExportAllICS = () => {
    downloadICS(
      allProjectedEvents,
      '2027-bk21-kiise-conferences.ics',
      '2027 BK21 & KIISE Conference Calendar'
    );
  };

  const handleExportMonthICS = (monthEvents: CalendarEvent[]) => {
    const label = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;
    downloadICS(
      monthEvents,
      `bk21-conferences-${label}.ics`,
      `BK21 Conferences (${label})`
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafd] text-[#1f1f1f]">
      <TopNavBar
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
        onExportICS={handleExportAllICS}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        upcomingCount={upcomingCount}
      />

      <div className="flex-1">
        {activeView === 'dashboard' && (
          <DashboardUpcomingView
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
            year={2027}
            events={allProjectedEvents}
            conferenceMap={conferenceMap}
            onSelectMonth={handleOpenMonth}
            onSelectConference={setSelectedConference}
          />
        )}

        {activeView === 'gcal-month' && (
          <GoogleCalendarMonthView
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
            onExportMonthICS={handleExportMonthICS}
            starredOnly={starredOnly}
            onToggleStarredOnly={() => setStarredOnly((v) => !v)}
          />
        )}

        {activeView === 'directory' && (
          <AnnualDirectoryView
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
      </div>

      {/* Conference Detail Modal */}
      <ConferenceDetailModal
        conference={selectedConference}
        referenceDate={referenceDate}
        isStarred={selectedConference ? starredIds.has(selectedConference.id) : false}
        onToggleStar={handleToggleStar}
        onClose={() => setSelectedConference(null)}
        onJumpToMonth={handleOpenMonth}
      />

      {/* Create Custom Event Modal */}
      <CustomEventModal
        isOpen={Boolean(createEventDate)}
        defaultDate={createEventDate || referenceDate}
        onClose={() => setCreateEventDate(null)}
        onSave={handleAddCustomEvent}
      />
    </div>
  );
}

export default App;
