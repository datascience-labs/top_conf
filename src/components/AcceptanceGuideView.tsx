import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  BarChart3,
  BookOpen,
  Calendar,
  GraduationCap,
  Info,
  MapPin,
  Search,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { formatKiiseTier } from '../i18n/translations';
import {
  DOMAINS,
  DOMAIN_MAP,
  type AudienceTag,
  type Conference,
  type DomainId,
  type Locale,
} from '../types/conference';
import { diffDays, formatFullKoDate } from '../utils/calendarUtils';

interface AcceptanceGuideViewProps {
  locale: Locale;
  conferences: Conference[];
  referenceDate: string;
  starredIds: Set<string>;
  onToggleStar: (id: string) => void;
  onSelectConference: (conf: Conference) => void;
  onOpenMonth: (year: number, monthIndex: number) => void;
}

type StudentTab = 'undergrad-domestic' | 'undergrad-global' | 'grad-top' | 'grad-strategic';
type RateSort = 'rate-asc' | 'rate-desc' | 'bk21' | 'acronym';

export function getRateColor(rate: number): { bar: string; bg: string; text: string } {
  if (rate < 20) return { bar: '#d93025', bg: '#fce8e6', text: '#b31412' };
  if (rate < 30) return { bar: '#f29900', bg: '#fef7e0', text: '#b06000' };
  if (rate < 45) return { bar: '#1a73e8', bg: '#e8f0fe', text: '#174ea6' };
  return { bar: '#0b8043', bg: '#e6f4ea', text: '#137333' };
}

export const AcceptanceGuideView: React.FC<AcceptanceGuideViewProps> = ({
  locale,
  conferences,
  referenceDate,
  starredIds,
  onToggleStar,
  onSelectConference,
  onOpenMonth,
}) => {
  const [activeStudentTab, setActiveStudentTab] = useState<StudentTab>('undergrad-domestic');
  const [domainFilter, setDomainFilter] = useState<DomainId | 'ALL'>('ALL');
  const [audienceFilter, setAudienceFilter] = useState<AudienceTag | 'ALL'>('ALL');
  const [onlyMultiTrack, setOnlyMultiTrack] = useState(false);
  const [localSearch, setLocalSearch] = useState('');
  const [sortBy, setSortBy] = useState<RateSort>('rate-asc');

  // Deduplicate by shortName for the Acceptance Rate Overview Matrix (prefer 2027 edition or the one with extraTracks)
  const uniqueConferences = useMemo(() => {
    const map = new Map<string, Conference>();
    for (const c of conferences) {
      const existing = map.get(c.shortName);
      if (!existing) {
        map.set(c.shortName, c);
      } else {
        const existingTracks = existing.extraTracks?.length || 0;
        const currTracks = c.extraTracks?.length || 0;
        const existingRec = existing.recommendation ? 1 : 0;
        const currRec = c.recommendation ? 1 : 0;
        if (
          currTracks + currRec > existingTracks + existingRec ||
          (c.edition === 2027 && existing.edition === 2028 && currTracks >= existingTracks)
        ) {
          map.set(c.shortName, c);
        }
      }
    }
    return Array.from(map.values());
  }, [conferences]);

  // Curated recommendations per tab
  const recommendedCards = useMemo(() => {
    return conferences
      .filter((c) => c.recommendation && c.recommendation.level === activeStudentTab)
      .sort((a, b) => {
        const aSub = a.milestones.submission || '9999-12-31';
        const bSub = b.milestones.submission || '9999-12-31';
        return aSub.localeCompare(bSub);
      });
  }, [conferences, activeStudentTab]);

  // Filtered Acceptance Rate Matrix
  const filteredMatrix = useMemo(() => {
    const q = localSearch.trim().toLowerCase();
    return uniqueConferences
      .filter((c) => {
        if (c.mainAcceptanceRate === undefined) return false;
        if (domainFilter !== 'ALL' && c.domain !== domainFilter) return false;
        if (audienceFilter !== 'ALL' && !c.audienceTags?.includes(audienceFilter)) return false;
        if (onlyMultiTrack && (c.acceptanceRates?.length || 0) < 2) return false;
        if (q) {
          const trackStr = (c.acceptanceRates || [])
            .map((r) => `${r.trackKo} ${r.trackEn}`)
            .join(' ');
          const hay = `${c.acronym} ${c.shortName} ${c.fullName} ${c.domain} ${c.coreRank} ${c.ccfRank} ${c.societyName || ''} ${trackStr}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'rate-asc') {
          return (a.mainAcceptanceRate ?? 100) - (b.mainAcceptanceRate ?? 100);
        }
        if (sortBy === 'rate-desc') {
          return (b.mainAcceptanceRate ?? 0) - (a.mainAcceptanceRate ?? 0);
        }
        if (sortBy === 'bk21') {
          if (b.bk21If !== a.bk21If) return b.bk21If - a.bk21If;
          return (a.mainAcceptanceRate ?? 100) - (b.mainAcceptanceRate ?? 100);
        }
        return a.shortName.localeCompare(b.shortName);
      });
  }, [uniqueConferences, domainFilter, audienceFilter, onlyMultiTrack, localSearch, sortBy]);

  const studentTabs: {
    id: StudentTab;
    badge: string;
    titleKo: string;
    titleEn: string;
    descKo: string;
    descEn: string;
    accent: string;
  }[] = [
    {
      id: 'undergrad-domestic',
      badge: locale === 'ko' ? '학부 3–4학년 · 입문 1단계' : 'Undergrad 3rd–4th · Step 1',
      titleKo: '학부생 첫 논문 · 국내 학술대회 추천',
      titleEn: 'Undergrad First Paper (KR Domestic)',
      descKo:
        '캡스톤 디자인·학부 연구생(URP) 결과를 첫 논문으로 완성하기 좋은 국내 주요 학회(정보과학회·콘텐츠학회·정보통신학회·통신학회·멀티미디어학회). 채택률 70~84%, 학부생 전용 경진대회 운영.',
      descEn:
        'Best domestic Korean societies for turning capstone or undergraduate research into a first published paper (70–84% acceptance, dedicated student contests).',
      accent: '#0b8043',
    },
    {
      id: 'undergrad-global',
      badge: locale === 'ko' ? '학부 3–4학년 · 글로벌 2단계' : 'Undergrad 3rd–4th · Step 2',
      titleKo: '학부생 글로벌 무대 (Student · Demo · 서울 개최)',
      titleEn: 'Undergrad Global (Student / Demo / Seoul)',
      descKo:
        'Student Research Competition(SRC), System Demo, Short Paper(32~48% 채택률) 및 2027 서울·교토 개최 글로벌 학회! 대학원 진학·유학 포트폴리오에 압도적인 차별화를 제공합니다.',
      descEn:
        'High-impact global entry points via Student Research Competitions, Demos, Short Papers (32–55%), and 2027 Seoul/Kyoto-hosted flagships.',
      accent: '#1a73e8',
    },
    {
      id: 'grad-top',
      badge: locale === 'ko' ? '대학원생 · 최우수 목표' : 'Grad Students · Top-Tier',
      titleKo: '석·박사 최우수 플래그십 (BK21 IF 4 · CORE A*)',
      titleEn: 'Grad Flagships (BK21 IF 4 · CORE A*)',
      descKo:
        '졸업 요건·BK21 우수 실적·박사 학위 핵심 논문을 위한 세계 최고 권위 학회(채택률 18~27%). 리버털 일정과 Datasets/ADS 트랙 전략을 함께 확인하세요.',
      descEn:
        'World-leading flagship venues (18–27% acceptance) for BK21 IF 4 credit, PhD dissertations, and top academic recognition.',
      accent: '#d93025',
    },
    {
      id: 'grad-strategic',
      badge: locale === 'ko' ? '대학원생 · 고효율 전략' : 'Grad Students · Strategic',
      titleKo: '석사 1–2년차 고효율 전략 학회 (IF 2~3 · CORE A)',
      titleEn: 'Strategic MS/PhD Venues (IF 2–3 · CORE A)',
      descKo:
        'Main+Findings 이중 채택(EMNLP ~41%), 멀티트랙(CIKM·RecSys), 높은 채택률(WACV 33.5%, INTERSPEECH 47.5%)로 석사 2년 내 국제 1저자 실적을 안정적으로 확보하기 좋은 학회입니다.',
      descEn:
        'High-ROI international venues featuring dual Main/Findings tracks, specialized communities, and 23–48% acceptance rates.',
      accent: '#8e24aa',
    },
  ];

  const currentTabInfo = studentTabs.find((st) => st.id === activeStudentTab)!;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-6">
      {/* ==================== SECTION A: GRAD & UNDERGRAD RECOMMENDATIONS ==================== */}
      <section className="bg-white rounded-[24px] border border-[#e0e3eb] overflow-hidden shadow-2xs">
        <div className="px-5 py-4 bg-gradient-to-r from-[#f8fafd] via-white to-[#edf3fe] border-b border-[#e0e3eb]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-[#1a73e8]" />
                <h1 className="text-[19px] font-bold text-[#1f1f1f]">
                  {locale === 'ko'
                    ? '대학원생 · 학부생(3–4학년) 맞춤 학술대회 추천 가이드'
                    : 'Recommended Conferences for Graduate & Undergrad (3rd–4th Year) Students'}
                </h1>
              </div>
              <p className="text-[12.5px] text-[#5f6368] mt-1">
                {locale === 'ko'
                  ? '학생 단계(학부 3~4학년 첫 논문 / 글로벌 Student·Demo / 대학원 최우수·전략)별로 가장 현실적이고 효과적인 투고 학회와 트랙을 추천합니다.'
                  : 'Tailored conference and track roadmaps for 3rd–4th year undergraduates (domestic first papers & global student/demo tracks) and MS/PhD researchers.'}
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#fef7e0] border border-[#fdd663] text-[11.5px] font-medium text-[#b06000]">
              <Info className="w-3.5 h-3.5 shrink-0" />
              <span>
                {locale === 'ko'
                  ? 'BK21 팁: Full 100% · Short -1점 · Demo/Poster/Workshop은 네트워킹·포트폴리오용'
                  : 'BK21 Tip: Full = 100% · Short = -1 pt · Demo/Workshop = great for portfolio & networking'}
              </span>
            </div>
          </div>

          {/* 4 Persona Selector Tabs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 mt-4">
            {studentTabs.map((tab) => {
              const active = activeStudentTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveStudentTab(tab.id)}
                  className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                    active
                      ? 'bg-white shadow-sm ring-2 ring-offset-1'
                      : 'bg-[#f8fafd] border-[#e0e3eb] hover:bg-white'
                  }`}
                  style={
                    active
                      ? { borderColor: tab.accent }
                      : undefined
                  }
                >
                  <span
                    className="inline-block px-2 py-0.5 rounded-full text-[10.5px] font-bold text-white"
                    style={{ backgroundColor: tab.accent }}
                  >
                    {tab.badge}
                  </span>
                  <div className="text-[13.5px] font-bold text-[#1f1f1f] mt-2 leading-snug">
                    {locale === 'ko' ? tab.titleKo : tab.titleEn}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Persona Description + Cards */}
        <div className="p-5 space-y-4">
          <div
            className="px-4 py-3 rounded-2xl text-[13px] leading-relaxed border"
            style={{
              backgroundColor: `${currentTabInfo.accent}0d`,
              borderColor: `${currentTabInfo.accent}33`,
              color: '#1f1f1f',
            }}
          >
            <strong style={{ color: currentTabInfo.accent }}>
              {locale === 'ko' ? '추천 전략: ' : 'Strategy: '}
            </strong>
            {locale === 'ko' ? currentTabInfo.descKo : currentTabInfo.descEn}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {recommendedCards.map((conf) => {
              const dom = DOMAIN_MAP[conf.domain];
              const rec = conf.recommendation!;
              const rateColor = getRateColor(conf.mainAcceptanceRate ?? 30);
              const subIso = conf.milestones.submission;
              const subDday = subIso ? diffDays(referenceDate, subIso) : null;
              const isStarred = starredIds.has(conf.id);

              return (
                <div
                  key={conf.id}
                  onClick={() => onSelectConference(conf)}
                  className="rounded-2xl border border-[#dadce0] hover:border-[#1a73e8] hover:shadow-md transition-all p-4 flex flex-col justify-between bg-white cursor-pointer"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[16px] font-bold text-[#1f1f1f]">
                            {conf.acronym}
                          </span>
                          <span
                            className="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                            style={{ backgroundColor: dom.bgLight, color: dom.textDark }}
                          >
                            {locale === 'ko' ? dom.shortKo : dom.shortEn}
                          </span>
                        </div>
                        <div className="text-[11.5px] text-[#5f6368] mt-0.5 line-clamp-1">
                          {conf.fullName}
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleStar(conf.id);
                        }}
                        className="p-1.5 rounded-full hover:bg-[#f1f3f4] shrink-0 cursor-pointer"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            isStarred ? 'fill-[#f9ab00] text-[#f9ab00]' : 'text-[#9aa0a6]'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Rank + Acceptance Rate Chips */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {conf.bk21If > 0 ? (
                        <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-[#1a73e8] text-white">
                          BK21 IF {conf.bk21If}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-[#00695c] text-white">
                          {conf.societyName || (locale === 'ko' ? '국내학회' : 'KR Domestic')}
                        </span>
                      )}
                      {conf.coreRank !== 'N/A' && (
                        <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-[#f3e8fd] text-[#681da8]">
                          CORE {conf.coreRank}
                        </span>
                      )}
                      {conf.ccfRank !== 'N/A' && (
                        <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-[#e0f2f1] text-[#00695c]">
                          CCF {conf.ccfRank}
                        </span>
                      )}
                      {conf.mainAcceptanceRate !== undefined && (
                        <span
                          className="px-2 py-0.5 rounded-full text-[10.5px] font-bold"
                          style={{ backgroundColor: rateColor.bg, color: rateColor.text }}
                        >
                          {locale === 'ko' ? '메인 채택률' : 'Main'} {conf.mainAcceptanceRate.toFixed(1)}%
                        </span>
                      )}
                    </div>

                    {/* Recommendation Reason */}
                    <p className="text-[12.5px] text-[#3c4043] leading-relaxed">
                      {locale === 'ko' ? rec.reasonKo : rec.reasonEn}
                    </p>

                    {/* Recommended Tracks Box */}
                    <div className="px-3 py-2 rounded-xl bg-[#f8fafd] border border-[#e0e3eb] text-[11.5px]">
                      <span className="font-semibold text-[#174ea6]">
                        <Sparkles className="w-3 h-3 inline mr-1" />
                        {locale === 'ko' ? '추천 트랙: ' : 'Target Tracks: '}
                      </span>
                      <span className="text-[#1f1f1f] font-medium">
                        {locale === 'ko' ? rec.recommendedTracksKo : rec.recommendedTracksEn}
                      </span>
                    </div>
                  </div>

                  {/* Footer Meta */}
                  <div className="mt-3 pt-2.5 border-t border-[#f1f3f4] flex items-center justify-between text-[11.5px]">
                    <div className="text-[#5f6368] inline-flex items-center gap-1 truncate max-w-[55%]">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{conf.location}</span>
                    </div>
                    {subIso && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const [y, m] = subIso.split('-').map(Number);
                          onOpenMonth(y, m - 1);
                        }}
                        className="inline-flex items-center gap-1 font-mono font-semibold text-[#1a73e8] hover:underline cursor-pointer shrink-0"
                      >
                        <Calendar className="w-3 h-3" />
                        <span>{formatFullKoDate(subIso)}</span>
                        {subDday !== null && subDday >= 0 && (
                          <span className="text-[#d93025]">(D-{subDday})</span>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== SECTION B: TRACK-BY-TRACK ACCEPTANCE RATE MATRIX ==================== */}
      <section className="bg-white rounded-[24px] border border-[#e0e3eb] overflow-hidden shadow-2xs">
        <div className="p-5 border-b border-[#eceff1] space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-[#1a73e8]" />
                <h2 className="text-[18px] font-bold text-[#1f1f1f]">
                  {locale === 'ko'
                    ? '학술대회 트랙별 Acceptance Rate 한눈에 보기'
                    : 'Track-by-Track Conference Acceptance Rates at a Glance'}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[12px] font-bold bg-[#e8f0fe] text-[#174ea6]">
                  {filteredMatrix.length}
                </span>
              </div>
              <p className="text-[12px] text-[#5f6368] mt-0.5">
                {locale === 'ko'
                  ? '2025~2026년 최신 공식 통계 및 예년 평균 기준으로 Main · Oral · Findings · Short · Demo · Student 트랙별 채택률을 비교합니다.'
                  : 'Compare Main, Oral, Spotlight, Findings, Short, Demo, and Student track acceptance rates based on 2025–2026 official stats & historical averages.'}
              </p>
            </div>

            {/* Color Legend */}
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
              <span className="px-2 py-0.5 rounded-full bg-[#fce8e6] text-[#b31412]">
                &lt;20% {locale === 'ko' ? '초고경쟁' : 'Very Selective'}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#fef7e0] text-[#b06000]">
                20–30% {locale === 'ko' ? '고경쟁' : 'Selective'}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#e8f0fe] text-[#174ea6]">
                30–45% {locale === 'ko' ? '중상' : 'Moderate'}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#e6f4ea] text-[#137333]">
                45%+ {locale === 'ko' ? '입문/트랙 친화' : 'Accessible / Demo'}
              </span>
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#f1f3f4] text-[12px]">
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#5f6368] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder={
                  locale === 'ko'
                    ? '학회명, 트랙(Demo, Findings, Short)...'
                    : 'Search venue or track (Demo, Short)...'
                }
                className="w-full pl-8 pr-3 py-1.5 text-[12.5px] bg-[#f1f3f4] focus:bg-white focus:ring-2 focus:ring-[#1a73e8] rounded-full outline-none"
              />
            </div>

            <select
              value={domainFilter}
              onChange={(e) => setDomainFilter(e.target.value as DomainId | 'ALL')}
              className="px-3 py-1.5 rounded-full border border-[#dadce0] bg-white font-medium text-[#3c4043] outline-none cursor-pointer"
            >
              <option value="ALL">{locale === 'ko' ? '모든 분야 (12개)' : 'All Domains (12)'}</option>
              {DOMAINS.map((d) => (
                <option key={d.id} value={d.id}>
                  {locale === 'ko' ? d.shortKo : d.shortEn}
                </option>
              ))}
            </select>

            <select
              value={audienceFilter}
              onChange={(e) => setAudienceFilter(e.target.value as AudienceTag | 'ALL')}
              className="px-3 py-1.5 rounded-full border border-[#dadce0] bg-white font-medium text-[#3c4043] outline-none cursor-pointer"
            >
              <option value="ALL">
                {locale === 'ko' ? '참가 대상 전체' : 'All Student Levels'}
              </option>
              <option value="undergrad-domestic">
                {locale === 'ko' ? '학부 3–4학년 (국내 입문)' : 'Undergrad 3–4th (KR Domestic)'}
              </option>
              <option value="undergrad-global">
                {locale === 'ko' ? '학부 3–4학년 (글로벌 Student/Demo)' : 'Undergrad 3–4th (Global Track)'}
              </option>
              <option value="grad-top">
                {locale === 'ko' ? '대학원생 최우수 (BK21 IF 4 / A*)' : 'Grad Top-Tier (IF 4 / A*)'}
              </option>
              <option value="grad-strategic">
                {locale === 'ko' ? '대학원생 전략 타깃 (IF 2–3)' : 'Grad Strategic (IF 2–3)'}
              </option>
            </select>

            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#e0f2f1] text-[#00695c] font-medium cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyMultiTrack}
                onChange={(e) => setOnlyMultiTrack(e.target.checked)}
                className="accent-[#00897b]"
              />
              {locale === 'ko' ? '멀티 트랙(2개 이상)만 비교' : 'Multi-track venues only'}
            </label>

            <div className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#f1f3f4] text-[#3c4043]">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#5f6368]" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as RateSort)}
                className="bg-transparent font-medium outline-none cursor-pointer"
              >
                <option value="rate-asc">
                  {locale === 'ko' ? '채택률 낮은순 (고경쟁순)' : 'Most Selective First'}
                </option>
                <option value="rate-desc">
                  {locale === 'ko' ? '채택률 높은순 (접근성순)' : 'Highest Acceptance First'}
                </option>
                <option value="bk21">
                  {locale === 'ko' ? 'BK21 IF 높은순' : 'BK21 IF High→Low'}
                </option>
                <option value="acronym">
                  {locale === 'ko' ? '학회명순' : 'Name (A→Z)'}
                </option>
              </select>
            </div>
          </div>
        </div>

        {/* Visual Track-by-Track Cards Grid */}
        <div className="p-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 bg-[#fafbfd]">
          {filteredMatrix.map((conf) => {
            const dom = DOMAIN_MAP[conf.domain];
            const tracks = conf.acceptanceRates || [];
            const mainCol = getRateColor(conf.mainAcceptanceRate ?? 25);

            return (
              <div
                key={conf.shortName}
                onClick={() => onSelectConference(conf)}
                className="bg-white rounded-2xl border border-[#e0e3eb] hover:border-[#1a73e8] hover:shadow-md transition-all p-4 flex flex-col justify-between cursor-pointer"
              >
                <div>
                  {/* Card Top */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[15.5px] font-bold text-[#1f1f1f]">
                          {conf.shortName}
                        </span>
                        <span
                          className="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                          style={{ backgroundColor: dom.bgLight, color: dom.textDark }}
                        >
                          {locale === 'ko' ? dom.shortKo : dom.shortEn}
                        </span>
                        {conf.bk21If > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#e8f0fe] text-[#174ea6]">
                            IF {conf.bk21If}
                          </span>
                        )}
                        {conf.coreRank !== 'N/A' && (
                          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#f3e8fd] text-[#681da8]">
                            CORE {conf.coreRank}
                          </span>
                        )}
                        {conf.ccfRank !== 'N/A' && (
                          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#e0f2f1] text-[#00695c]">
                            CCF {conf.ccfRank}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#5f6368] truncate mt-0.5">
                        {conf.fullName}
                      </div>
                    </div>

                    <div
                      className="px-2.5 py-1 rounded-xl text-center shrink-0"
                      style={{ backgroundColor: mainCol.bg, color: mainCol.text }}
                    >
                      <div className="text-[15px] font-extrabold leading-none">
                        {conf.mainAcceptanceRate?.toFixed(1)}%
                      </div>
                      <div className="text-[9.5px] font-medium mt-0.5 opacity-80">
                        {conf.acceptanceRateYear}{' '}
                        {conf.acceptanceRateBasis === 'official'
                          ? locale === 'ko'
                            ? '공식'
                            : 'official'
                          : locale === 'ko'
                          ? '예년평균'
                          : 'typical'}
                      </div>
                    </div>
                  </div>

                  {/* Per-Track Horizontal Bars */}
                  <div className="mt-3.5 space-y-2">
                    {tracks.map((tr, idx) => {
                      const col = getRateColor(tr.rate);
                      return (
                        <div key={idx} className="space-y-0.5">
                          <div className="flex items-center justify-between text-[11.5px]">
                            <span className="font-medium text-[#3c4043] truncate pr-2">
                              {locale === 'ko' ? tr.trackKo : tr.trackEn}
                              {(locale === 'ko' ? tr.noteKo : tr.noteEn) && (
                                <span className="text-[10px] text-[#70757a] ml-1.5">
                                  ({locale === 'ko' ? tr.noteKo : tr.noteEn})
                                </span>
                              )}
                            </span>
                            <span
                              className="font-mono font-bold shrink-0"
                              style={{ color: col.text }}
                            >
                              {tr.rate.toFixed(1)}%
                            </span>
                          </div>
                          <div className="h-2 w-full bg-[#f1f3f4] rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all"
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

                {/* Audience Tags Footer */}
                <div className="mt-3 pt-2.5 border-t border-[#f1f3f4] flex items-center justify-between gap-2 text-[10.5px]">
                  <div className="flex flex-wrap gap-1">
                    {conf.audienceTags?.includes('undergrad-domestic') && (
                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#e6f4ea] text-[#137333] font-semibold">
                        <Users className="w-2.5 h-2.5" />
                        {locale === 'ko' ? '학부 3~4 추천' : 'Undergrad Rec.'}
                      </span>
                    )}
                    {conf.audienceTags?.includes('undergrad-global') && (
                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#e8f0fe] text-[#174ea6] font-semibold">
                        <BookOpen className="w-2.5 h-2.5" />
                        {locale === 'ko' ? '학부 글로벌 트랙' : 'Undergrad Track'}
                      </span>
                    )}
                    {conf.audienceTags?.includes('grad-top') && (
                      <span className="px-2 py-0.5 rounded-full bg-[#fce8e6] text-[#b31412] font-semibold">
                        {locale === 'ko' ? '대학원 최우수' : 'Grad Flagship'}
                      </span>
                    )}
                    {conf.audienceTags?.includes('grad-strategic') && (
                      <span className="px-2 py-0.5 rounded-full bg-[#f3e8fd] text-[#681da8] font-semibold">
                        {locale === 'ko' ? '대학원 전략' : 'Grad Strategic'}
                      </span>
                    )}
                  </div>
                  <span className="text-[#5f6368] shrink-0">
                    {formatKiiseTier(conf.kiiseTier, locale, conf.kiise2026Grade)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
