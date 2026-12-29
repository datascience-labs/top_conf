import React, { useEffect, useState } from 'react';
import { CalendarPlus, X } from 'lucide-react';
import { UI_TEXT } from '../i18n/translations';
import {
  EVENT_TYPE_META,
  type CustomUserEvent,
  type EventType,
  type Locale,
} from '../types/conference';

interface CustomEventModalProps {
  locale: Locale;
  isOpen: boolean;
  defaultDate: string;
  onClose: () => void;
  onSave: (ev: CustomUserEvent) => void;
}

export const CustomEventModal: React.FC<CustomEventModalProps> = ({
  locale,
  isOpen,
  defaultDate,
  onClose,
  onSave,
}) => {
  const t = UI_TEXT[locale];
  const [title, setTitle] = useState('');
  const [type, setType] = useState<EventType>('custom');
  const [startDate, setStartDate] = useState(defaultDate);
  const [endDate, setEndDate] = useState(defaultDate);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTitle('');
      setType('custom');
      setStartDate(defaultDate);
      setEndDate(defaultDate);
      setNote('');
    }
  }, [isOpen, defaultDate]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !startDate) return;
    onSave({
      id: `custom-${Date.now()}`,
      title: title.trim(),
      type,
      startDate,
      endDate: endDate && endDate >= startDate ? endDate : startDate,
      note: note.trim() || undefined,
    });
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
        aria-label={t.addEvent}
        className="w-full max-w-md bg-white rounded-[24px] shadow-2xl border border-[#dadce0] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#f8fafd] border-b border-[#eceff1]">
          <div className="flex items-center gap-2 text-[15px] font-semibold text-[#1f1f1f]">
            <CalendarPlus className="w-4 h-4 text-[#1a73e8]" />
            {locale === 'ko'
              ? '새 일정 추가 (연구실 / 개인 투고 일정)'
              : 'Add Custom Lab / Paper Schedule'}
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-full hover:bg-[#e8edf5] text-[#444746] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                locale === 'ko'
                  ? '일정 제목 (예: ICML 내부 리허설 / 연구실 미팅)'
                  : 'Event title (e.g., ICML internal dry-run / Lab seminar)'
              }
              className="w-full text-[16px] font-medium pb-2 border-b-2 border-[#dadce0] focus:border-[#1a73e8] outline-none transition-colors placeholder:text-[#80868b]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#5f6368] mb-1.5">
              {locale === 'ko' ? '일정 구분 (색상 태그)' : 'Category Color Tag'}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  'custom',
                  'submission',
                  'track',
                  'rebuttal',
                  'conference',
                  'abstract',
                  'notification',
                  'camera-ready',
                ] as EventType[]
              ).map((et) => {
                const meta = EVENT_TYPE_META[et];
                const selected = type === et;
                return (
                  <button
                    key={et}
                    type="button"
                    onClick={() => setType(et)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-medium border transition-all cursor-pointer ${
                      selected ? 'ring-2 ring-offset-1' : 'opacity-75 hover:opacity-100'
                    }`}
                    style={{
                      backgroundColor: selected ? meta.color : meta.bgSoft,
                      color: selected ? '#ffffff' : meta.textColor,
                      borderColor: meta.borderColor,
                    }}
                  >
                    {meta.shortTag}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#5f6368] mb-1">
                {locale === 'ko' ? '시작일' : 'Start Date'}
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (endDate < e.target.value) setEndDate(e.target.value);
                }}
                className="w-full px-3 py-2 text-[13px] rounded-xl border border-[#dadce0] focus:border-[#1a73e8] outline-none"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#5f6368] mb-1">
                {locale === 'ko' ? '종료일' : 'End Date'}
              </label>
              <input
                type="date"
                required
                min={startDate}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 text-[13px] rounded-xl border border-[#dadce0] focus:border-[#1a73e8] outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#5f6368] mb-1">
              {locale === 'ko' ? '메모 (선택)' : 'Notes (Optional)'}
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                locale === 'ko'
                  ? '장소, 발표자, 링크 등 메모를 입력하세요.'
                  : 'Venue, presenter, or links...'
              }
              className="w-full px-3 py-2 text-[13px] rounded-xl border border-[#dadce0] focus:border-[#1a73e8] outline-none resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full text-[13px] font-medium text-[#444746] hover:bg-[#f1f3f4] cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full text-[13px] font-medium bg-[#1a73e8] hover:bg-[#1557b0] text-white shadow-xs cursor-pointer"
            >
              {t.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
