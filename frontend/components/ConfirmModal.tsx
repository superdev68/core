import { useEffect } from 'react';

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
}: any) {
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

  const confirmBtnClasses =
    confirmVariant === 'danger'
      ? 'bg-[#F23030] hover:bg-red-700 text-white'
      : confirmVariant === 'primary'
      ? 'bg-primary hover:bg-primary-hover text-white'
      : 'bg-amber-500 hover:bg-amber-600 text-white';

  return (
    <div
      className="fixed inset-0 flex items-center justify-center p-4"
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      style={{
        backgroundColor: 'rgba(2, 13, 26, 0.6)',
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
        className="w-full"
        style={{
          maxWidth: '430px',
          animation: 'confirmModalPop 0.22s cubic-bezier(0.16, 1, 0.3, 1)'
        }}
      >
        <div className="bg-white dark:bg-[#122031] border border-[#E6EBF1] dark:border-[#27303E] rounded-[12px] shadow-dropdown overflow-hidden">
          <div className="p-6 text-center">
            <div
              className={`inline-flex items-center justify-center rounded-full mb-4 ${
                confirmVariant === 'danger'
                  ? 'bg-[#F23030]/10 text-[#F23030]'
                  : 'bg-amber-500/10 text-amber-500'
              }`}
              style={{ width: '60px', height: '60px' }}
            >
              {confirmVariant === 'danger' ? (
                <svg
                  width="28"
                  height="28"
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
                  width="28"
                  height="28"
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

            <h5 className="text-lg font-bold text-[#111928] dark:text-white mb-2">{title}</h5>

            <div className="text-gray-500 dark:text-gray-400 text-sm mb-6" style={{ lineHeight: '1.6' }}>
              {itemName ? (
                <>
                  Bạn có chắc chắn muốn xoá{' '}
                  <strong className="text-[#111928] dark:text-white">&quot;{itemName}&quot;</strong> không?
                  <div className="text-gray-400 dark:text-gray-500 mt-1 text-xs">
                    Thao tác này không thể hoàn tác.
                  </div>
                </>
              ) : (
                message
              )}
            </div>

            <div className="flex justify-center gap-3 pt-1">
              <button
                type="button"
                className="px-4 py-2.5 rounded-[7px] text-sm font-medium bg-[#F7F9FC] dark:bg-[#1F2A37] hover:bg-gray-200 dark:hover:bg-gray-700 text-[#111928] dark:text-gray-200 border border-[#E6EBF1] dark:border-[#27303E] flex-1 transition-colors disabled:opacity-60"
                onClick={onClose}
                disabled={loading}
              >
                {cancelText}
              </button>
              <button
                type="button"
                className={`px-4 py-2.5 rounded-[7px] text-sm font-medium inline-flex items-center justify-center gap-2 flex-1 transition-colors disabled:opacity-60 ${confirmBtnClasses}`}
                onClick={onConfirm}
                disabled={loading}
              >
                {loading && (
                  <span
                    className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"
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
            transform: scale(0.94);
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
