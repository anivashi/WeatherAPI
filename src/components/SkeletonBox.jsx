export default function SkeletonBox({ height }) {
  return <div className={`animate-pulse bg-gray-300 dark:bg-gray-600 rounded-xl ${height}`}></div>;
}
