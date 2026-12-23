import React from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Download,
  Flame,
  LayoutGrid,
  List,
  Menu,
  Search,
  Star,
} from 'lucide-react';
import type { AppView } from '../types/conference';

interface TopNavBarProps {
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
  onExportICS: () => void;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  upcomingCount: number;
}

const MONTH_NAMES_EN = [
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

export const TopNavBar: React.FC<TopNavBarProps> = ({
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
  onExportICS,
  onToggleSidebar,
  upcomingCount,
}) => {
  return (
    <header className="sticky top-0 z-30 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 bg-[#f8fafd] px-3 py-2 border-b border-[#e0e3eb]">
      {/* Left: Hamburger + Brand + Month Controls */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {activeView === 'gcal-month' && (
          <button
            onClick={onToggleSidebar}
            className="p-2 rounded-full hover:bg-[#e8edf5] text-[#444746] transition-colors cursor-pointer"
            title="사이드바 토글"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        {/* Google Calendar-style Logo */}
        <button
          onClick={() => onChangeView('dashboard')}
          className="flex items-center gap-2 pr-1 cursor-pointer group"
        >
          <div className="relative flex items-center justify-center w-9 h-9 rounded-lg bg-white border border-[#dadce0] shadow-xs overflow-hidden shrink-0">
            <div className="absolute top-0 left-0 right-0 h-2 bg-[#1a73e8]" />
            <div className="absolute bottom-0 left-0 w-2 h-2 bg-[#34a853]" />
            <div className="absolute bottom-0 right-0 w-2 h-2 bg-[#fbbc04]" />
            <span className="mt-1 text-[13px] font-bold text-[#1a73e8] leading-none">27</span>
          </div>
          <div className="text-left hidden sm:block">
            <div className="text-[16px] font-medium text-[#3c4043] leading-tight tracking-tight group-hover:text-[#1a73e8] transition-colors whitespace-nowrap">
              BK21 Calendar
            </div>
            <div className="text-[10px] text-[#5f6368] leading-none mt-0.5 whitespace-nowrap">
              2027 BK21 · KIISE
            </div>
          </div>
        </button>

        {/* Month Navigation when in Google Calendar Month View */}
        {activeView === 'gcal-month' && (
          <div className="flex items-center gap-1 sm:gap-1.5 ml-1">
            <button
              onClick={onJumpToday}
              className="px-3 py-1.5 text-[12.5px] font-medium text-[#1f1f1f] bg-white border border-[#747775] rounded-full hover:bg-[#edf2fa] transition-colors cursor-pointer"
            >
              Today
            </button>
            <div className="flex items-center">
              <button
                onClick={onPrevMonth}
                className="p-1.5 rounded-full hover:bg-[#e8edf5] text-[#444746] transition-colors cursor-pointer"
                title="이전 달"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={onNextMonth}
                className="p-1.5 rounded-full hover:bg-[#e8edf5] text-[#444746] transition-colors cursor-pointer"
                title="다음 달"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <h1 className="text-[17px] xl:text-[19px] font-normal text-[#1f1f1f] ml-0.5 whitespace-nowrap">
              {MONTH_NAMES_EN[currentMonth]} {currentYear}
              <span className="hidden 2xl:inline text-[12px] text-[#5f6368] font-normal ml-1.5">
                ({currentYear}년 {currentMonth + 1}월)
              </span>
            </h1>
          </div>
        )}
      </div>

      {/* Center: Primary View Switcher */}
      <nav className="flex items-center bg-[#e9eef6] p-1 rounded-full gap-0.5 overflow-x-auto max-w-full">
        <button
          onClick={() => onChangeView('dashboard')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap transition-all cursor-pointer ${
            activeView === 'dashboard'
              ? 'bg-white text-[#1a73e8] shadow-xs'
              : 'text-[#444746] hover:text-[#1f1f1f] hover:bg-white/50'
          }`}
        >
          <Flame className="w-3.5 h-3.5 text-[#d93025]" />
          <span>마감 임박(2달)</span>
          <span className="px-1.5 py-0.2 rounded-full text-[11px] font-semibold bg-[#fce8e6] text-[#c5221f]">
            {upcomingCount}
          </span>
        </button>

        <button
          onClick={() => onChangeView('annual-months')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap transition-all cursor-pointer ${
            activeView === 'annual-months'
              ? 'bg-white text-[#1a73e8] shadow-xs'
              : 'text-[#444746] hover:text-[#1f1f1f] hover:bg-white/50'
          }`}
        >
          <LayoutGrid className="w-3.5 h-3.5" />
          <span>연간 월별</span>
        </button>

        <button
          onClick={() => onChangeView('gcal-month')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap transition-all cursor-pointer ${
            activeView === 'gcal-month'
              ? 'bg-white text-[#1a73e8] shadow-xs'
              : 'text-[#444746] hover:text-[#1f1f1f] hover:bg-white/50'
          }`}
        >
          <CalendarIcon className="w-3.5 h-3.5" />
          <span>월간 캘린더</span>
        </button>

        <button
          onClick={() => onChangeView('directory')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap transition-all cursor-pointer ${
            activeView === 'directory'
              ? 'bg-white text-[#1a73e8] shadow-xs'
              : 'text-[#444746] hover:text-[#1f1f1f] hover:bg-white/50'
          }`}
        >
          <List className="w-3.5 h-3.5" />
          <span>연간 전체 리스트</span>
        </button>
      </nav>

      {/* Right: Search, Reference Date, Starred, ICS Export */}
      <div className="flex items-center gap-1.5 shrink-0">
        {activeView !== 'gcal-month' && (
          <div className="relative hidden xl:block">
            <Search className="w-4 h-4 text-[#5f6368] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onChangeSearch(e.target.value)}
              placeholder="학회·분야 검색..."
              className="w-48 pl-9 pr-3 py-1.5 text-[13px] bg-[#e9eef6] hover:bg-[#dfe6f2] focus:bg-white focus:ring-2 focus:ring-[#1a73e8] rounded-full outline-none transition-all placeholder:text-[#5f6368]"
            />
          </div>
        )}

        <label
          className="hidden xl:flex items-center gap-1 px-2.5 py-1 bg-white border border-[#dadce0] rounded-full text-[11.5px] text-[#444746]"
          title="D-day 및 2달 이내 마감 계산 기준일"
        >
          <span className="text-[#5f6368]">기준일</span>
          <input
            type="date"
            value={referenceDate}
            onChange={(e) => e.target.value && onChangeReferenceDate(e.target.value)}
            className="text-[11.5px] font-medium text-[#1f1f1f] bg-transparent outline-none cursor-pointer"
          />
        </label>

        <button
          onClick={onToggleStarredOnly}
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[12px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
            starredOnly
              ? 'bg-[#fef7e0] border-[#f9ab00] text-[#b06000]'
              : 'bg-white border-[#dadce0] text-[#444746] hover:bg-[#edf2fa]'
          }`}
          title="관심 학회(즐겨찾기)만 보기"
        >
          <Star
            className={`w-3.5 h-3.5 ${
              starredOnly ? 'fill-[#f9ab00] text-[#f9ab00]' : 'text-[#5f6368]'
            }`}
          />
          <span className="hidden sm:inline">관심</span>
          {starredCount > 0 && <span className="font-semibold">({starredCount})</span>}
        </button>

        <button
          onClick={onExportICS}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[12px] font-medium bg-[#c2e7ff] hover:bg-[#a8d8fb] text-[#001d35] transition-colors cursor-pointer whitespace-nowrap"
          title="현재 필터링된 일정을 Google 캘린더(.ics) 파일로 내보내기"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">.ics</span>
        </button>
      </div>
    </header>
  );
};
