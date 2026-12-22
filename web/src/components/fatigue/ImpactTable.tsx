interface ImpactTableProps {
  dailyVolume: number;
  falsePositiveRate: number;
  mttrMinutes: number;
  hoursSaved: number;
  signalToNoiseRatio: string;
}

export function ImpactTable({
  dailyVolume,
  falsePositiveRate,
  mttrMinutes,
  hoursSaved,
  signalToNoiseRatio,
}: ImpactTableProps) {
  const rows = [
    ["Alerts per day", "14,280", dailyVolume.toLocaleString("en-US")],
    ["Harmless alerts in the queue", "98.7%", `${falsePositiveRate.toFixed(1)}%`],
    ["Minutes per alert (assumed)", "42", String(mttrMinutes)],
    ["Hours freed per day", "0.0", hoursSaved.toFixed(1)],
    ["Useful to harmless", "1 : 78", signalToNoiseRatio],
  ];
  return (
    <table className="impact-table">
      <caption>What changes</caption>
      <thead>
        <tr>
          <th scope="col">Example result</th>
          <th scope="col">No filters</th>
          <th scope="col">Your filters</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, before, after]) => (
          <tr key={name}>
            <th scope="row">{name}</th>
            <td>{before}</td>
            <td>{after}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
