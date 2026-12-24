import React from 'react';
import {
  BarChart3,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Download,
  Flame,
  Globe,
  LayoutGrid,
  List,
  Menu,
  Search,
  Star,
} from 'lucide-react';
import { MONTH_NAMES, UI_TEXT } from '../i18n/translations';
import type { AppView, Locale } from '../types/conference';

interface TopNavBarProps {
  locale: Locale;
  onToggleLocale: () => void;
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  currentYear: number;
  currentMonth: number; // 0-11
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onJumpToday: () => void;
  referenceDate: string;
  onChangeReferenceDate: (iso: string) => void;
  searchQuery: string;
  onChangeSearch: (q: string) => void;
  starredOnly: boolean;
  onToggleStarredOnly: () => void;
  starredCount: number;
  onOpenIcsModal: () => void;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  upcomingCount: number;
}

export const TopNavBar: React.FC<TopNavBarProps> = ({
  locale,
  onToggleLocale,
  activeView,
  onChangeView,
  currentYear,
  currentMonth,
  onPrevMonth,
  onNextMonth,
  onJumpToday,
  referenceDate,
  onChangeReferenceDate,
  searchQuery,
  onChangeSearch,
  starredOnly,
  onToggleStarredOnly,
  starredCount,
  onOpenIcsModal,
  onToggleSidebar,
  upcomingCount,
}) => {
  const t = UI_TEXT[locale];
  const monthLabelEn = MONTH_NAMES.en[currentMonth];

  return (
    <header className="sticky top-0 z-30 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 bg-[#f8fafd] px-3 py-2 border-b border-[#e0e3eb]">
      {/* Left: Hamburger + Brand + Month Controls */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {activeView === 'gcal-month' && (
          <button
            onClick={onToggleSidebar}
            className="p-2 rounded-full hover:bg-[#e8edf5] text-[#444746] transition-colors cursor-pointer"
            title={t.toggleSidebar}
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        {/* Brand Logo: AI Conference Watch */}
        <button
          onClick={() => onChangeView('dashboard')}
          className="flex items-center gap-2 pr-1 cursor-pointer group"
        >
          <div className="relative flex items-center justify-center w-9 h-9 rounded-lg bg-white border border-[#dadce0] shadow-xs overflow-hidden shrink-0">
            <div className="absolute top-0 left-0 right-0 h-2 bg-[#1a73e8]" />
            <div className="absolute bottom-0 left-0 w-2 h-2 bg-[#34a853]" />
            <div className="absolute bottom-0 right-0 w-2 h-2 bg-[#fbbc04]" />
            <span className="mt-1 text-[12px] font-extrabold text-[#1a73e8] leading-none">
              AI
            </span>
          </div>
          <div className="text-left hidden sm:block">
            <div className="text-[15.5px] font-semibold text-[#1f1f1f] leading-tight tracking-tight group-hover:text-[#1a73e8] transition-colors whitespace-nowrap">
              {t.brandName}
            </div>
            <div className="text-[10px] text-[#5f6368] leading-none mt-0.5 whitespace-nowrap">
              {t.brandSub}
            </div>
          </div>
        </button>

        {/* Month Navigation when in Google Calendar Month View */}
        {activeView === 'gcal-month' && (
          <div className="flex items-center gap-1 sm:gap-1.5 ml-1">
            <button
              onClick={onJumpToday}
              className="px-3 py-1.5 text-[12px] font-medium text-[#1f1f1f] bg-white border border-[#747775] rounded-full hover:bg-[#edf2fa] transition-colors cursor-pointer"
            >
              {t.today}
            </button>
            <div className="flex items-center">
              <button
                onClick={onPrevMonth}
                className="p-1.5 rounded-full hover:bg-[#e8edf5] text-[#444746] transition-colors cursor-pointer"
                title={t.prevMonth}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={onNextMonth}
                className="p-1.5 rounded-full hover:bg-[#e8edf5] text-[#444746] transition-colors cursor-pointer"
                title={t.nextMonth}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <h1 className="text-[16px] xl:text-[18px] font-normal text-[#1f1f1f] ml-0.5 whitespace-nowrap">
              {locale === 'ko'
                ? `${currentYear}년 ${currentMonth + 1}월`
                : `${monthLabelEn} ${currentYear}`}
            </h1>
          </div>
        )}
      </div>

      {/* Center: Primary View Switcher */}
      <nav className="flex items-center bg-[#e9eef6] p-1 rounded-full gap-0.5 overflow-x-auto max-w-full">
        <button
          onClick={() => onChangeView('dashboard')}
          className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-[12.5px] font-medium whitespace-nowrap transition-all cursor-pointer ${
            activeView === 'dashboard'
              ? 'bg-white text-[#1a73e8] shadow-xs'
              : 'text-[#444746] hover:text-[#1f1f1f] hover:bg-white/50'
          }`}
        >
          <Flame className="w-3.5 h-3.5 text-[#d93025]" />
          <span>{t.navUpcoming}</span>
          <span className="px-1.5 py-0.2 rounded-full text-[11px] font-semibold bg-[#fce8e6] text-[#c5221f]">
            {upcomingCount}
          </span>
        </button>

        <button
          onClick={() => onChangeView('annual-months')}
          className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-[12.5px] font-medium whitespace-nowrap transition-all cursor-pointer ${
            activeView === 'annual-months'
              ? 'bg-white text-[#1a73e8] shadow-xs'
              : 'text-[#444746] hover:text-[#1f1f1f] hover:bg-white/50'
          }`}
        >
          <LayoutGrid className="w-3.5 h-3.5" />
          <span>{t.navAnnual}</span>
        </button>

        <button
          onClick={() => onChangeView('gcal-month')}
          className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-[12.5px] font-medium whitespace-nowrap transition-all cursor-pointer ${
            activeView === 'gcal-month'
              ? 'bg-white text-[#1a73e8] shadow-xs'
              : 'text-[#444746] hover:text-[#1f1f1f] hover:bg-white/50'
          }`}
        >
          <CalendarIcon className="w-3.5 h-3.5" />
          <span>{t.navMonth}</span>
        </button>

        <button
          onClick={() => onChangeView('directory')}
          className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-[12.5px] font-medium whitespace-nowrap transition-all cursor-pointer ${
            activeView === 'directory'
              ? 'bg-white text-[#1a73e8] shadow-xs'
              : 'text-[#444746] hover:text-[#1f1f1f] hover:bg-white/50'
          }`}
        >
          <List className="w-3.5 h-3.5" />
          <span>{t.navDirectory}</span>
        </button>

        <button
          onClick={() => onChangeView('rates-guide')}
          className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-[12.5px] font-medium whitespace-nowrap transition-all cursor-pointer ${
            activeView === 'rates-guide'
              ? 'bg-white text-[#1a73e8] shadow-xs'
              : 'text-[#444746] hover:text-[#1f1f1f] hover:bg-white/50'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5 text-[#0b8043]" />
          <span>{t.navRatesGuide}</span>
        </button>
      </nav>

      {/* Right: Search, Reference Date, Language Switcher, Starred, Selective ICS Export */}
      <div className="flex items-center gap-1.5 shrink-0">
        {activeView !== 'gcal-month' && (
          <div className="relative hidden xl:block">
            <Search className="w-3.5 h-3.5 text-[#5f6368] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onChangeSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-44 pl-8 pr-3 py-1.5 text-[12.5px] bg-[#e9eef6] hover:bg-[#dfe6f2] focus:bg-white focus:ring-2 focus:ring-[#1a73e8] rounded-full outline-none transition-all placeholder:text-[#5f6368]"
            />
          </div>
        )}

        <label
          className="hidden 2xl:flex items-center gap-1 px-2.5 py-1 bg-white border border-[#dadce0] rounded-full text-[11.5px] text-[#444746]"
          title={t.refDateLabel}
        >
          <span className="text-[#5f6368]">{t.refDateLabel}</span>
          <input
            type="date"
            value={referenceDate}
            onChange={(e) => e.target.value && onChangeReferenceDate(e.target.value)}
            className="text-[11.5px] font-medium text-[#1f1f1f] bg-transparent outline-none cursor-pointer"
          />
        </label>

        {/* KO / EN Switcher */}
        <button
          onClick={onToggleLocale}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11.5px] font-semibold bg-white border border-[#dadce0] hover:bg-[#edf2fa] text-[#1f1f1f] transition-colors cursor-pointer"
          title="Switch Korean / English"
        >
          <Globe className="w-3.5 h-3.5 text-[#1a73e8]" />
          <span>{locale === 'ko' ? 'EN' : '한국어'}</span>
        </button>

        <button
          onClick={onToggleStarredOnly}
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[12px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
            starredOnly
              ? 'bg-[#fef7e0] border-[#f9ab00] text-[#b06000]'
              : 'bg-white border-[#dadce0] text-[#444746] hover:bg-[#edf2fa]'
          }`}
        >
          <Star
            className={`w-3.5 h-3.5 ${
              starredOnly ? 'fill-[#f9ab00] text-[#f9ab00]' : 'text-[#5f6368]'
            }`}
          />
          <span className="hidden sm:inline">{t.starred}</span>
          {starredCount > 0 && <span className="font-semibold">({starredCount})</span>}
        </button>

        <button
          onClick={onOpenIcsModal}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[12px] font-medium bg-[#c2e7ff] hover:bg-[#a8d8fb] text-[#001d35] transition-colors cursor-pointer whitespace-nowrap"
          title={t.icsTitle}
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">.ics</span>
        </button>
      </div>
    </header>
  );
};
