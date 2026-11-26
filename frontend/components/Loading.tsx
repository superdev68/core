function Loading({ message = 'Loading...' }) {
  return (
    <div className="text-center py-12">
      <div
        className="inline-block w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"
        role="status"
        aria-label="Loading"
      ></div>
      <p className="mt-3 text-gray-500">{message}</p>
    </div>
  );
}

export default Loading;
