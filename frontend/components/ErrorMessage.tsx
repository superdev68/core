function ErrorMessage({ message }) {
  if (!message) return null;
  return (
    <div className="p-4 mb-4 text-sm text-red-800 rounded-xl bg-red-50 border border-red-200" role="alert">
      {message}
    </div>
  );
}

export default ErrorMessage;
