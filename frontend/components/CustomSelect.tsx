import React, { useState, useRef, useEffect, useMemo } from 'react';

function CustomSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Select an option...',
  disabled = false,
  maxHeight = '280px',
  searchable = true,
  className = '',
  size = 'normal'
}: any) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen && searchable && searchInputRef.current) {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
    if (!isOpen) {
      setSearchTerm('');
    }
  }, [isOpen, searchable]);

  const filteredOptions = useMemo(() => {
    if (!searchTerm.trim()) return options;
    const term = searchTerm.toLowerCase();
    return options.filter((opt) => opt.label.toLowerCase().includes(term));
  }, [options, searchTerm]);

  const selectedOption = useMemo(() => {
    return options.find((opt) => String(opt.value) === String(value));
  }, [options, value]);

  const handleSelect = (val) => {
    if (disabled) return;
    onChange(val);
    setIsOpen(false);
  };

  const isSmall = size === 'sm';

  return (
    <div ref={dropdownRef} className={`relative w-full select-none ${className}`}>
      <div
        className={`flex items-center justify-between rounded-[7px] border-[1.5px] transition-colors ${
          isSmall ? 'py-2 px-3' : 'py-2.5 px-4'
        } ${
          isOpen
            ? 'border-primary ring-2 ring-primary/15'
            : 'border-[#E6EBF1] dark:border-[#27303E]'
        } ${
          disabled
            ? 'bg-gray-100 dark:bg-dark-2 text-gray-400 opacity-75 cursor-not-allowed'
            : 'bg-white dark:bg-[#122031] text-[#111928] dark:text-white cursor-pointer'
        }`}
        style={{
          minHeight: isSmall ? '36px' : '42px'
        }}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        role="button"
        tabIndex={disabled ? -1 : 0}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
            e.preventDefault();
            setIsOpen((prev) => !prev);
          } else if (e.key === 'Escape') {
            setIsOpen(false);
          }
        }}
      >
        <span
          className={`truncate text-sm ${
            !selectedOption || selectedOption.value === ''
              ? 'text-gray-400 dark:text-gray-500'
              : 'font-medium text-[#111928] dark:text-white'
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <svg
          width="14"
          height="14"
          viewBox="0 0 16 16"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="ml-2 shrink-0 text-gray-400"
          style={{
            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.2s ease'
          }}
        >
          <path
            d="M3 6L8 11L13 6"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {isOpen && (
        <div
          className="absolute bg-white dark:bg-[#122031] rounded-[10px] shadow-dropdown border border-[#E6EBF1] dark:border-[#27303E] p-1.5"
          style={{
            top: 'calc(100% + 6px)',
            left: 0,
            right: 0,
            zIndex: 1060,
            minWidth: '220px'
          }}
        >
          {searchable && options.length > 6 && (
            <div className="p-1.5 border-b border-[#E6EBF1] dark:border-[#27303E] mb-1">
              <input
                ref={searchInputRef}
                type="text"
                className="w-full px-3 py-1.5 text-xs border border-[#E6EBF1] dark:border-[#27303E] bg-[#F7F9FC] dark:bg-[#1F2A37] text-[#111928] dark:text-white rounded-[6px] focus:outline-none focus:border-primary"
                placeholder="Tìm kiếm..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          )}

          <div
            className="custom-brand-scrollbar"
            style={{
              maxHeight: maxHeight,
              overflowY: 'auto'
            }}
          >
            {filteredOptions.length === 0 ? (
              <div className="p-3 text-center text-gray-400 text-xs">Không tìm thấy mục nào</div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = String(opt.value) === String(value);
                return (
                  <div
                    key={String(opt.value)}
                    className={`flex items-center justify-between px-3 py-2 rounded-[6px] cursor-pointer text-sm transition-colors ${
                      isSelected
                        ? 'bg-primary text-white font-semibold'
                        : 'text-[#111928] dark:text-gray-200 hover:bg-[#F7F9FC] dark:hover:bg-[#1F2A37]'
                    }`}
                    onClick={() => handleSelect(opt.value)}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && <span className="ml-2 text-xs">✓</span>}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default CustomSelect;
