export default function SearchBar({ query, setQuery, onClear, onGo, onLocation }) {
  return (
    <div className="relative mb-3">
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search city..."
        className="w-full p-3 pr-32 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
      />

      <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1">
        <button onClick={onGo} className="px-3 py-1 bg-blue-600 text-white rounded">
          Go
        </button>
        <button onClick={onClear} className="px-3 py-1 border rounded dark:border-gray-400">
          X
        </button>
        <button onClick={onLocation} className="px-3 py-1 bg-yellow-400 rounded">
          📍
        </button>
      </div>
    </div>
  );
}
