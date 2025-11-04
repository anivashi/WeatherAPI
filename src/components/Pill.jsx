export default function Pill({ children }) {
  return (
    <span className="px-2 py-1 text-xs bg-gray-200 dark:bg-gray-600 rounded-full inline-block mt-2">
      {children}
    </span>
  );
}
