import { useEffect } from 'react';

/**
 * Modal xác nhận dùng chung cho các thao tác xóa/hủy ở Admin
 * Hiển thị ở chính giữa trang (modal-dialog-centered)
 */
function ConfirmModal({
  isOpen,
  title = 'Xác nhận xóa',
  message = 'Bạn có muốn xoá không?',
  itemName,
  confirmText = 'Xóa',
  cancelText = 'Hủy',
  confirmVariant = 'danger',
  loading = false,
  onConfirm,
  onClose
}) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !loading) {
        onClose?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal fade show d-block"
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      style={{
        backgroundColor: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(3px)',
        zIndex: 1080
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) {
          onClose?.();
        }
      }}
    >
      <div
        className="modal-dialog modal-dialog-centered"
        style={{
          maxWidth: '430px',
          animation: 'confirmModalPop 0.25s cubic-bezier(0.16, 1, 0.3, 1)'
        }}
      >
        <div className="modal-content border-0 rounded-4 shadow-lg overflow-hidden">
          <div className="modal-body p-4 text-center">
            {/* Icon cảnh báo */}
            <div
              className={`d-inline-flex align-items-center justify-content-center rounded-circle mb-3 ${
                confirmVariant === 'danger'
                  ? 'bg-danger-subtle text-danger'
                  : 'bg-warning-subtle text-warning'
              }`}
              style={{ width: '64px', height: '64px' }}
            >
              {confirmVariant === 'danger' ? (
                <svg
                  width="32"
                  height="32"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
              ) : (
                <svg
                  width="32"
                  height="32"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
              )}
            </div>

            {/* Tiêu đề */}
            <h5 className="modal-title fw-bold text-dark mb-2">{title}</h5>

            {/* Nội dung thông báo */}
            <div className="text-secondary small mb-4" style={{ lineHeight: '1.6' }}>
              {itemName ? (
                <>
                  Bạn có muốn xoá{' '}
                  <strong className="text-dark">"{itemName}"</strong> không?
                  <div className="text-muted mt-1 small">Thao tác này không thể hoàn tác.</div>
                </>
              ) : (
                message
              )}
            </div>

            {/* Nút hành động */}
            <div className="d-flex justify-content-center gap-2 pt-1">
              <button
                type="button"
                className="btn btn-light border px-4 py-2 rounded-3 fw-medium flex-fill"
                onClick={onClose}
                disabled={loading}
              >
                {cancelText}
              </button>
              <button
                type="button"
                className={`btn btn-${confirmVariant} px-4 py-2 rounded-3 fw-medium d-inline-flex align-items-center justify-content-center gap-2 flex-fill`}
                onClick={onConfirm}
                disabled={loading}
              >
                {loading && (
                  <span
                    className="spinner-border spinner-border-sm"
                    role="status"
                    aria-hidden="true"
                  />
                )}
                {confirmText}
              </button>
            </div>
          </div>
        </div>
      </div>
      <style>{`
        @keyframes confirmModalPop {
          from {
            transform: scale(0.92);
            opacity: 0;
          }
          to {
            transform: scale(1);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
}

export default ConfirmModal;
