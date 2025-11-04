import { LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip } from "recharts";

export default function TempChart({ data, displayTemp }) {
  const chartData = data.map(item => ({
    time: item.time.getHours() + ":00",
    temp: Math.round(item.t)
  }));

  return (
    <LineChart width={350} height={200} data={chartData}>
      <Line type="monotone" dataKey="temp" stroke="#4F46E5" strokeWidth={2} />
      <CartesianGrid stroke="#ccc" />
      <XAxis dataKey="time" />
      <YAxis />
      <Tooltip formatter={(v)=>displayTemp(v)} />
    </LineChart>
  );
}
