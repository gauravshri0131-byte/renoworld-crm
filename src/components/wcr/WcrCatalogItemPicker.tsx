import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Search, ChevronDown, Check } from 'lucide-react';
import { WcrItemCategory } from '../../types';
import {
  RateCardSheetCategory,
  WCR_RATE_CARD_BY_CATEGORY,
  WCR_SHEET_CATEGORIES,
  WcrRateCardItem,
} from '../../data/wcrRateCardItems';

const CATEGORY_OPTIONS: WcrItemCategory[] = [
  'Carpenter',
  'Electrical',
  'Civil',
  'Plumber',
  'Add +',
];

interface WcrCatalogItemPickerProps {
  category: WcrItemCategory;
  description: string;
  itemCode?: string;
  onChangeCategory: (category: WcrItemCategory) => void;
  onSelectCatalogItem: (item: WcrRateCardItem) => void;
  onChangeCustomDescription: (desc: string) => void;
}

export const WcrCatalogItemPicker: React.FC<WcrCatalogItemPickerProps> = ({
  category,
  description,
  itemCode,
  onChangeCategory,
  onSelectCatalogItem,
  onChangeCustomDescription,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [anchorRect, setAnchorRect] = useState<{
    top: number;
    left: number;
    width: number;
    openUpward: boolean;
  } | null>(null);

  const triggerWrapRef = useRef<HTMLDivElement>(null);
  const portalMenuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const isCustomMode = category === 'Add +';
  const catalogItems: WcrRateCardItem[] = useMemo(() => {
    if (isCustomMode) return [];
    return WCR_RATE_CARD_BY_CATEGORY[category as RateCardSheetCategory] || [];
  }, [category, isCustomMode]);

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return catalogItems;
    return catalogItems.filter(
      (it) =>
        it.description.toLowerCase().includes(q) ||
        it.itemCode.toLowerCase().includes(q) ||
        it.make.toLowerCase().includes(q) ||
        it.unit.toLowerCase().includes(q)
    );
  }, [catalogItems, searchTerm]);

  const updatePosition = () => {
    if (!triggerWrapRef.current) return;
    const rect = triggerWrapRef.current.getBoundingClientRect();
    const viewportH = window.innerHeight;
    const spaceBelow = viewportH - rect.bottom;
    const openUpward = spaceBelow < 260 && rect.top > spaceBelow;
    const width = Math.max(rect.width, 360);
    const maxLeft = Math.max(12, window.innerWidth - width - 12);
    setAnchorRect({
      top: openUpward ? rect.top - 4 : rect.bottom + 4,
      left: Math.min(rect.left, maxLeft),
      width,
      openUpward,
    });
  };

  useEffect(() => {
    if (!dropdownOpen) return;
    updatePosition();
    const timer = setTimeout(() => searchInputRef.current?.focus(), 20);

    const handleScrollOrResize = () => updatePosition();
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerWrapRef.current?.contains(target) ||
        portalMenuRef.current?.contains(target)
      ) {
        return;
      }
      setDropdownOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDropdownOpen(false);
    };

    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [dropdownOpen]);

  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 w-full">
      {/* Step 1: Category Selector */}
      <select
        value={category}
        onChange={(e) => {
          const nextCat = e.target.value as WcrItemCategory;
          onChangeCategory(nextCat);
          setSearchTerm('');
          if (nextCat !== 'Add +') {
            setDropdownOpen(true);
          } else {
            setDropdownOpen(false);
          }
        }}
        aria-label="Item Category"
        className="w-full sm:w-32 shrink-0 px-2 py-1.5 border border-slate-200 rounded text-xs font-semibold bg-slate-50 text-slate-800 focus:outline-none focus:border-slate-900"
      >
        {CATEGORY_OPTIONS.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>

      {/* Step 2: Custom text input for Add +, or Searchable Sheet Combobox */}
      {isCustomMode ? (
        <input
          type="text"
          value={description}
          onChange={(e) => onChangeCustomDescription(e.target.value)}
          placeholder="Enter custom item / work description..."
          className="flex-1 min-w-[200px] px-2.5 py-1.5 border border-slate-200 rounded text-xs text-slate-900 focus:outline-none focus:border-slate-900"
        />
      ) : (
        <div ref={triggerWrapRef} className="relative flex-1 min-w-[210px]">
          <button
            type="button"
            onClick={() => setDropdownOpen((prev) => !prev)}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 bg-white border border-slate-200 hover:border-slate-400 rounded text-xs text-left cursor-pointer transition"
          >
            <span className="truncate text-slate-900">
              {description ? (
                <>
                  {itemCode && (
                    <span className="inline-block font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 mr-1.5">
                      {itemCode}
                    </span>
                  )}
                  <span>{description}</span>
                </>
              ) : (
                <span className="text-slate-400">
                  Search &amp; select from {category} ({catalogItems.length} items)...
                </span>
              )}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          </button>

          {dropdownOpen &&
            anchorRect &&
            createPortal(
              <div
                ref={portalMenuRef}
                style={{
                  position: 'fixed',
                  left: anchorRect.left,
                  width: anchorRect.width,
                  ...(anchorRect.openUpward
                    ? { bottom: window.innerHeight - anchorRect.top }
                    : { top: anchorRect.top }),
                  zIndex: 9999,
                }}
                className="bg-white border border-slate-300 rounded-xl shadow-2xl overflow-hidden"
              >
                {/* Live Search Input */}
                <div className="p-2 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
                  <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={`Search ${category} by description, code (e.g. ${
                      category === 'Carpenter'
                        ? 'CARP101'
                        : category === 'Electrical'
                        ? 'ELEC101'
                        : category === 'Civil'
                        ? 'CIVIL101'
                        : 'PLUM101'
                    }) or make...`}
                    className="w-full bg-white px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                  />
                  <span className="text-[10px] font-mono text-slate-500 shrink-0">
                    {filteredItems.length}
                  </span>
                </div>

                {/* Items List */}
                <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
                  {filteredItems.length > 0 ? (
                    filteredItems.map((item) => {
                      const isSelected =
                        item.description === description &&
                        (!itemCode || itemCode === item.itemCode);
                      return (
                        <button
                          key={`${item.itemCode}-${item.description}`}
                          type="button"
                          onClick={() => {
                            onSelectCatalogItem(item);
                            setDropdownOpen(false);
                            setSearchTerm('');
                          }}
                          className={`w-full px-3 py-2 text-left hover:bg-indigo-50/70 transition flex items-start justify-between gap-2 cursor-pointer ${
                            isSelected ? 'bg-indigo-50' : ''
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                                {item.itemCode}
                              </span>
                              <span className="text-xs font-semibold text-slate-900">
                                {item.description}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 mt-0.5 text-[10px] text-slate-500">
                              {item.make && <span>Make: {item.make}</span>}
                              {item.rateCard !== undefined && item.rateCard !== '' && (
                                <span className="font-mono text-slate-600">
                                  Rate: {item.rateCard}
                                </span>
                              )}
                              {item.warranty && <span>Warranty: {item.warranty}</span>}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="px-1.5 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200 font-mono text-[10px] font-semibold">
                              {item.unit}
                            </span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                          </div>
                        </button>
                      );
                    })
                  ) : (
                    <div className="p-4 text-center text-xs text-slate-500 space-y-1">
                      <p>No items match &ldquo;{searchTerm}&rdquo; in {category}.</p>
                      <button
                        type="button"
                        onClick={() => {
                          onChangeCategory('Add +');
                          if (searchTerm.trim()) {
                            onChangeCustomDescription(searchTerm.trim());
                          }
                          setDropdownOpen(false);
                        }}
                        className="text-indigo-600 font-semibold hover:underline cursor-pointer"
                      >
                        Switch to &ldquo;Add +&rdquo; to enter custom item
                      </button>
                    </div>
                  )}
                </div>
              </div>,
              document.body
            )}
        </div>
      )}
    </div>
  );
};

export function inferCatalogCategory(item: {
  catalogCategory?: WcrItemCategory;
  description?: string;
}): WcrItemCategory {
  if (item.catalogCategory) return item.catalogCategory;
  const desc = (item.description || '').trim();
  if (!desc) return 'Carpenter';
  for (const cat of WCR_SHEET_CATEGORIES) {
    if (WCR_RATE_CARD_BY_CATEGORY[cat].some((entry) => entry.description === desc)) {
      return cat;
    }
  }
  return 'Add +';
}
