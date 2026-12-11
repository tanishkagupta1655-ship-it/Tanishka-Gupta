import * as XLSX from 'xlsx';
import { DataDictionaryEntry, DatasetMetadata, EmployeeRecord } from '../types/hr';

export const BUILTIN_DATA_DICTIONARY: DataDictionaryEntry[] = [
  { column: 'Employee_ID', group: 'Profile', description: 'Unique anonymized identifier for each employee record.' },
  { column: 'Department', group: 'Profile', description: 'Business function or department (e.g., Sales, Operations, Technology).' },
  { column: 'Job_Level', group: 'Profile', description: 'Organizational seniority band (L1 Entry to L4 Senior Manager).' },
  { column: 'Location', group: 'Profile', description: 'Primary office city or hub location.' },
  { column: 'Gender', group: 'Profile', description: 'Recorded demographic field (excluded from retention judgment).' },
  { column: 'Age', group: 'Profile', description: 'Employee age in years (excluded from retention judgment).' },
  { column: 'Tenure_Years', group: 'Job & Pay', description: 'Total years spent at the organization.' },
  { column: 'Annual_CTC_Lakh', group: 'Job & Pay', description: 'Annual Cost to Company in INR Lakhs.' },
  { column: 'Work_Mode', group: 'Job & Pay', description: 'Working arrangement: Office, Hybrid, or Remote.' },
  { column: 'Commute_Minutes', group: 'Job & Pay', description: 'Estimated one-way daily commute duration in minutes.' },
  { column: 'Overtime', group: 'Job & Pay', description: 'Whether the employee regularly logs overtime (Yes / No).' },
  { column: 'Job_Satisfaction', group: 'Experience', description: 'Self-reported job satisfaction score on a 1 (Low) to 5 (High) scale.' },
  { column: 'Work_Life_Balance', group: 'Experience', description: 'Work-life balance rating on a 1 (Poor) to 5 (Excellent) scale.' },
  { column: 'Manager_Rating', group: 'Experience', description: 'Manager effectiveness & support score on a 1 to 5 scale.' },
  { column: 'Performance_Rating', group: 'Experience', description: 'Latest annual performance appraisal score (1 to 5; 4–5 = High Performer).' },
  { column: 'Years_Since_Promotion', group: 'Experience', description: 'Years elapsed since the employee’s last promotion.' },
  { column: 'Training_Hours', group: 'Experience', description: 'Completed learning & training hours during the period.' },
  { column: 'Attrition', group: 'Exit', description: 'Exit flag during 1 Apr 2025 – 31 Mar 2026 (Yes / No).' },
  { column: 'Exit_Date', group: 'Exit', description: 'Separation date for departed employees (blank for active employees).' },
  { column: 'Exit_Type', group: 'Exit', description: 'Voluntary or Involuntary separation (blank for active employees).' },
  { column: 'Exit_Reason', group: 'Exit', description: 'Primary recorded reason for departure (blank for active employees).' },
];

const REQUIRED_COLUMNS = ['Employee_ID', 'Department', 'Job_Level', 'Location', 'Attrition'];

function cleanString(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val).trim();
}

function parseNumber(val: unknown, fallback = 0): number {
  if (val === null || val === undefined || val === '') return fallback;
  const num = Number(String(val).replace(/,/g, '').trim());
  return Number.isFinite(num) ? num : fallback;
}

function parseOptionalNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(String(val).replace(/,/g, '').trim());
  return Number.isFinite(num) ? num : null;
}

function normalizeYesNo(val: unknown): 'Yes' | 'No' {
  const s = cleanString(val).toLowerCase();
  if (s === 'yes' || s === 'y' || s === 'true' || s === '1') return 'Yes';
  return 'No';
}

function formatExcelDate(val: unknown): string {
  if (val === null || val === undefined || val === '') return '';
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const y = val.getUTCFullYear();
    const m = String(val.getUTCMonth() + 1).padStart(2, '0');
    const d = String(val.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  if (typeof val === 'number' && Number.isFinite(val)) {
    const wholeDays = Math.floor(val);
    if (wholeDays > 0) {
      // Excel 1900 epoch (adjust for Excel's 1900 leap-year bug before Mar 1, 1900)
      const adjustedDays = wholeDays <= 60 ? wholeDays + 1 : wholeDays;
      const utcDate = new Date(Date.UTC(1899, 11, 30) + adjustedDays * 86400000);
      return utcDate.toISOString().slice(0, 10);
    }
  }
  const str = cleanString(val);
  if (!str) return '';
  // Normalize YYYY-MM-DD or DD/MM/YYYY or MM/DD/YYYY
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    return str.slice(0, 10);
  }
  const slashMatch = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (slashMatch) {
    const a = Number(slashMatch[1]);
    const b = Number(slashMatch[2]);
    const y = slashMatch[3];
    // Assume DD/MM/YYYY if first part > 12, else check gracefully
    if (a > 12) {
      return `${y}-${String(b).padStart(2, '0')}-${String(a).padStart(2, '0')}`;
    }
    return `${y}-${String(a).padStart(2, '0')}-${String(b).padStart(2, '0')}`;
  }
  const parsedDate = new Date(str);
  if (!Number.isNaN(parsedDate.getTime())) {
    const y = parsedDate.getFullYear();
    const m = String(parsedDate.getMonth() + 1).padStart(2, '0');
    const d = String(parsedDate.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return str;
}

function buildColumnLookup(row: Record<string, unknown>): Record<string, unknown> {
  const normalized: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    const cleanKey = k.replace(/^\uFEFF/, '').trim().toLowerCase().replace(/\s+/g, '_');
    normalized[cleanKey] = v;
  }
  return normalized;
}

function getField(normRow: Record<string, unknown>, key: string): unknown {
  return normRow[key.toLowerCase()];
}

function mapRawRowsToRecords(rawRows: Record<string, unknown>[]): EmployeeRecord[] {
  if (!rawRows.length) {
    throw new Error('The uploaded sheet contains no data rows.');
  }

  const firstNormalized = buildColumnLookup(rawRows[0]);
  const missingCols = REQUIRED_COLUMNS.filter(
    (col) => !(col.toLowerCase() in firstNormalized)
  );

  if (missingCols.length > 0) {
    throw new Error(
      `Missing required column(s): ${missingCols.join(', ')}. Please ensure the file matches the HR Attrition dataset structure.`
    );
  }

  const records: EmployeeRecord[] = [];

  for (const raw of rawRows) {
    const r = buildColumnLookup(raw);
    const empId = cleanString(getField(r, 'employee_id'));
    const dept = cleanString(getField(r, 'department'));
    if (!empId && !dept) continue;

    const attrition = normalizeYesNo(getField(r, 'attrition'));

    records.push({
      Employee_ID: empId || `EMP-${records.length + 1}`,
      Department: dept || 'Unspecified',
      Job_Level: cleanString(getField(r, 'job_level')) || 'Unspecified',
      Location: cleanString(getField(r, 'location')) || 'Unspecified',
      Gender: cleanString(getField(r, 'gender')),
      Age: parseOptionalNumber(getField(r, 'age')),
      Tenure_Years: parseNumber(getField(r, 'tenure_years'), 0),
      Annual_CTC_Lakh: parseNumber(getField(r, 'annual_ctc_lakh'), 0),
      Work_Mode: cleanString(getField(r, 'work_mode')) || 'Unspecified',
      Commute_Minutes: parseNumber(getField(r, 'commute_minutes'), 0),
      Overtime: normalizeYesNo(getField(r, 'overtime')),
      Job_Satisfaction: parseNumber(getField(r, 'job_satisfaction'), 0),
      Work_Life_Balance: parseNumber(getField(r, 'work_life_balance'), 0),
      Manager_Rating: parseNumber(getField(r, 'manager_rating'), 0),
      Performance_Rating: parseNumber(getField(r, 'performance_rating'), 0),
      Years_Since_Promotion: parseNumber(getField(r, 'years_since_promotion'), 0),
      Training_Hours: parseNumber(getField(r, 'training_hours'), 0),
      Attrition: attrition,
      // Blank exit fields for active employees are expected and preserved cleanly
      Exit_Date: attrition === 'Yes' ? formatExcelDate(getField(r, 'exit_date')) : '',
      Exit_Type: attrition === 'Yes' ? cleanString(getField(r, 'exit_type')) : '',
      Exit_Reason: attrition === 'Yes' ? cleanString(getField(r, 'exit_reason')) : '',
    });
  }

  if (records.length === 0) {
    throw new Error('No valid employee records were found after parsing.');
  }

  return records;
}

function inferObservationPeriod(records: EmployeeRecord[]): string {
  const exitDates = records
    .filter((r) => r.Attrition === 'Yes' && /^\d{4}-\d{2}-\d{2}$/.test(r.Exit_Date))
    .map((r) => r.Exit_Date)
    .sort();

  if (exitDates.length === 0) return '1 April 2025 – 31 March 2026';

  const minDate = exitDates[0];
  const maxDate = exitDates[exitDates.length - 1];

  if (minDate >= '2025-04-01' && maxDate <= '2026-03-31') {
    return '1 April 2025 – 31 March 2026';
  }

  const formatNice = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    return dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  return `${formatNice(minDate)} – ${formatNice(maxDate)}`;
}

export function parseCsvString(
  csvText: string,
  sourceName = 'Built-in HR Dataset (1,200 records)',
  isBuiltIn = true
): {
  records: EmployeeRecord[];
  dictionary: DataDictionaryEntry[];
  meta: DatasetMetadata;
} {
  const workbook = XLSX.read(csvText, { type: 'string', raw: false });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
  const records = mapRawRowsToRecords(rawRows);

  return {
    records,
    dictionary: BUILTIN_DATA_DICTIONARY,
    meta: {
      sourceName,
      isBuiltIn,
      sheetUsed: 'Employee_Data',
      recordCount: records.length,
      observationPeriod: inferObservationPeriod(records),
      loadedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  };
}

export async function parseUploadedFile(file: File): Promise<{
  records: EmployeeRecord[];
  dictionary: DataDictionaryEntry[];
  meta: DatasetMetadata;
}> {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (!['xlsx', 'xls', 'csv'].includes(ext)) {
    throw new Error('Unsupported file format. Please upload an .xlsx, .xls, or .csv file.');
  }

  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: false });

  if (!workbook.SheetNames.length) {
    throw new Error('The uploaded workbook has no sheets.');
  }

  // Prefer "Employee_Data" sheet if present
  const targetSheetName =
    workbook.SheetNames.find(
      (name) => name.trim().toLowerCase() === 'employee_data'
    ) ||
    workbook.SheetNames.find((name) =>
      name.trim().toLowerCase().includes('employee')
    ) ||
    workbook.SheetNames[0];

  const sheet = workbook.Sheets[targetSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    raw: true,
  });

  const records = mapRawRowsToRecords(rawRows);

  // Check for Data_Dictionary sheet if present
  let dictionary = BUILTIN_DATA_DICTIONARY;
  const dictSheetName = workbook.SheetNames.find(
    (name) => name.trim().toLowerCase() === 'data_dictionary' || name.trim().toLowerCase().includes('dictionary')
  );

  if (dictSheetName) {
    const dictRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      workbook.Sheets[dictSheetName],
      { defval: '' }
    );
    const parsedDict: DataDictionaryEntry[] = dictRows
      .map((row) => {
        const norm = buildColumnLookup(row);
        const vals = Object.values(row).map(cleanString).filter(Boolean);
        const col =
          cleanString(norm['column_name'] ?? norm['column'] ?? norm['field'] ?? vals[0]);
        const desc =
          cleanString(norm['description'] ?? norm['definition'] ?? norm['meaning'] ?? vals[vals.length - 1]);
        const group =
          cleanString(norm['column_group'] ?? norm['group'] ?? norm['category']) || 'Dataset Field';
        if (!col || !desc) return null;
        return { column: col, group, description: desc };
      })
      .filter((item): item is DataDictionaryEntry => item !== null);

    if (parsedDict.length > 0) {
      dictionary = parsedDict;
    }
  }

  return {
    records,
    dictionary,
    meta: {
      sourceName: file.name,
      isBuiltIn: false,
      sheetUsed: targetSheetName,
      recordCount: records.length,
      observationPeriod: inferObservationPeriod(records),
      loadedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  };
}
