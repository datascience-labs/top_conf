import React, { useEffect, useMemo, useState } from 'react';
import { Check, Download, Search, Star, X } from 'lucide-react';
import { UI_TEXT } from '../i18n/translations';
import {
  DOMAIN_MAP,
  EVENT_TYPES_ORDER,
  EVENT_TYPE_META,
  type Conference,
  type CustomUserEvent,
  type EventType,
  type Locale,
} from '../types/conference';
import { downloadICS, projectConferenceEvents } from '../utils/calendarUtils';

interface IcsExportModalProps {
  isOpen: boolean;
  locale: Locale;
  allConferences: Conference[];
  filteredConferences: Conference[];
  starredIds: Set<string>;
  customEvents: CustomUserEvent[];
  onClose: () => void;
}

type ExportScope = 'starred' | 'custom' | 'filtered';

export const IcsExportModal: React.FC<IcsExportModalProps> = ({
  isOpen,
  locale,
  allConferences,
  filteredConferences,
  starredIds,
  customEvents,
  onClose,
}) => {
  const t = UI_TEXT[locale];
  const [scope, setScope] = useState<ExportScope>('starred');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [listSearch, setListSearch] = useState('');
  const [selectedTypes, setSelectedTypes] = useState<Set<EventType>>(
    new Set(['submission', 'abstract', 'rebuttal', 'notification', 'camera-ready', 'conference', 'track', 'custom'])
  );

  useEffect(() => {
    if (isOpen) {
      setSelectedIds(new Set(starredIds));
      setScope(starredIds.size > 0 ? 'starred' : 'custom');
      setListSearch('');
    }
  }, [isOpen, starredIds]);

  const toggleConf = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleType = (type: EventType) => {
    setSelectedTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  };

  const searchableList = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    if (!q) return allConferences;
    return allConferences.filter((c) => {
      const hay = `${c.acronym} ${c.fullName} ${c.domain} ${c.coreRank} ${c.ccfRank} ${c.societyName || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [allConferences, listSearch]);

  const targetConferences = useMemo(() => {
    if (scope === 'starred') {
      return allConferences.filter((c) => starredIds.has(c.id));
    }
    if (scope === 'custom') {
      return allConferences.filter((c) => selectedIds.has(c.id));
    }
    return filteredConferences;
  }, [scope, allConferences, filteredConferences, starredIds, selectedIds]);

  const eventsToExport = useMemo(() => {
    const projected = projectConferenceEvents(
      targetConferences,
      selectedTypes.has('custom') ? customEvents : [],
      locale
    );
    return projected.filter((ev) => selectedTypes.has(ev.type));
  }, [targetConferences, customEvents, selectedTypes, locale]);

  if (!isOpen) return null;

  const handleDownload = () => {
    if (eventsToExport.length === 0) return;
    const suffix =
      scope === 'starred' ? 'starred' : scope === 'custom' ? 'selected' : 'filtered';
    downloadICS(
      eventsToExport,
      `ai-conference-watch-2027-${suffix}.ics`,
      `AI Conference Watch 2027 (${suffix})`
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[1px] p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.icsTitle}
        className="w-full max-w-2xl bg-white rounded-[24px] shadow-2xl border border-[#dadce0] overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-[#f8fafd] border-b border-[#eceff1] shrink-0">
          <div>
            <h2 className="text-[17px] font-semibold text-[#1f1f1f] flex items-center gap-2">
              <Download className="w-4 h-4 text-[#1a73e8]" />
              {t.icsTitle}
            </h2>
            <p className="text-[12px] text-[#5f6368] mt-0.5">{t.icsSub}</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-full hover:bg-[#e8edf5] text-[#444746] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* Scope Radio Tabs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(
              [
                {
                  id: 'starred',
                  label: t.icsScopeStarred,
                  count: starredIds.size,
                },
                {
                  id: 'custom',
                  label: t.icsScopeCustom,
                  count: selectedIds.size,
                },
                {
                  id: 'filtered',
                  label: t.icsScopeFiltered,
                  count: filteredConferences.length,
                },
              ] as const
            ).map((opt) => {
              const active = scope === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => setScope(opt.id)}
                  className={`px-3.5 py-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-[#e8f0fe] border-[#1a73e8] text-[#174ea6] shadow-2xs'
                      : 'bg-white border-[#dadce0] text-[#3c4043] hover:bg-[#f8fafd]'
                  }`}
                >
                  <div className="text-[13px] font-semibold flex items-center justify-between">
                    <span>{opt.label}</span>
                    <span className="px-1.5 py-0.5 rounded-full text-[11px] font-bold bg-white/80">
                      {opt.count}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Custom Multi-select Checklist */}
          {scope === 'custom' && (
            <div className="border border-[#dadce0] rounded-2xl overflow-hidden">
              <div className="p-3 bg-[#f8fafd] border-b border-[#eceff1] space-y-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#5f6368] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={listSearch}
                    onChange={(e) => setListSearch(e.target.value)}
                    placeholder={t.dirSearchPlaceholder}
                    className="w-full pl-9 pr-3 py-1.5 text-[12.5px] bg-white border border-[#dadce0] focus:border-[#1a73e8] rounded-full outline-none"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setSelectedIds(new Set(allConferences.map((c) => c.id)))}
                    className="px-2.5 py-1 rounded-full bg-white border border-[#dadce0] hover:bg-[#e8edf5] font-medium cursor-pointer"
                  >
                    {t.icsQuickSelectAll}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIds(new Set())}
                    className="px-2.5 py-1 rounded-full bg-white border border-[#dadce0] hover:bg-[#e8edf5] font-medium cursor-pointer"
                  >
                    {t.icsQuickClear}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIds(new Set(starredIds))}
                    className="px-2.5 py-1 rounded-full bg-[#fef7e0] text-[#b06000] border border-[#fdd663] font-medium cursor-pointer"
                  >
                    ★ {t.icsQuickStarred}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIds(
                        new Set(
                          allConferences
                            .filter((c) => c.bk21If === 4 || c.coreRank === 'A*')
                            .map((c) => c.id)
                        )
                      )
                    }
                    className="px-2.5 py-1 rounded-full bg-[#e8f0fe] text-[#174ea6] border border-[#aecbfa] font-medium cursor-pointer"
                  >
                    {t.icsQuickCoreAStar}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIds(
                        new Set(
                          allConferences
                            .filter((c) => c.domain === 'Domestic')
                            .map((c) => c.id)
                        )
                      )
                    }
                    className="px-2.5 py-1 rounded-full bg-[#e0f2f1] text-[#00695c] border border-[#80cbc4] font-medium cursor-pointer"
                  >
                    {t.icsQuickDomestic}
                  </button>
                </div>
              </div>

              <div className="max-h-[220px] overflow-y-auto divide-y divide-[#f1f3f4]">
                {searchableList.map((conf) => {
                  const checked = selectedIds.has(conf.id);
                  const dom = DOMAIN_MAP[conf.domain];
                  const isStarred = starredIds.has(conf.id);
                  return (
                    <button
                      key={conf.id}
                      type="button"
                      onClick={() => toggleConf(conf.id)}
                      className="w-full px-3.5 py-2 flex items-center justify-between gap-2 hover:bg-[#f8fafd] text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0 ${
                            checked
                              ? 'bg-[#1a73e8] border-[#1a73e8]'
                              : 'border-[#9aa0a6] bg-white'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3 text-white stroke-[3]" />}
                        </span>
                        <span className="text-[12.5px] font-semibold text-[#1f1f1f] shrink-0">
                          {conf.acronym}
                        </span>
                        {isStarred && (
                          <Star className="w-3 h-3 fill-[#f9ab00] text-[#f9ab00] shrink-0" />
                        )}
                        <span className="text-[11.5px] text-[#5f6368] truncate">
                          {conf.fullName}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <span
                          className="px-1.5 py-0.5 rounded text-[10px] font-semibold"
                          style={{ backgroundColor: dom.bgLight, color: dom.textDark }}
                        >
                          {locale === 'ko' ? dom.shortKo : dom.shortEn}
                        </span>
                        {conf.coreRank !== 'N/A' && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#f1f3f4] text-[#3c4043]">
                            CORE {conf.coreRank}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Event Types Selector */}
          <div>
            <div className="text-[12px] font-semibold text-[#5f6368] mb-2">
              {t.icsEventTypesLabel}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {EVENT_TYPES_ORDER.map((et) => {
                const meta = EVENT_TYPE_META[et];
                const checked = selectedTypes.has(et);
                return (
                  <button
                    key={et}
                    type="button"
                    onClick={() => toggleType(et)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium border transition-all cursor-pointer ${
                      checked ? '' : 'opacity-45 bg-white border-[#dadce0] text-[#5f6368]'
                    }`}
                    style={
                      checked
                        ? {
                            backgroundColor: meta.bgSoft,
                            borderColor: meta.borderColor,
                            color: meta.textColor,
                          }
                        : undefined
                    }
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: meta.color }}
                    />
                    <span>{locale === 'ko' ? meta.labelKo : meta.labelEn}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-[#f8fafd] border-t border-[#eceff1] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="text-[12.5px] text-[#3c4043]">
            {t.icsSummary}: <strong>{targetConferences.length}</strong> · {t.icsEventsCount}:{' '}
            <strong className="text-[#1a73e8]">{eventsToExport.length}</strong>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-full text-[13px] font-medium text-[#444746] hover:bg-[#e8edf5] cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              onClick={handleDownload}
              disabled={eventsToExport.length === 0}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-[13px] font-medium bg-[#1a73e8] hover:bg-[#1557b0] disabled:opacity-40 text-white shadow-xs transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {t.icsDownloadBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
