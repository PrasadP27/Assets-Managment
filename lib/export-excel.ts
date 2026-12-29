export interface ExcelColumn<T> {
  header: string;
  key: string;
  width?: number;
  numFmt?: string;
  value: (row: T) => string | number | null | undefined;
}

export interface FinancialYearOption {
  startYear: number;
  label: string;
  from: string;
  to: string;
}

/** Returns the Indian financial year start year (Apr 1 - Mar 31) for an ISO date or today. */
export function getFinancialYearStart(isoDate?: string): number {
  const match = isoDate ? /^(\d{4})-(\d{2})/.exec(isoDate) : null;
  const year = match ? Number(match[1]) : new Date().getFullYear();
  const month = match ? Number(match[2]) : new Date().getMonth() + 1;
  return month >= 4 ? year : year - 1;
}

/** Builds descending financial year options covering current year and row dates. */
export function getFinancialYearOptions(
  dates: string[],
): FinancialYearOption[] {
  const currentStart = getFinancialYearStart();
  let minStart = currentStart - 4;
  for (const date of dates) {
    if (!date) continue;
    const start = getFinancialYearStart(date);
    if (start < minStart) minStart = start;
  }
  const options: FinancialYearOption[] = [];
  for (let year = currentStart; year >= minStart; year--) {
    const shortEnd = String((year + 1) % 100).padStart(2, "0");
    options.push({
      startYear: year,
      label: `FY ${year}-${shortEnd}`,
      from: `${year}-04-01`,
      to: `${year + 1}-03-31`,
    });
  }
  return options;
}

/** Filters rows whose ISO date falls inclusively within `[from, to]`. */
export function filterRowsByDateRange<T>(
  rows: T[],
  getDate: (row: T) => string,
  from: string,
  to: string,
): T[] {
  return rows.filter((row) => {
    const value = getDate(row);
    if (!value) return false;
    if (from && value < from) return false;
    if (to && value > to) return false;
    return true;
  });
}

const XLSX_MIME =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** Dynamically loads `exceljs`, builds a styled `.xlsx` sheet, and downloads it. */
export async function exportRowsToExcel<T>({
  rows,
  columns,
  sheetName,
  fileName,
}: {
  rows: T[];
  columns: ExcelColumn<T>[];
  sheetName: string;
  fileName: string;
}): Promise<void> {
  const ExcelJS = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet(sheetName);

  worksheet.columns = columns.map((col) => ({
    header: col.header,
    key: col.key,
    width: col.width ?? Math.max(col.header.length + 6, 14),
    style: col.numFmt ? { numFmt: col.numFmt } : undefined,
  }));

  const headerRow = worksheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: "FF090B0C" } };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFE7E9ED" },
  };
  headerRow.height = 24;
  headerRow.alignment = { vertical: "middle" };

  for (const row of rows) {
    const record: Record<string, string | number | null> = {};
    for (const col of columns) {
      record[col.key] = col.value(row) ?? "";
    }
    worksheet.addRow(record);
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: XLSX_MIME });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName.endsWith(".xlsx") ? fileName : `${fileName}.xlsx`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
