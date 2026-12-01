function Loading({ message = 'Đang tải...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-14">
      <div
        className="inline-block w-9 h-9 border-[3.5px] border-primary border-t-transparent rounded-full animate-spin"
        role="status"
        aria-label="Đang tải"
      ></div>
      <p className="mt-3 text-sm font-medium text-gray-500 dark:text-gray-400">{message}</p>
    </div>
  );
}

export default Loading;
