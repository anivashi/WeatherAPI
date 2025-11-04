export default function Section({ title, children }) {
  return (
    <div className="mb-6">
      <h2 className="font-bold text-lg mb-2">{title}</h2>
      <div className="p-4 bg-white dark:bg-gray-700 border rounded-xl shadow">
        {children}
      </div>
    </div>
  );
}
