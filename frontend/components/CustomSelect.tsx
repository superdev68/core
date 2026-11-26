import React, { useState, useRef, useEffect, useMemo } from 'react';

/**
 * CustomSelect Component
 * Tự động scroll khi danh sách có từ 10 mục trở lên (hoặc vượt quá maxHeight)
 * Hỗ trợ tìm kiếm nhanh khi có nhiều danh mục
 */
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
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);

  // Đóng dropdown khi click ra ngoài
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Tự động focus vào input search khi mở dropdown
  useEffect(() => {
    if (isOpen && searchable && searchInputRef.current) {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
    if (!isOpen) {
      setSearchTerm('');
    }
  }, [isOpen, searchable]);

  // Lọc options theo từ khóa tìm kiếm
  const filteredOptions = useMemo(() => {
    if (!searchTerm.trim()) return options;
    const term = searchTerm.toLowerCase();
    return options.filter((opt) => opt.label.toLowerCase().includes(term));
  }, [options, searchTerm]);

  // Tìm label của item đang được chọn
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
    <div
      ref={dropdownRef}
      className={`relative w-full select-none ${className}`}
    >
      {/* Nút bấm hiển thị giống select */}
      <div
        className={`flex items-center justify-between border rounded-xl ${
          isSmall ? 'py-1.5 px-2.5' : 'py-2 px-3'
        } ${disabled ? 'bg-gray-100 text-gray-400 opacity-75 cursor-not-allowed' : 'bg-white text-gray-900 cursor-pointer'}`}
        style={{
          borderColor: isOpen ? '#86b7fe' : '#dee2e6',
          boxShadow: isOpen ? '0 0 0 0.25rem rgba(13, 110, 253, 0.25)' : 'none',
          transition: 'border-color .15s ease-in-out, box-shadow .15s ease-in-out',
          minHeight: isSmall ? '34px' : '42px'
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
          className={`truncate ${
            !selectedOption || selectedOption.value === '' ? 'text-gray-500' : 'font-medium'
          }`}
          style={{ fontSize: isSmall ? '0.875rem' : '0.95rem' }}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <svg
          width="12"
          height="12"
          viewBox="0 0 16 16"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="ml-2 shrink-0"
          style={{
            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.2s ease'
          }}
        >
          <path
            d="M3 6L8 11L13 6"
            stroke="#6c757d"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Menu dropdown dạng floating card */}
      {isOpen && (
        <div
          className="absolute bg-white rounded-xl shadow-lg border border-gray-200 p-1"
          style={{
            top: 'calc(100% + 4px)',
            left: 0,
            right: 0,
            zIndex: 1060,
            minWidth: '220px'
          }}
        >
          {/* Ô tìm kiếm nhanh nếu có trên 6 options */}
          {searchable && options.length > 6 && (
            <div className="p-2 border-b border-gray-100 mb-1">
              <input
                ref={searchInputRef}
                type="text"
                className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                placeholder="🔍 Tìm kiếm danh mục..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          )}

          {/* Danh sách options có scroll khi nhiều hơn ~8-10 items */}
          <div
            className="custom-brand-scrollbar"
            style={{
              maxHeight: maxHeight,
              overflowY: 'auto'
            }}
          >
            {filteredOptions.length === 0 ? (
              <div className="p-3 text-center text-gray-400 text-sm">Không tìm thấy danh mục nào</div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = String(opt.value) === String(value);
                return (
                  <div
                    key={String(opt.value)}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-primary text-white font-semibold'
                        : 'text-gray-800 hover:bg-slate-100'
                    }`}
                    style={{
                      fontSize: isSmall ? '0.85rem' : '0.9rem'
                    }}
                    onClick={() => handleSelect(opt.value)}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && <span className="ml-2">✓</span>}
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
