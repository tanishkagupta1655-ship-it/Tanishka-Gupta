import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  FileDown,
  RotateCcw,
  Search,
  Upload,
} from 'lucide-react';
import {
  DataDictionaryEntry,
  DatasetMetadata,
  EmployeeRecord,
} from '../types/hr';

interface DataManagementSectionProps {
  filteredRecords: EmployeeRecord[];
  dictionary: DataDictionaryEntry[];
  datasetMeta: DatasetMetadata;
  onOpenUpload: () => void;
  onResetBuiltIn: () => void;
  onDownloadCsv: () => void;
  onExportPdf: () => void;
}

const PAGE_SIZE = 10;

export const DataManagementSection: React.FC<DataManagementSectionProps> = ({
  filteredRecords,
  dictionary,
  datasetMeta,
  onOpenUpload,
  onResetBuiltIn,
  onDownloadCsv,
  onExportPdf,
}) => {
  const [activeTab, setActiveTab] = useState<'records' | 'dictionary'>('records');
  const [searchQuery, setSearchQuery] = useState('');
  const [attritionFilter, setAttritionFilter] = useState<'All' | 'Yes' | 'No'>('All');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [filteredRecords]);

  const searchedRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return filteredRecords.filter((rec) => {
      if (attritionFilter !== 'All' && rec.Attrition !== attritionFilter) {
        return false;
      }
      if (!q) return true;
      return (
        rec.Employee_ID.toLowerCase().includes(q) ||
        rec.Department.toLowerCase().includes(q) ||
        rec.Job_Level.toLowerCase().includes(q) ||
        rec.Location.toLowerCase().includes(q) ||
        rec.Exit_Reason.toLowerCase().includes(q)
      );
    });
  }, [filteredRecords, searchQuery, attritionFilter]);

  const totalPages = Math.max(1, Math.ceil(searchedRecords.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = searchedRecords.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  return (
    <section
      id="data-exports"
      aria-labelledby="data-heading"
      className="scroll-mt-24 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="data-heading"
            className="text-lg sm:text-[19px] font-bold tracking-[-0.015em] text-white"
          >
            Dataset Explorer, Upload & Downloads
          </h2>
          <p className="text-[13px] text-[#94A3B8]">
            Upload a custom Excel/CSV file, export the filtered records or executive story, or inspect the data dictionary.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenUpload}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.14] bg-white/[0.06] px-3.5 py-2 text-xs sm:text-[13px] font-semibold text-white hover:bg-white/[0.12] hover:border-[#60A5FA]/45 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-4 h-4 text-[#60A5FA]" />
            Upload Excel / CSV
          </button>

          {!datasetMeta.isBuiltIn && (
            <button
              type="button"
              onClick={onResetBuiltIn}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.14] bg-white/[0.06] px-3.5 py-2 text-xs sm:text-[13px] font-medium text-[#CBD5E1] hover:text-white hover:bg-white/[0.12] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Use Built-in Data
            </button>
          )}

          <button
            type="button"
            onClick={onDownloadCsv}
            disabled={filteredRecords.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.14] bg-white/[0.06] px-3.5 py-2 text-xs sm:text-[13px] font-semibold text-white hover:bg-white/[0.12] hover:border-[#2DD4BF]/45 disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#2DD4BF]" />
            Download Filtered CSV
          </button>

          <button
            type="button"
            onClick={onExportPdf}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#3563F6] px-3.5 py-2 text-xs sm:text-[13px] font-semibold text-white hover:bg-[#4672FF] shadow-[0_4px_14px_rgba(53,99,246,0.35)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            Export Story PDF
          </button>
        </div>
      </div>

      <div className="glass-panel overflow-hidden">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-white/[0.08] bg-white/[0.03]">
          <div className="flex items-center gap-1 bg-[#0C1224]/70 border border-white/[0.07] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('records')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 whitespace-nowrap cursor-pointer ${
                activeTab === 'records'
                  ? 'bg-[#3563F6] text-white shadow-xs'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              Employee Records ({filteredRecords.length.toLocaleString()})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('dictionary')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 whitespace-nowrap cursor-pointer ${
                activeTab === 'dictionary'
                  ? 'bg-[#3563F6] text-white shadow-xs'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Data Dictionary ({dictionary.length})
            </button>
          </div>

          {activeTab === 'records' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search ID, dept, exit reason..."
                  aria-label="Search employee records"
                  className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-white/[0.12] bg-[#10172B]/80 text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#60A5FA] focus:ring-2 focus:ring-[#3563F6]/30 w-56 transition-all"
                />
              </div>

              <select
                value={attritionFilter}
                onChange={(e) => {
                  setAttritionFilter(e.target.value as 'All' | 'Yes' | 'No');
                  setPage(1);
                }}
                aria-label="Filter table by attrition status"
                className="px-3 py-1.5 text-xs rounded-xl border border-white/[0.12] bg-[#10172B]/80 text-white focus:outline-none focus:border-[#60A5FA] cursor-pointer"
              >
                <option value="All" className="bg-[#131B36] text-white">
                  All Statuses
                </option>
                <option value="Yes" className="bg-[#131B36] text-white">
                  Exited Only (Attrition = Yes)
                </option>
                <option value="No" className="bg-[#131B36] text-white">
                  Active Only (Attrition = No)
                </option>
              </select>
            </div>
          )}
        </div>

        {activeTab === 'records' ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/[0.08] text-[#94A3B8] bg-white/[0.02]">
                    <th className="py-2.5 px-4 font-semibold">Employee ID</th>
                    <th className="py-2.5 px-3 font-semibold">Department</th>
                    <th className="py-2.5 px-3 font-semibold">Job Level</th>
                    <th className="py-2.5 px-3 font-semibold">Location</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Tenure (Yrs)</th>
                    <th className="py-2.5 px-3 font-semibold text-right">CTC (₹L)</th>
                    <th className="py-2.5 px-3 font-semibold">Overtime</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Perf.</th>
                    <th className="py-2.5 px-3 font-semibold">Attrition</th>
                    <th className="py-2.5 px-3 font-semibold">Exit Date</th>
                    <th className="py-2.5 px-3 font-semibold">Exit Type</th>
                    <th className="py-2.5 px-4 font-semibold">Exit Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] tabular-nums">
                  {pageRows.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="py-10 text-center text-[#94A3B8]">
                        No records match the current filter and search criteria.
                      </td>
                    </tr>
                  ) : (
                    pageRows.map((row) => (
                      <tr
                        key={row.Employee_ID}
                        className="hover:bg-white/[0.04] transition-colors"
                      >
                        <td className="py-2.5 px-4 font-mono font-medium text-white">
                          {row.Employee_ID}
                        </td>
                        <td className="py-2.5 px-3 text-[#CBD5E1]">{row.Department}</td>
                        <td className="py-2.5 px-3 text-[#CBD5E1] whitespace-nowrap">
                          {row.Job_Level}
                        </td>
                        <td className="py-2.5 px-3 text-[#CBD5E1]">{row.Location}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-[#CBD5E1]">
                          {row.Tenure_Years.toFixed(1)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-[#CBD5E1]">
                          {row.Annual_CTC_Lakh.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3 text-[#CBD5E1]">{row.Overtime}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-[#CBD5E1]">
                          {row.Performance_Rating}/5
                        </td>
                        <td
                          className={`py-2.5 px-3 font-semibold ${
                            row.Attrition === 'Yes' ? 'text-[#FB7185]' : 'text-[#2DD4BF]'
                          }`}
                        >
                          {row.Attrition === 'Yes' ? 'Exited' : 'Active'}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[#94A3B8] whitespace-nowrap">
                          {row.Exit_Date || '—'}
                        </td>
                        <td className="py-2.5 px-3 text-[#94A3B8]">
                          {row.Exit_Type || '—'}
                        </td>
                        <td className="py-2.5 px-4 text-[#94A3B8]">
                          {row.Exit_Reason || '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-t border-white/[0.08] text-xs text-[#94A3B8] tabular-nums">
              <span>
                Showing{' '}
                {searchedRecords.length === 0
                  ? 0
                  : (safePage - 1) * PAGE_SIZE + 1}
                –{Math.min(safePage * PAGE_SIZE, searchedRecords.length)} of{' '}
                {searchedRecords.length.toLocaleString()} records · Active employees show blank exit fields as —
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous page"
                  className="p-1.5 rounded-lg border border-white/[0.12] text-[#CBD5E1] hover:bg-white/[0.08] hover:text-white disabled:opacity-40 cursor-pointer transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 font-mono text-white">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  aria-label="Next page"
                  className="p-1.5 rounded-lg border border-white/[0.12] text-[#CBD5E1] hover:bg-white/[0.08] hover:text-white disabled:opacity-40 cursor-pointer transition-colors"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
              <thead>
                <tr className="border-b border-white/[0.08] text-[#94A3B8] bg-white/[0.02] text-xs">
                  <th className="py-2.5 px-5 font-semibold">Column Name</th>
                  <th className="py-2.5 px-4 font-semibold">Group</th>
                  <th className="py-2.5 px-5 font-semibold">Definition</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {dictionary.map((entry) => (
                  <tr key={entry.column} className="hover:bg-white/[0.04] transition-colors">
                    <td className="py-2.5 px-5 font-mono text-xs font-semibold text-white whitespace-nowrap">
                      {entry.column}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-[#60A5FA] font-semibold whitespace-nowrap">
                      {entry.group}
                    </td>
                    <td className="py-2.5 px-5 text-xs sm:text-[13px] text-[#CBD5E1]">
                      {entry.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};
