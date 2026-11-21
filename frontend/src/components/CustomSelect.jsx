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
      className={`position-relative w-100 ${className}`}
      style={{ userSelect: 'none' }}
    >
      {/* Nút bấm hiển thị giống form-select */}
      <div
        className={`form-select d-flex align-items-center justify-content-between ${
          isSmall ? 'form-select-sm py-1 px-2' : 'py-2 px-3'
        } ${disabled ? 'bg-light text-muted opacity-75' : 'bg-white text-dark'}`}
        style={{
          cursor: disabled ? 'not-allowed' : 'pointer',
          borderRadius: '12px',
          backgroundImage: 'none',
          borderColor: isOpen ? '#86b7fe' : '#dee2e6',
          boxShadow: isOpen ? '0 0 0 0.25rem rgba(13, 110, 253, 0.25)' : 'none',
          transition: 'border-color .15s ease-in-out, box-shadow .15s ease-in-out',
          minHeight: isSmall ? '34px' : '44px'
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
          className={`text-truncate ${
            !selectedOption || selectedOption.value === '' ? 'text-secondary' : 'fw-medium'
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
          className="ms-2"
          style={{
            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.2s ease',
            flexShrink: 0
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
          className="position-absolute bg-white rounded-3 shadow-lg border p-1"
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
            <div className="p-2 border-bottom mb-1">
              <input
                ref={searchInputRef}
                type="text"
                className="form-control form-control-sm"
                placeholder="🔍 Tìm kiếm danh mục..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onClick={(e) => e.stopPropagation()}
                style={{ borderRadius: '8px' }}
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
              <div className="p-3 text-center text-muted small">Không tìm thấy danh mục nào</div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = String(opt.value) === String(value);
                return (
                  <div
                    key={String(opt.value)}
                    className={`d-flex align-items-center justify-content-between px-3 py-2 rounded-2 ${
                      isSelected
                        ? 'bg-primary text-white fw-semibold'
                        : 'text-dark hover-bg-light'
                    }`}
                    style={{
                      cursor: 'pointer',
                      fontSize: isSmall ? '0.85rem' : '0.9rem',
                      transition: 'background-color 0.15s ease',
                      backgroundColor: isSelected ? undefined : 'transparent'
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) e.currentTarget.style.backgroundColor = '#f1f5f9';
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                    onClick={() => handleSelect(opt.value)}
                  >
                    <span className="text-truncate">{opt.label}</span>
                    {isSelected && <span className="ms-2">✓</span>}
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
