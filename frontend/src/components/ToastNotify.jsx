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

function ToastNotify({ notify, onClose }) {
  if (!notify) return null;

  const isError = notify.type === 'error';
  const duration = notify.duration || 3500;

  return (
    <div
      key={notify.id}
      className="position-fixed top-0 end-0 p-3 p-md-4"
      style={{ zIndex: 9999 }}
    >
      <div
        className="toast show align-items-center bg-white border-0 shadow-lg rounded-4 overflow-hidden"
        role="alert"
        style={{
          minWidth: '310px',
          maxWidth: '400px',
          animation: 'toastSlideIn 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.12), 0 4px 12px rgba(0, 0, 0, 0.06)'
        }}
      >
        <div className="d-flex align-items-center p-3">
          <div
            className="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0 me-3"
            style={{
              width: '38px',
              height: '38px',
              backgroundColor: isError ? '#fee2e2' : '#dcfce7',
              color: isError ? '#dc2626' : '#16a34a'
            }}
          >
            {isError ? (
              <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            ) : (
              <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            )}
          </div>
          <div className="flex-grow-1">
            <div className="fw-bold text-dark" style={{ fontSize: '14px' }}>
              {isError ? 'Thông báo lỗi' : 'Thành công'}
            </div>
            <div className="text-secondary small">{notify.message}</div>
          </div>
          <button
            type="button"
            className="btn-close ms-2 me-1"
            onClick={onClose}
            aria-label="Close"
          ></button>
        </div>
        {/* Thanh tiến trình tự tắt */}
        <div
          style={{
            height: '3px',
            backgroundColor: isError ? '#dc2626' : '#16a34a',
            animation: `toastProgress ${duration / 1000}s linear forwards`
          }}
        />
      </div>
    </div>
  );
}

export default ToastNotify;
