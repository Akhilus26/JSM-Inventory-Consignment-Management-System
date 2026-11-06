/**
 * Utility to export tabular data as CSV for download in browser.
 */
export function exportToCsv(
  filename: string,
  rows: Record<string, unknown>[],
  headers: { key: string; label: string }[],
) {
  if (!rows || rows.length === 0) {
    alert("No data available to export.");
    return;
  }

  const csvRows: string[] = [];
  // Header row
  csvRows.push(headers.map((h) => `"${h.label.replace(/"/g, '""')}"`).join(","));

  // Data rows
  for (const row of rows) {
    const values = headers.map((h) => {
      const val = row[h.key];
      if (val === null || val === undefined) return '""';
      const strVal = String(val).replace(/"/g, '""');
      return `"${strVal}"`;
    });
    csvRows.push(values.join(","));
  }

  const csvString = csvRows.join("\r\n");
  const blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `${filename}_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
