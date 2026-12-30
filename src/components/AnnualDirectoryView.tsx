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
import { formatKiiseTier, getKiise2026BadgeStyle, UI_TEXT } from '../i18n/translations';
import { getRateColor } from './AcceptanceGuideView';
import {
  DOMAINS,
  DOMAIN_MAP,
  TRACK_TYPE_META,
  type CcfRank,
  type Conference,
  type CoreRank,
  type DomainId,
  type Kiise2026Grade,
  type Locale,
} from '../types/conference';
import {
  diffDays,
  downloadICS,
  formatFullKoDate,
  formatRangeKo,
  projectConferenceEvents,
} from '../utils/calendarUtils';

interface AnnualDirectoryViewProps {
  locale: Locale;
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

type SortKey = 'submission' | 'conference' | 'bk21' | 'rate-asc' | 'acronym';

export const AnnualDirectoryView: React.FC<AnnualDirectoryViewProps> = ({
  locale,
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
  const t = UI_TEXT[locale];
  const [domainFilter, setDomainFilter] = useState<DomainId | 'ALL'>(initialDomainFilter);
  const [kiise26Filter, setKiise26Filter] = useState<Kiise2026Grade | 'ALL'>('ALL');
  const [bk21Filter, setBk21Filter] = useState<number | 'ALL'>('ALL');
  const [coreFilter, setCoreFilter] = useState<CoreRank | 'ALL'>('ALL');
  const [ccfFilter, setCcfFilter] = useState<CcfRank | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'confirmed' | 'estimated'>('ALL');
  const [onlyWithTracks, setOnlyWithTracks] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>('submission');

  React.useEffect(() => {
    setDomainFilter(initialDomainFilter);
  }, [initialDomainFilter]);

  const filteredList = useMemo(() => {
    const q = globalSearchQuery.trim().toLowerCase();
    return conferences
      .filter((c) => {
        if (domainFilter !== 'ALL' && c.domain !== domainFilter) return false;
        if (kiise26Filter !== 'ALL' && c.kiise2026Grade !== kiise26Filter) return false;
        if (bk21Filter !== 'ALL' && c.bk21If !== bk21Filter) return false;
        if (coreFilter !== 'ALL' && c.coreRank !== coreFilter) return false;
        if (ccfFilter !== 'ALL' && c.ccfRank !== ccfFilter) return false;
        if (statusFilter !== 'ALL' && c.dateStatus !== statusFilter) return false;
        if (onlyWithTracks && (!c.extraTracks || c.extraTracks.length === 0)) return false;
        if (q) {
          const tracksText = (c.extraTracks || [])
            .map((tr) => `${tr.type} ${tr.nameKo} ${tr.nameEn}`)
            .join(' ');
          const hay = `${c.acronym} ${c.fullName} ${c.domain} ${c.location} ${c.subTags.join(' ')} ${c.kiiseTier} ${c.kiise2026Id || ''} KIISE26 ${c.kiise2026Grade || ''} ${c.kiise2026Area || ''} ${c.kiise2026Subfield || ''} IF${c.bk21If} CORE ${c.coreRank} CCF ${c.ccfRank} ${c.societyName || ''} ${tracksText}`.toLowerCase();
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
        if (sortBy === 'rate-asc') {
          return (a.mainAcceptanceRate ?? 100) - (b.mainAcceptanceRate ?? 100);
        }
        return a.acronym.localeCompare(b.acronym);
      });
  }, [
    conferences,
    domainFilter,
    kiise26Filter,
    bk21Filter,
    coreFilter,
    ccfFilter,
    statusFilter,
    onlyWithTracks,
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
            <h1 className="text-[19px] font-semibold text-[#1f1f1f]">{t.dirTitle}</h1>
            <p className="text-[12px] text-[#5f6368] mt-0.5">
              {t.dirCountPrefix} <strong>{filteredList.length}</strong> {t.dirCountSuffix}
            </p>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-[#5f6368] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={globalSearchQuery}
              onChange={(e) => onChangeGlobalSearch(e.target.value)}
              placeholder={t.dirSearchPlaceholder}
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
            <option value="ALL">{t.filterAllDomains}</option>
            {DOMAINS.map((d) => (
              <option key={d.id} value={d.id}>
                {locale === 'ko' ? `${d.shortKo} · ${d.labelKo}` : d.labelEn}
              </option>
            ))}
          </select>

          <select
            value={kiise26Filter}
            onChange={(e) => setKiise26Filter(e.target.value as Kiise2026Grade | 'ALL')}
            className="px-3 py-1.5 rounded-full border border-[#f6aea9] bg-[#fce8e6]/40 font-semibold text-[#b31412] outline-none cursor-pointer"
          >
            <option value="ALL">
              {locale === 'ko' ? '정보과학회 2026 등급 전체' : 'All KIISE 2026 Grades'}
            </option>
            <option value="SS">KIISE 2026 SS (최고 · 52)</option>
            <option value="S">KIISE 2026 S (20)</option>
            <option value="A">KIISE 2026 A (90)</option>
            <option value="B">KIISE 2026 B (48)</option>
            <option value="국내주요">
              {locale === 'ko' ? '국내 주요 학회' : 'KR Domestic Societies'}
            </option>
          </select>

          <select
            value={bk21Filter === 'ALL' ? 'ALL' : String(bk21Filter)}
            onChange={(e) =>
              setBk21Filter(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))
            }
            className="px-3 py-1.5 rounded-full border border-[#dadce0] bg-white font-medium text-[#3c4043] outline-none cursor-pointer"
          >
            <option value="ALL">{t.filterAllBk21}</option>
            <option value="4">BK21 IF 4</option>
            <option value="3">BK21 IF 3</option>
            <option value="2">BK21 IF 2</option>
            <option value="1">BK21 IF 1</option>
            <option value="0">{locale === 'ko' ? '국내 주요 학회' : 'KR Domestic'}</option>
          </select>

          <select
            value={coreFilter}
            onChange={(e) => setCoreFilter(e.target.value as CoreRank | 'ALL')}
            className="px-3 py-1.5 rounded-full border border-[#dadce0] bg-white font-medium text-[#3c4043] outline-none cursor-pointer"
          >
            <option value="ALL">{t.filterAllCore}</option>
            <option value="A*">CORE A*</option>
            <option value="A">CORE A</option>
            <option value="B">CORE B</option>
            <option value="C">CORE C</option>
          </select>

          <select
            value={ccfFilter}
            onChange={(e) => setCcfFilter(e.target.value as CcfRank | 'ALL')}
            className="px-3 py-1.5 rounded-full border border-[#dadce0] bg-white font-medium text-[#3c4043] outline-none cursor-pointer"
          >
            <option value="ALL">{t.filterAllCcf}</option>
            <option value="A">CCF A</option>
            <option value="B">CCF B</option>
            <option value="C">CCF C</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'ALL' | 'confirmed' | 'estimated')
            }
            className="px-3 py-1.5 rounded-full border border-[#dadce0] bg-white font-medium text-[#3c4043] outline-none cursor-pointer"
          >
            <option value="ALL">{t.filterAllStatus}</option>
            <option value="confirmed">{t.confirmedFull}</option>
            <option value="estimated">{t.estimatedFull}</option>
          </select>

          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#e0f2f1] text-[#00695c] font-medium cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyWithTracks}
              onChange={(e) => setOnlyWithTracks(e.target.checked)}
              className="accent-[#00897b]"
            />
            {locale === 'ko' ? 'Demo/Short/Student 트랙 포함' : 'Has Demo/Short/Student Tracks'}
          </label>

          <div className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#f1f3f4] text-[#3c4043]">
            <ArrowUpDown className="w-3.5 h-3.5 text-[#5f6368]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="bg-transparent font-medium outline-none cursor-pointer"
            >
              <option value="submission">{t.sortSub}</option>
              <option value="conference">{t.sortConf}</option>
              <option value="bk21">{t.sortBk21}</option>
              <option value="rate-asc">
                {locale === 'ko' ? '채택률 낮은순 (고경쟁)' : 'Acceptance Rate (Low→High)'}
              </option>
              <option value="acronym">{t.sortAcronym}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Responsive Table */}
      <div className="bg-white rounded-[22px] border border-[#e0e3eb] shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1060px]">
            <thead>
              <tr className="bg-[#f8fafd] border-b border-[#e0e3eb] text-[11px] font-semibold text-[#5f6368] uppercase tracking-wider">
                <th className="py-3 pl-4 pr-2 w-10">{t.colStar}</th>
                <th className="py-3 px-3">{t.colConf}</th>
                <th className="py-3 px-2.5 text-center">{t.colRank}</th>
                <th className="py-3 px-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#d93025]" />
                    {t.colSub}
                  </span>
                </th>
                <th className="py-3 px-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#8e24aa]" />
                    {t.colReb}
                  </span>
                </th>
                <th className="py-3 px-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#039be5]" />
                    {t.colNoti}
                  </span>
                </th>
                <th className="py-3 px-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#0b8043]" />
                    {t.colEvent}
                  </span>
                </th>
                <th className="py-3 pl-2 pr-4 text-right">{t.colLinks}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1f3f4] text-[13px]">
              {filteredList.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-[#5f6368]">
                    {t.noDirResults}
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

                      <td className="py-3 px-3 max-w-[310px]">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-[#1f1f1f]">{conf.acronym}</span>
                          <span
                            className="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                            style={{
                              backgroundColor: dom.bgLight,
                              color: dom.textDark,
                            }}
                          >
                            {locale === 'ko' ? dom.shortKo : dom.shortEn}
                          </span>
                          {conf.dateStatus === 'confirmed' ? (
                            <span
                              className="inline-flex items-center gap-0.5 text-[10px] font-medium text-[#137333]"
                              title={conf.basisNote}
                            >
                              <CheckCircle2 className="w-3 h-3" /> {t.confirmed}
                            </span>
                          ) : (
                            <span
                              className="inline-flex items-center gap-0.5 text-[10px] font-medium text-[#b06000]"
                              title={conf.basisNote}
                            >
                              <Clock className="w-3 h-3" /> {t.estimated}
                            </span>
                          )}
                        </div>
                        <div className="text-[11.5px] text-[#5f6368] truncate mt-0.5">
                          {conf.fullName}
                        </div>
                        {conf.extraTracks && conf.extraTracks.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {conf.extraTracks.map((tr) => {
                              const tm = TRACK_TYPE_META[tr.type];
                              return (
                                <span
                                  key={tr.id}
                                  className="px-1.5 py-0.2 rounded text-[9.5px] font-semibold"
                                  style={{ backgroundColor: tm.bg, color: tm.color }}
                                  title={`${locale === 'ko' ? tr.nameKo : tr.nameEn} (${tr.deadline})`}
                                >
                                  {locale === 'ko' ? tm.labelKo : tm.labelEn}{' '}
                                  {tr.deadline.slice(5)}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-2.5 text-center whitespace-nowrap">
                        <div className="flex flex-col items-center gap-1">
                          <div className="flex items-center gap-1">
                            {conf.bk21If > 0 ? (
                              <span
                                className={`px-1.5 py-0.5 rounded-full text-[10.5px] font-bold ${
                                  conf.bk21If === 4
                                    ? 'bg-[#1a73e8] text-white'
                                    : conf.bk21If === 3
                                    ? 'bg-[#e0f2f1] text-[#00695c]'
                                    : 'bg-[#fef7e0] text-[#b06000]'
                                }`}
                              >
                                IF {conf.bk21If}
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#00695c] text-white">
                                {locale === 'ko' ? '국내' : 'KR'}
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
                          <div className="flex items-center gap-1.5 flex-wrap justify-center">
                            <span
                              className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${getKiise2026BadgeStyle(
                                conf.kiise2026Grade
                              )}`}
                              title={
                                conf.kiise2026Id
                                  ? `KIISE 2026 ID: ${conf.kiise2026Id} (${conf.kiise2026Area}/${conf.kiise2026Subfield})`
                                  : undefined
                              }
                            >
                              {conf.societyName ||
                                formatKiiseTier(conf.kiiseTier, locale, conf.kiise2026Grade)}
                              {conf.kiise2026Id ? ` · ${conf.kiise2026Id}` : ''}
                            </span>
                            {conf.mainAcceptanceRate !== undefined && (
                              <span
                                className="px-1.5 py-0.2 rounded-full text-[10px] font-bold"
                                style={{
                                  backgroundColor: getRateColor(conf.mainAcceptanceRate).bg,
                                  color: getRateColor(conf.mainAcceptanceRate).text,
                                }}
                                title={
                                  locale === 'ko'
                                    ? `메인 트랙 채택률 (${conf.acceptanceRateYear} 기준)`
                                    : `Main track acceptance rate (${conf.acceptanceRateYear})`
                                }
                              >
                                {conf.mainAcceptanceRate.toFixed(1)}%
                              </span>
                            )}
                          </div>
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
                                  ? t.passed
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
                            title={t.officialWebsite}
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              const evs = projectConferenceEvents([conf], [], locale);
                              downloadICS(evs, `${conf.id}.ics`, `${conf.acronym}`);
                            }}
                            className="p-1.5 rounded-full hover:bg-[#e8edf5] text-[#5f6368] hover:text-[#0b8043] cursor-pointer"
                            title=".ics"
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
