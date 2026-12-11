import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  BookText,
  Calendar,
  ChevronRight,
  Database,
  Download,
  FileDown,
  Filter,
  LayoutDashboard,
  Menu,
  RotateCcw,
  SlidersHorizontal,
  Upload,
  X,
} from 'lucide-react';
import builtinCsvRaw from './data/builtinData.csv?raw';
import { AttritionAnalysisSection } from './components/AttritionAnalysisSection';
import { BusinessStorySection } from './components/BusinessStorySection';
import { DataManagementSection } from './components/DataManagementSection';
import { FactorAnalysisSection } from './components/FactorAnalysisSection';
import { HighPerformerSection } from './components/HighPerformerSection';
import { OverviewSection } from './components/OverviewSection';
import { UploadModal } from './components/UploadModal';
import {
  DataDictionaryEntry,
  DatasetMetadata,
  EmployeeRecord,
  FilterState,
} from './types/hr';
import { computeDashboardAnalytics } from './utils/analyticsEngine';
import { parseCsvString, parseUploadedFile } from './utils/dataParser';
import { downloadFilteredCSV, exportStoryPDF } from './utils/exportUtils';

const INITIAL_DATA = parseCsvString(
  builtinCsvRaw,
  'Built-in HR_Attrition_Dataset (1,200 rows)',
  true
);

const NAV_SECTIONS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'attrition-analysis', label: 'Attrition Analysis', icon: BarChart3 },
  { id: 'factor-analysis', label: 'Factor Associations', icon: SlidersHorizontal },
  { id: 'high-performers', label: 'High Performers', icon: Award },
  { id: 'business-story', label: 'Story Desk', icon: BookText },
  { id: 'data-exports', label: 'Data & Exports', icon: Database },
];

const AVATAR_URL = '/src/assets/images/hr_executive_avatar_1797010069587.jpg';

const AttritionLensLogo: React.FC = () => (
  <svg
    width="28"
    height="28"
    viewBox="0 0 28 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className="shrink-0"
  >
    <rect width="28" height="28" rx="8" fill="#172245" />
    <rect
      x="0.5"
      y="0.5"
      width="27"
      height="27"
      rx="7.5"
      stroke="#818CF8"
      strokeOpacity="0.45"
    />
    <circle cx="14" cy="14" r="6.75" stroke="#E8E9FF" strokeWidth="1.6" />
    <path
      d="M14 7.25C17.7279 7.25 20.75 10.2721 20.75 14"
      stroke="#38BDF8"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <circle cx="14" cy="14" r="2.25" fill="#60A5FA" />
  </svg>
);

export default function App() {
  const [records, setRecords] = useState<EmployeeRecord[]>(INITIAL_DATA.records);
  const [dictionary, setDictionary] = useState<DataDictionaryEntry[]>(
    INITIAL_DATA.dictionary
  );
  const [datasetMeta, setDatasetMeta] = useState<DatasetMetadata>(
    INITIAL_DATA.meta
  );

  const [filters, setFilters] = useState<FilterState>({
    department: 'All',
    jobLevel: 'All',
    location: 'All',
  });

  const [activeSection, setActiveSection] = useState<string>('overview');
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isProfileOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(e.target as Node)
      ) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isProfileOpen]);

  useEffect(() => {
    const sectionIds = NAV_SECTIONS.map((s) => s.id);
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-20% 0px -65% 0px', threshold: 0.05 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [records.length, filters]);

  const filterOptions = useMemo(() => {
    const depts = Array.from(new Set(records.map((r) => r.Department))).sort();
    const levelOrder = ['L1 Entry', 'L2 Executive', 'L3 Manager', 'L4 Senior Manager'];
    const levels = Array.from(new Set(records.map((r) => r.Job_Level))).sort((a, b) => {
      const ia = levelOrder.indexOf(a);
      const ib = levelOrder.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });
    const locs = Array.from(new Set(records.map((r) => r.Location))).sort();
    return { depts, levels, locs };
  }, [records]);

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (filters.department !== 'All' && r.Department !== filters.department) {
        return false;
      }
      if (filters.jobLevel !== 'All' && r.Job_Level !== filters.jobLevel) {
        return false;
      }
      if (filters.location !== 'All' && r.Location !== filters.location) {
        return false;
      }
      return true;
    });
  }, [records, filters]);

  const analytics = useMemo(
    () =>
      computeDashboardAnalytics(
        filteredRecords,
        filters,
        datasetMeta.observationPeriod
      ),
    [filteredRecords, filters, datasetMeta.observationPeriod]
  );

  const hasActiveFilters =
    filters.department !== 'All' ||
    filters.jobLevel !== 'All' ||
    filters.location !== 'All';

  const activeFilterSummary = useMemo(() => {
    const parts: string[] = [];
    if (filters.department !== 'All') parts.push(filters.department);
    if (filters.jobLevel !== 'All') parts.push(filters.jobLevel);
    if (filters.location !== 'All') parts.push(filters.location);
    return parts.join(' · ');
  }, [filters]);

  const activeNavTitle =
    NAV_SECTIONS.find((s) => s.id === activeSection)?.label ?? 'Overview';

  const resetFilters = () => {
    setFilters({ department: 'All', jobLevel: 'All', location: 'All' });
  };

  const handleUploadFile = async (file: File) => {
    const parsed = await parseUploadedFile(file);
    setRecords(parsed.records);
    setDictionary(parsed.dictionary);
    setDatasetMeta(parsed.meta);
    resetFilters();
  };

  const handleResetBuiltIn = () => {
    setRecords(INITIAL_DATA.records);
    setDictionary(INITIAL_DATA.dictionary);
    setDatasetMeta(INITIAL_DATA.meta);
    resetFilters();
  };

  const handleDownloadCsv = () => {
    downloadFilteredCSV(filteredRecords, filters);
  };

  const handleExportPdf = () => {
    exportStoryPDF(analytics, filters, datasetMeta);
  };

  return (
    <div className="relative min-h-screen flex text-[#F8FAFC] overflow-x-clip">
      {/* Ambient Midnight-to-Indigo Backdrop, Glowing Orbs, Abstract Shapes & Dotted Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        style={{
          background: 'linear-gradient(145deg, #10172B 0%, #172042 48%, #202B50 100%)',
        }}
      >
        {/* Subtle Dotted & Hairline Grid Overlay */}
        <div className="absolute inset-0 bg-grid-dots opacity-90" />

        {/* Electric Blue Top-Right Orbital Glow */}
        <div
          className="absolute -top-36 right-[-8%] w-[560px] h-[560px] rounded-full blur-[130px] opacity-30"
          style={{
            background: 'radial-gradient(circle, #3563F6 0%, rgba(53, 99, 246, 0) 70%)',
          }}
        />

        {/* Soft Violet Mid-Left Glow */}
        <div
          className="absolute top-[28%] left-[12%] w-[480px] h-[480px] rounded-full blur-[140px] opacity-25"
          style={{
            background: 'radial-gradient(circle, #7C3AED 0%, rgba(124, 58, 237, 0) 70%)',
          }}
        />

        {/* Lavender & Teal Lower Accent Orbs */}
        <div
          className="absolute bottom-[-12%] right-[16%] w-[520px] h-[520px] rounded-full blur-[135px] opacity-20"
          style={{
            background: 'radial-gradient(circle, #2DD4BF 0%, rgba(45, 212, 191, 0) 70%)',
          }}
        />
        <div
          className="absolute bottom-[18%] left-[44%] w-[420px] h-[420px] rounded-full blur-[130px] opacity-20"
          style={{
            background: 'radial-gradient(circle, #C4B5FD 0%, rgba(196, 181, 253, 0) 70%)',
          }}
        />

        {/* Abstract Architectural Concentric Arcs */}
        <svg
          className="absolute -top-24 right-[8%] w-[780px] h-[780px] opacity-[0.07]"
          viewBox="0 0 600 600"
          fill="none"
        >
          <circle cx="300" cy="300" r="240" stroke="#A5B4FC" strokeWidth="1" />
          <circle
            cx="300"
            cy="300"
            r="175"
            stroke="#60A5FA"
            strokeWidth="1"
            strokeDasharray="6 8"
          />
          <path
            d="M60 360 Q 260 180 540 280"
            stroke="#2DD4BF"
            strokeWidth="1.2"
          />
        </svg>
      </div>

      {/* Glassmorphic Blended Sidebar (Desktop) */}
      <aside className="relative z-20 hidden lg:flex lg:w-[264px] shrink-0 flex-col sticky top-0 h-screen bg-[#0D1326]/72 backdrop-blur-xl border-r border-white/[0.08]">
        {/* Brand Zone */}
        <div className="px-5 h-16 flex items-center justify-between border-b border-white/[0.08]">
          <a
            href="#overview"
            onClick={() => setActiveSection('overview')}
            className="flex items-center gap-2.5 text-white whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] rounded-lg"
          >
            <AttritionLensLogo />
            <span className="font-display text-[16px] font-bold tracking-[-0.02em] text-white">
              AttritionLens
            </span>
          </a>
        </div>

        <div className="flex-1 overflow-y-auto px-3.5 py-5 space-y-6">
          {/* Navigation Menu */}
          <nav aria-label="Sidebar sections" className="space-y-1">
            <div className="px-2.5 pb-1.5 text-[11px] font-semibold tracking-wide text-[#94A3B8]">
              Workspace
            </div>
            {NAV_SECTIONS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={() => setActiveSection(item.id)}
                  className={`group flex items-center justify-between rounded-xl px-3 py-2 text-[13px] font-medium transition-all duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] ${
                    isActive
                      ? 'bg-[#3563F6]/20 text-white shadow-[inset_0_0_0_1px_rgba(96,165,250,0.32)]'
                      : 'text-[#94A3B8] hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 transition-colors duration-150 ${
                        isActive
                          ? 'text-[#60A5FA]'
                          : 'text-[#64748B] group-hover:text-[#C4B5FD]'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {isActive && (
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[#2DD4BF] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </a>
              );
            })}
          </nav>

          {/* Interactive Slice Filters */}
          <div className="space-y-3 pt-5 border-t border-white/[0.08]">
            <div className="flex items-center justify-between px-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                <Filter className="w-3.5 h-3.5 text-[#A78BFA]" />
                Slice Filters
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-medium text-[#60A5FA] hover:text-white transition-colors cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="space-y-1">
              <label
                htmlFor="sidebar-dept"
                className="block px-1.5 text-[11px] font-medium text-[#94A3B8]"
              >
                Department
              </label>
              <select
                id="sidebar-dept"
                value={filters.department}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, department: e.target.value }))
                }
                className="w-full rounded-xl border border-white/[0.12] bg-[#162040]/85 px-3 py-2 text-xs text-white transition-colors hover:border-[#60A5FA]/45 focus:outline-none focus:border-[#60A5FA] focus:ring-2 focus:ring-[#3563F6]/30 cursor-pointer"
              >
                <option value="All" className="bg-[#131B36] text-white">
                  All Departments ({filterOptions.depts.length})
                </option>
                {filterOptions.depts.map((d) => (
                  <option key={d} value={d} className="bg-[#131B36] text-white">
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="sidebar-level"
                className="block px-1.5 text-[11px] font-medium text-[#94A3B8]"
              >
                Job Level
              </label>
              <select
                id="sidebar-level"
                value={filters.jobLevel}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, jobLevel: e.target.value }))
                }
                className="w-full rounded-xl border border-white/[0.12] bg-[#162040]/85 px-3 py-2 text-xs text-white transition-colors hover:border-[#60A5FA]/45 focus:outline-none focus:border-[#60A5FA] focus:ring-2 focus:ring-[#3563F6]/30 cursor-pointer"
              >
                <option value="All" className="bg-[#131B36] text-white">
                  All Job Levels ({filterOptions.levels.length})
                </option>
                {filterOptions.levels.map((l) => (
                  <option key={l} value={l} className="bg-[#131B36] text-white">
                    {l}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="sidebar-loc"
                className="block px-1.5 text-[11px] font-medium text-[#94A3B8]"
              >
                Location
              </label>
              <select
                id="sidebar-loc"
                value={filters.location}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, location: e.target.value }))
                }
                className="w-full rounded-xl border border-white/[0.12] bg-[#162040]/85 px-3 py-2 text-xs text-white transition-colors hover:border-[#60A5FA]/45 focus:outline-none focus:border-[#60A5FA] focus:ring-2 focus:ring-[#3563F6]/30 cursor-pointer"
              >
                <option value="All" className="bg-[#131B36] text-white">
                  All Locations ({filterOptions.locs.length})
                </option>
                {filterOptions.locs.map((loc) => (
                  <option key={loc} value={loc} className="bg-[#131B36] text-white">
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-white/[0.05] border border-white/[0.08] px-3 py-2.5 text-xs text-[#CBD5E1] tabular-nums">
              <span>Active cohort</span>
              <span className="font-mono font-semibold text-[#2DD4BF]">
                {filteredRecords.length.toLocaleString()} / {records.length.toLocaleString()}
              </span>
            </div>

            <button
              type="button"
              onClick={resetFilters}
              disabled={!hasActiveFilters}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.05] px-3 py-2 text-xs font-medium text-white hover:bg-white/[0.11] disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-150 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#A5B4FC]" />
              Reset All Filters
            </button>
          </div>

          {/* Quick Exports */}
          <div className="space-y-2 pt-5 border-t border-white/[0.08]">
            <div className="px-1.5 text-[11px] font-semibold text-[#94A3B8]">
              Reports & Exports
            </div>
            <button
              type="button"
              onClick={handleDownloadCsv}
              disabled={filteredRecords.length === 0}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.05] px-3 py-2 text-xs font-medium text-white hover:bg-white/[0.11] disabled:opacity-40 transition-all duration-150 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#2DD4BF]" />
              Download Filtered CSV
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#3563F6] px-3 py-2 text-xs font-semibold text-white hover:bg-[#4672FF] shadow-[0_4px_14px_rgba(53,99,246,0.35)] transition-all duration-150 cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              Export Story PDF
            </button>
          </div>
        </div>

        {/* Active Dataset Source Footer */}
        <div className="px-5 py-3.5 border-t border-white/[0.08] text-xs space-y-1 bg-[#090E1C]/65">
          <div className="text-[11px] text-[#94A3B8]">Active dataset</div>
          <div className="font-medium text-white truncate" title={datasetMeta.sourceName}>
            {datasetMeta.sourceName}
          </div>
          <div className="text-[11px] text-[#94A3B8] tabular-nums">
            {datasetMeta.sheetUsed} · {datasetMeta.recordCount.toLocaleString()} records
          </div>
          {!datasetMeta.isBuiltIn && (
            <button
              type="button"
              onClick={handleResetBuiltIn}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#60A5FA] hover:text-white hover:underline pt-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset to built-in data
            </button>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        {/* Translucent Glass Top Navigation Bar */}
        <header className="sticky top-0 z-30 bg-[#10172B]/72 backdrop-blur-xl border-b border-white/[0.08]">
          <div className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-6">
            {/* Left: Page Title / Breadcrumb */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setIsMobileSidebarOpen((v) => !v)}
                aria-label="Toggle navigation and filters"
                className="lg:hidden p-2 rounded-xl text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
              >
                {isMobileSidebarOpen ? (
                  <X className="w-5 h-5" />
                ) : (
                  <Menu className="w-5 h-5" />
                )}
              </button>

              <div className="lg:hidden flex items-center gap-2 min-w-0">
                <AttritionLensLogo />
                <span className="font-display text-sm font-bold text-white whitespace-nowrap">
                  AttritionLens
                </span>
              </div>

              <div className="hidden lg:flex items-center gap-2 text-sm min-w-0">
                <span className="font-semibold text-white whitespace-nowrap">
                  HR Attrition Story Desk
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                <span className="text-[#CBD5E1] font-medium truncate">
                  {activeNavTitle}
                </span>
              </div>
            </div>

            {/* Right: Date Range + Primary Action + Profile Avatar */}
            <div className="flex items-center gap-3 sm:gap-4 shrink-0">
              <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-[#CBD5E1] tabular-nums whitespace-nowrap">
                <Calendar className="w-3.5 h-3.5 text-[#2DD4BF] shrink-0" />
                <span>{datasetMeta.observationPeriod}</span>
              </div>

              <div className="hidden sm:block h-4 w-px bg-white/[0.12]" aria-hidden="true" />

              <button
                type="button"
                onClick={() => setIsUploadOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.14] bg-white/[0.07] px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/[0.13] hover:border-[#60A5FA]/50 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-[#60A5FA]" />
                Upload Dataset
              </button>

              {/* Profile Avatar with Glass Workspace Popover */}
              <div className="relative" ref={profileMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsProfileOpen((v) => !v)}
                  aria-label="Open HR Executive profile and dataset summary"
                  aria-expanded={isProfileOpen}
                  className="flex items-center gap-2 rounded-full p-0.5 hover:ring-2 hover:ring-[#818CF8]/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] transition-all cursor-pointer"
                >
                  {!avatarFailed ? (
                    <img
                      src={AVATAR_URL}
                      alt="HR Executive Profile"
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarFailed(true)}
                      className="w-9 h-9 rounded-full object-cover border border-white/20"
                    />
                  ) : (
                    <span className="w-9 h-9 rounded-full bg-[#3563F6] text-white text-xs font-bold flex items-center justify-center border border-white/20">
                      HR
                    </span>
                  )}
                </button>

                {isProfileOpen && (
                  <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-[#151E3B]/95 backdrop-blur-xl border border-white/[0.12] shadow-[0_18px_42px_rgba(4,8,20,0.65)] p-4 space-y-3 z-50">
                    <div className="flex items-center gap-3 pb-3 border-b border-white/[0.08]">
                      {!avatarFailed ? (
                        <img
                          src={AVATAR_URL}
                          alt="HR Executive Profile"
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-full object-cover border border-white/20 shrink-0"
                        />
                      ) : (
                        <span className="w-10 h-10 rounded-full bg-[#3563F6] text-white text-xs font-bold flex items-center justify-center shrink-0">
                          HR
                        </span>
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white truncate">
                          VP People & HR Analytics
                        </div>
                        <div className="text-xs text-[#94A3B8] truncate">
                          AttritionLens Story Desk
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs text-[#94A3B8] tabular-nums">
                      <div className="flex items-center justify-between gap-2">
                        <span>Observation</span>
                        <span className="font-medium text-white">
                          {datasetMeta.observationPeriod}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span>Dataset Rows</span>
                        <span className="font-mono font-semibold text-white">
                          {datasetMeta.recordCount.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span>Active Selection</span>
                        <span className="font-mono font-semibold text-[#2DD4BF]">
                          {filteredRecords.length.toLocaleString()} rows
                        </span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-white/[0.08] grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setIsProfileOpen(false);
                          setIsUploadOpen(true);
                        }}
                        className="rounded-xl border border-white/[0.12] bg-white/[0.05] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/[0.12] transition-colors cursor-pointer"
                      >
                        Switch File
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsProfileOpen(false);
                          handleExportPdf();
                        }}
                        className="rounded-xl bg-[#3563F6] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#4672FF] transition-colors cursor-pointer"
                      >
                        Export PDF
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Mobile Quick Section Strip */}
          <div className="md:hidden border-t border-white/[0.07] px-4 py-2 flex items-center gap-1.5 overflow-x-auto">
            {NAV_SECTIONS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={() => setActiveSection(item.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'bg-[#3563F6] text-white'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </div>
        </header>

        {/* Mobile Drawer */}
        {isMobileSidebarOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            <div
              className="fixed inset-0 bg-[#070B16]/75 backdrop-blur-xs"
              onClick={() => setIsMobileSidebarOpen(false)}
            />
            <div className="relative z-10 w-72 max-w-[85vw] bg-[#10172B]/95 backdrop-blur-xl text-white h-full p-5 overflow-y-auto space-y-5 border-r border-white/[0.10] shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
                <span className="flex items-center gap-2 font-display font-bold text-white">
                  <AttritionLensLogo />
                  AttritionLens
                </span>
                <button
                  type="button"
                  onClick={() => setIsMobileSidebarOpen(false)}
                  aria-label="Close navigation"
                  className="p-1.5 rounded-lg text-[#94A3B8] hover:bg-white/[0.08] hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="space-y-1">
                {NAV_SECTIONS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      onClick={() => {
                        setActiveSection(item.id);
                        setIsMobileSidebarOpen(false);
                      }}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-[#CBD5E1] hover:bg-white/[0.08] hover:text-white"
                    >
                      <Icon className="w-4 h-4 text-[#60A5FA]" />
                      {item.label}
                    </a>
                  );
                })}
              </nav>
              <div className="pt-4 border-t border-white/[0.08] space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileSidebarOpen(false);
                    setIsUploadOpen(true);
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#3563F6] px-3 py-2.5 text-xs font-semibold text-white"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload Excel / CSV
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileSidebarOpen(false);
                    handleDownloadCsv();
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.06] px-3 py-2.5 text-xs font-medium text-white"
                >
                  <Download className="w-3.5 h-3.5 text-[#2DD4BF]" />
                  Download Filtered CSV
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileSidebarOpen(false);
                    handleExportPdf();
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.06] px-3 py-2.5 text-xs font-medium text-white"
                >
                  <FileDown className="w-3.5 h-3.5 text-[#A5B4FC]" />
                  Export Story PDF
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Content Viewport */}
        <main className="flex-1 max-w-[1260px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-7 lg:py-9 space-y-10">
          {/* Welcome Hero & Action Toolbar */}
          <div className="space-y-5">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
              <div className="space-y-1.5">
                <h1 className="font-display text-2xl sm:text-[32px] font-bold tracking-[-0.025em] text-white leading-tight">
                  Your workforce, decoded.
                </h1>
                <p className="text-sm sm:text-[15px] text-[#CBD5E1] max-w-2xl">
                  Discover the patterns behind employee attrition.
                </p>
                <div className="pt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#94A3B8] tabular-nums">
                  <span className="font-medium text-white">
                    {datasetMeta.sourceName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Showing{' '}
                    <strong className="font-mono font-semibold text-[#2DD4BF]">
                      {filteredRecords.length.toLocaleString()}
                    </strong>{' '}
                    of {records.length.toLocaleString()} employees
                  </span>
                  {hasActiveFilters && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#A78BFA]">
                        Filtered: {activeFilterSummary}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.14] bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/[0.12] hover:border-[#A78BFA]/50 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#A78BFA]" />
                    Reset Filters
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  disabled={filteredRecords.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.14] bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/[0.12] hover:border-[#2DD4BF]/50 disabled:opacity-40 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#2DD4BF]" />
                  Download CSV
                </button>
                <button
                  type="button"
                  onClick={handleExportPdf}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#3563F6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4672FF] shadow-[0_4px_16px_rgba(53,99,246,0.35)] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  Export Story PDF
                </button>
              </div>
            </div>

            {/* Mobile / Tablet Inline Slice Filters */}
            <div className="glass-panel p-4 lg:hidden grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="mobile-dept"
                  className="block text-[11px] font-medium text-[#94A3B8] mb-1"
                >
                  Department
                </label>
                <select
                  id="mobile-dept"
                  value={filters.department}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, department: e.target.value }))
                  }
                  className="w-full rounded-xl border border-white/[0.12] bg-[#162040]/85 px-3 py-2 text-xs text-white focus:outline-none focus:border-[#60A5FA]"
                >
                  <option value="All" className="bg-[#131B36] text-white">
                    All Departments
                  </option>
                  {filterOptions.depts.map((d) => (
                    <option key={d} value={d} className="bg-[#131B36] text-white">
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="mobile-level"
                  className="block text-[11px] font-medium text-[#94A3B8] mb-1"
                >
                  Job Level
                </label>
                <select
                  id="mobile-level"
                  value={filters.jobLevel}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, jobLevel: e.target.value }))
                  }
                  className="w-full rounded-xl border border-white/[0.12] bg-[#162040]/85 px-3 py-2 text-xs text-white focus:outline-none focus:border-[#60A5FA]"
                >
                  <option value="All" className="bg-[#131B36] text-white">
                    All Job Levels
                  </option>
                  {filterOptions.levels.map((l) => (
                    <option key={l} value={l} className="bg-[#131B36] text-white">
                      {l}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="mobile-loc"
                  className="block text-[11px] font-medium text-[#94A3B8] mb-1"
                >
                  Location
                </label>
                <select
                  id="mobile-loc"
                  value={filters.location}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, location: e.target.value }))
                  }
                  className="w-full rounded-xl border border-white/[0.12] bg-[#162040]/85 px-3 py-2 text-xs text-white focus:outline-none focus:border-[#60A5FA]"
                >
                  <option value="All" className="bg-[#131B36] text-white">
                    All Locations
                  </option>
                  {filterOptions.locs.map((loc) => (
                    <option key={loc} value={loc} className="bg-[#131B36] text-white">
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-3 flex justify-end">
                <button
                  type="button"
                  onClick={resetFilters}
                  disabled={!hasActiveFilters}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-white hover:bg-white/[0.12] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#A78BFA]" />
                  Reset All Filters
                </button>
              </div>
            </div>
          </div>

          {filteredRecords.length === 0 ? (
            <div className="glass-panel p-12 text-center space-y-3">
              <h2 className="text-lg font-bold text-white">
                No employees match the active filter combination
              </h2>
              <p className="text-sm text-[#94A3B8] max-w-md mx-auto">
                There are zero records for Department “{filters.department}”, Job Level “
                {filters.jobLevel}”, and Location “{filters.location}”.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-2 rounded-xl bg-[#3563F6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4672FF] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Clear All Filters
              </button>
            </div>
          ) : (
            <>
              <OverviewSection
                analytics={analytics}
                observationPeriod={datasetMeta.observationPeriod}
              />

              <AttritionAnalysisSection analytics={analytics} />

              <FactorAnalysisSection analytics={analytics} />

              <HighPerformerSection analytics={analytics} />

              <BusinessStorySection
                analytics={analytics}
                onExportPdf={handleExportPdf}
              />
            </>
          )}

          <DataManagementSection
            filteredRecords={filteredRecords}
            dictionary={dictionary}
            datasetMeta={datasetMeta}
            onOpenUpload={() => setIsUploadOpen(true)}
            onResetBuiltIn={handleResetBuiltIn}
            onDownloadCsv={handleDownloadCsv}
            onExportPdf={handleExportPdf}
          />

          <footer className="pt-6 pb-8 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3 text-xs text-[#94A3B8]">
            <span>
              AttritionLens – HR Attrition Story Desk · Client-side analysis (all records remain in browser)
            </span>
            <span>
              Observed associations do not imply proven causation; age and gender are excluded from retention judgments.
            </span>
          </footer>
        </main>
      </div>

      <UploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onFileSelected={handleUploadFile}
        onResetBuiltIn={handleResetBuiltIn}
        datasetMeta={datasetMeta}
      />
    </div>
  );
}
