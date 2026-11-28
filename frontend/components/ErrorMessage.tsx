function ErrorMessage({ message }) {
  if (!message) return null;
  return (
    <div
      className="flex items-center gap-3 p-4 mb-5 text-sm text-[#F23030] rounded-[10px] bg-[#F23030]/10 border border-[#F23030]/25"
      role="alert"
    >
      <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
      <span className="font-medium">{message}</span>
    </div>
  );
}

export default ErrorMessage;
