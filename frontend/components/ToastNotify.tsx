import { useState, useRef, useEffect, useCallback } from 'react';

export function useToast(defaultDuration = 3500) {
  const [notify, setNotify] = useState(null);
  const timeoutRef = useRef(null);

  const showNotify = useCallback((message, type = 'success', duration = defaultDuration) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setNotify({ id: Date.now(), message, type, duration });
    timeoutRef.current = setTimeout(() => {
      setNotify(null);
    }, duration);
  }, [defaultDuration]);

  const closeNotify = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setNotify(null);
  }, []);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return { notify, showNotify, closeNotify, setNotify };
}

function ToastNotify({ notify, onClose }: { notify: any; onClose?: () => void }) {
  if (!notify) return null;

  const isError = notify.type === 'error';
  const duration = notify.duration || 3500;

  return (
    <div
      key={notify.id}
      className="fixed top-4 right-4 md:top-6 md:right-6"
      style={{ zIndex: 9999 }}
    >
      <div
        className="bg-white dark:bg-[#122031] border border-[#E6EBF1] dark:border-[#27303E] shadow-dropdown rounded-[10px] overflow-hidden"
        role="alert"
        style={{
          minWidth: '320px',
          maxWidth: '420px',
          animation: 'toastSlideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
        }}
      >
        <div className="flex items-center p-4">
          <div
            className={`flex items-center justify-center rounded-[8px] shrink-0 mr-3.5 ${
              isError
                ? 'bg-[#F23030]/10 text-[#F23030]'
                : 'bg-[#22AD5C]/10 text-[#22AD5C]'
            }`}
            style={{
              width: '38px',
              height: '38px'
            }}
          >
            {isError ? (
              <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            ) : (
              <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            )}
          </div>
          <div className="flex-grow">
            <div className="font-bold text-[#111928] dark:text-white text-sm">
              {isError ? 'Thông báo lỗi' : 'Thành công'}
            </div>
            <div className="text-gray-500 dark:text-gray-400 text-xs mt-0.5 leading-relaxed">
              {notify.message}
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              className="ml-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg transition-colors"
              onClick={onClose}
              aria-label="Close"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
        <div
          style={{
            height: '3px',
            backgroundColor: isError ? '#F23030' : '#22AD5C',
            animation: `toastProgress ${duration / 1000}s linear forwards`
          }}
        />
      </div>
    </div>
  );
}

export default ToastNotify;
