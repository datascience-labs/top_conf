import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Search,
  Star,
} from 'lucide-react';
import {
  DOMAINS,
  DOMAIN_MAP,
  type Conference,
  type DomainId,
  type KiiseTier,
} from '../types/conference';
import {
  diffDays,
  downloadICS,
  formatFullKoDate,
  formatRangeKo,
  projectConferenceEvents,
} from '../utils/calendarUtils';

interface AnnualDirectoryViewProps {
  conferences: Conference[];
  referenceDate: string;
  initialDomainFilter: DomainId | 'ALL';
  globalSearchQuery: string;
  onChangeGlobalSearch: (q: string) => void;
  starredIds: Set<string>;
  onToggleStar: (id: string) => void;
  onSelectConference: (conf: Conference) => void;
  onJumpToMonth: (year: number, monthIndex: number) => void;
}

type SortKey = 'submission' | 'conference' | 'bk21' | 'acronym';

export const AnnualDirectoryView: React.FC<AnnualDirectoryViewProps> = ({
  conferences,
  referenceDate,
  initialDomainFilter,
  globalSearchQuery,
  onChangeGlobalSearch,
  starredIds,
  onToggleStar,
  onSelectConference,
  onJumpToMonth,
}) => {
  const [domainFilter, setDomainFilter] = useState<DomainId | 'ALL'>(initialDomainFilter);
  const [bk21Filter, setBk21Filter] = useState<number | 'ALL'>('ALL');
  const [kiiseFilter, setKiiseFilter] = useState<KiiseTier | 'ALL'>('ALL');
  const [editionFilter, setEditionFilter] = useState<'ALL' | 2027 | 2028>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'confirmed' | 'estimated'>('ALL');
  const [sortBy, setSortBy] = useState<SortKey>('submission');

  // Sync if user jumped here from Dashboard domain card
  React.useEffect(() => {
    setDomainFilter(initialDomainFilter);
  }, [initialDomainFilter]);

  const filteredList = useMemo(() => {
    const q = globalSearchQuery.trim().toLowerCase();
    return conferences
      .filter((c) => {
        if (domainFilter !== 'ALL' && c.domain !== domainFilter) return false;
        if (bk21Filter !== 'ALL' && c.bk21If !== bk21Filter) return false;
        if (kiiseFilter !== 'ALL' && c.kiiseTier !== kiiseFilter) return false;
        if (editionFilter !== 'ALL' && c.edition !== editionFilter) return false;
        if (statusFilter !== 'ALL' && c.dateStatus !== statusFilter) return false;
        if (q) {
          const hay = `${c.acronym} ${c.fullName} ${c.domain} ${c.location} ${c.subTags.join(' ')} ${c.kiiseTier} IF${c.bk21If}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'submission') {
          const aSub = a.milestones.submission || '9999-12-31';
          const bSub = b.milestones.submission || '9999-12-31';
          return aSub.localeCompare(bSub);
        }
        if (sortBy === 'conference') {
          const aConf = a.milestones.conferenceStart || '9999-12-31';
          const bConf = b.milestones.conferenceStart || '9999-12-31';
          return aConf.localeCompare(bConf);
        }
        if (sortBy === 'bk21') {
          if (b.bk21If !== a.bk21If) return b.bk21If - a.bk21If;
          return a.acronym.localeCompare(b.acronym);
        }
        return a.acronym.localeCompare(b.acronym);
      });
  }, [
    conferences,
    domainFilter,
    bk21Filter,
    kiiseFilter,
    editionFilter,
    statusFilter,
    globalSearchQuery,
    sortBy,
  ]);

  const jumpDate = (iso: string | undefined, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!iso) return;
    const [y, m] = iso.split('-').map(Number);
    onJumpToMonth(y, m - 1);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-4">
      {/* Search & Multi-Facet Filter Bar */}
      <div className="bg-white rounded-[22px] border border-[#e0e3eb] p-4 sm:p-5 shadow-2xs space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[19px] font-semibold text-[#1f1f1f]">
              2027 BK21 · 한국정보과학회(KIISE) 연간 컨퍼런스 전체 리스트
            </h1>
            <p className="text-[12px] text-[#5f6368] mt-0.5">
              총 <strong>{filteredList.length}건</strong> 표시 중 · 날짜 배지를 클릭하면 해당 월의 구글 캘린더로 즉시 이동합니다.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#5f6368] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={globalSearchQuery}
              onChange={(e) => onChangeGlobalSearch(e.target.value)}
              placeholder="학회명, 분야, 도시, 태그 검색..."
              className="w-full pl-9 pr-3 py-2 text-[13px] bg-[#f1f3f4] focus:bg-white focus:ring-2 focus:ring-[#1a73e8] rounded-full outline-none transition-all"
            />
          </div>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#f1f3f4] text-[12px]">
          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value as DomainId | 'ALL')}
            className="px-3 py-1.5 rounded-full border border-[#dadce0] bg-white font-medium text-[#3c4043] outline-none cursor-pointer"
          >
            <option value="ALL">모든 CS 분야 (10개)</option>
            {DOMAINS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.shortKo} · {d.labelKo}
              </option>
            ))}
          </select>

          <select
            value={bk21Filter === 'ALL' ? 'ALL' : String(bk21Filter)}
            onChange={(e) =>
              setBk21Filter(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))
            }
            className="px-3 py-1.5 rounded-full border border-[#dadce0] bg-white font-medium text-[#3c4043] outline-none cursor-pointer"
          >
            <option value="ALL">BK21 인정 IF 전체</option>
            <option value="4">BK21 IF 4 (최우수)</option>
            <option value="3">BK21 IF 3</option>
            <option value="2">BK21 IF 2</option>
            <option value="1">BK21 IF 1</option>
            <option value="0">KIISE 국내주요</option>
          </select>

          <select
            value={kiiseFilter}
            onChange={(e) => setKiiseFilter(e.target.value as KiiseTier | 'ALL')}
            className="px-3 py-1.5 rounded-full border border-[#dadce0] bg-white font-medium text-[#3c4043] outline-none cursor-pointer"
          >
            <option value="ALL">정보과학회(KIISE) 등급 전체</option>
            <option value="최우수">KIISE 최우수</option>
            <option value="우수">KIISE 우수</option>
            <option value="국내주요">KIISE 국내주요</option>
          </select>

          <select
            value={editionFilter === 'ALL' ? 'ALL' : String(editionFilter)}
            onChange={(e) =>
              setEditionFilter(
                e.target.value === 'ALL' ? 'ALL' : (Number(e.target.value) as 2027 | 2028)
              )
            }
            className="px-3 py-1.5 rounded-full border border-[#dadce0] bg-white font-medium text-[#3c4043] outline-none cursor-pointer"
          >
            <option value="ALL">전체 에디션 (2027+2028투고)</option>
            <option value="2027">2027 개최 학회</option>
            <option value="2028">2027 하반기 투고 (2028 개최)</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'ALL' | 'confirmed' | 'estimated')
            }
            className="px-3 py-1.5 rounded-full border border-[#dadce0] bg-white font-medium text-[#3c4043] outline-none cursor-pointer"
          >
            <option value="ALL">확정/예상 전체</option>
            <option value="confirmed">2027 공식 확정</option>
            <option value="estimated">2026 기준 예상</option>
          </select>

          <div className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#f1f3f4] text-[#3c4043]">
            <ArrowUpDown className="w-3.5 h-3.5 text-[#5f6368]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="bg-transparent font-medium outline-none cursor-pointer"
            >
              <option value="submission">투고 마감일순</option>
              <option value="conference">학회 행사일순</option>
              <option value="bk21">BK21 IF 높은순</option>
              <option value="acronym">학회명 가나다순</option>
            </select>
          </div>
        </div>
      </div>

      {/* Responsive Table */}
      <div className="bg-white rounded-[22px] border border-[#e0e3eb] shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[980px]">
            <thead>
              <tr className="bg-[#f8fafd] border-b border-[#e0e3eb] text-[11px] font-semibold text-[#5f6368] uppercase tracking-wider">
                <th className="py-3 pl-4 pr-2 w-10">관심</th>
                <th className="py-3 px-3">학회명 / 분야</th>
                <th className="py-3 px-2.5 text-center">BK21 / KIISE</th>
                <th className="py-3 px-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#d93025]" />
                    Submission 마감
                  </span>
                </th>
                <th className="py-3 px-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#8e24aa]" />
                    Rebuttal
                  </span>
                </th>
                <th className="py-3 px-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#039be5]" />
                    합격 통보
                  </span>
                </th>
                <th className="py-3 px-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#0b8043]" />
                    학회 행사 / 장소
                  </span>
                </th>
                <th className="py-3 pl-2 pr-4 text-right">링크 · ICS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1f3f4] text-[13px]">
              {filteredList.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-[#5f6368]">
                    검색 조건에 맞는 학술대회가 없습니다.
                  </td>
                </tr>
              ) : (
                filteredList.map((conf) => {
                  const dom = DOMAIN_MAP[conf.domain];
                  const isStarred = starredIds.has(conf.id);
                  const ms = conf.milestones;
                  const subDday = ms.submission ? diffDays(referenceDate, ms.submission) : null;

                  return (
                    <tr
                      key={conf.id}
                      onClick={() => onSelectConference(conf)}
                      className="hover:bg-[#f8fafd] transition-colors cursor-pointer"
                    >
                      <td className="py-3 pl-4 pr-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleStar(conf.id);
                          }}
                          className="p-1 rounded-full hover:bg-[#e8edf5] cursor-pointer"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              isStarred ? 'fill-[#f9ab00] text-[#f9ab00]' : 'text-[#bdc1c6]'
                            }`}
                          />
                        </button>
                      </td>

                      <td className="py-3 px-3 max-w-[280px]">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-[#1f1f1f]">{conf.acronym}</span>
                          <span
                            className="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                            style={{
                              backgroundColor: dom.bgLight,
                              color: dom.textDark,
                            }}
                          >
                            {dom.shortKo}
                          </span>
                          {conf.dateStatus === 'confirmed' ? (
                            <span
                              className="inline-flex items-center gap-0.5 text-[10px] font-medium text-[#137333]"
                              title={conf.basisNote}
                            >
                              <CheckCircle2 className="w-3 h-3" /> 확정
                            </span>
                          ) : (
                            <span
                              className="inline-flex items-center gap-0.5 text-[10px] font-medium text-[#b06000]"
                              title={conf.basisNote}
                            >
                              <Clock className="w-3 h-3" /> 예상
                            </span>
                          )}
                        </div>
                        <div className="text-[11.5px] text-[#5f6368] truncate mt-0.5">
                          {conf.fullName}
                        </div>
                      </td>

                      <td className="py-3 px-2.5 text-center whitespace-nowrap">
                        <div className="flex flex-col items-center gap-1">
                          {conf.bk21If > 0 ? (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                conf.bk21If === 4
                                  ? 'bg-[#1a73e8] text-white'
                                  : conf.bk21If === 3
                                  ? 'bg-[#e0f2f1] text-[#00695c]'
                                  : 'bg-[#fef7e0] text-[#b06000]'
                              }`}
                            >
                              BK21 IF {conf.bk21If}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#eceff1] text-[#37474f]">
                              국내학술
                            </span>
                          )}
                          <span className="text-[10.5px] font-medium text-[#5f6368]">
                            KIISE {conf.kiiseTier}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        {ms.submission ? (
                          <button
                            onClick={(e) => jumpDate(ms.submission, e)}
                            className="inline-flex flex-col items-start px-2.5 py-1 rounded-xl bg-[#fce8e6]/70 hover:bg-[#fce8e6] transition-colors cursor-pointer"
                          >
                            <span className="font-mono text-[12px] font-semibold text-[#b31412]">
                              {formatFullKoDate(ms.submission)}
                            </span>
                            {subDday !== null && (
                              <span
                                className={`text-[10px] font-semibold ${
                                  subDday < 0
                                    ? 'text-[#70757a]'
                                    : subDday <= 60
                                    ? 'text-[#d93025]'
                                    : 'text-[#5f6368]'
                                }`}
                              >
                                {subDday < 0
                                  ? '마감됨'
                                  : subDday === 0
                                  ? 'D-Day'
                                  : `D-${subDday}`}
                              </span>
                            )}
                          </button>
                        ) : (
                          <span className="text-[#9aa0a6] text-[12px]">-</span>
                        )}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        {ms.rebuttalStart ? (
                          <button
                            onClick={(e) => jumpDate(ms.rebuttalStart, e)}
                            className="px-2 py-1 rounded-lg bg-[#f3e5f5]/80 hover:bg-[#f3e5f5] font-mono text-[11.5px] font-medium text-[#6a1b9a] cursor-pointer"
                          >
                            {formatRangeKo(ms.rebuttalStart, ms.rebuttalEnd)}
                          </button>
                        ) : (
                          <span className="text-[#9aa0a6] text-[12px]">-</span>
                        )}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        {ms.notification ? (
                          <button
                            onClick={(e) => jumpDate(ms.notification, e)}
                            className="px-2 py-1 rounded-lg bg-[#e1f5fe]/80 hover:bg-[#e1f5fe] font-mono text-[11.5px] font-medium text-[#0277bd] cursor-pointer"
                          >
                            {formatFullKoDate(ms.notification)}
                          </button>
                        ) : (
                          <span className="text-[#9aa0a6] text-[12px]">-</span>
                        )}
                      </td>

                      <td className="py-3 px-3">
                        {ms.conferenceStart ? (
                          <button
                            onClick={(e) => jumpDate(ms.conferenceStart, e)}
                            className="text-left group cursor-pointer"
                          >
                            <div className="font-mono text-[12px] font-semibold text-[#137333] group-hover:underline">
                              {formatRangeKo(ms.conferenceStart, ms.conferenceEnd)}
                            </div>
                            <div className="text-[11px] text-[#5f6368] truncate max-w-[180px]">
                              {conf.location}
                            </div>
                          </button>
                        ) : (
                          <div className="text-[11.5px] text-[#70757a]">{conf.location}</div>
                        )}
                      </td>

                      <td className="py-3 pl-2 pr-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <a
                            href={conf.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="p-1.5 rounded-full hover:bg-[#e8edf5] text-[#5f6368] hover:text-[#1a73e8]"
                            title="공식 홈페이지"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              const evs = projectConferenceEvents([conf], []);
                              downloadICS(evs, `${conf.id}.ics`, `${conf.acronym}`);
                            }}
                            className="p-1.5 rounded-full hover:bg-[#e8edf5] text-[#5f6368] hover:text-[#0b8043] cursor-pointer"
                            title=".ics 다운로드"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
