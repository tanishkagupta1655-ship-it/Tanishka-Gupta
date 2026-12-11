import React, { useState } from 'react';
import { DashboardAnalytics, FactorAnalysisItem } from '../types/hr';
import { FactorBarChart } from './Charts';

interface FactorAnalysisSectionProps {
  analytics: DashboardAnalytics;
}

export const FactorAnalysisSection: React.FC<FactorAnalysisSectionProps> = ({
  analytics,
}) => {
  const [selectedId, setSelectedId] = useState<FactorAnalysisItem['id']>('overtime');

  const selectedFactor =
    analytics.factors.find((f) => f.id === selectedId) || analytics.factors[0];

  return (
    <section
      id="factor-analysis"
      aria-labelledby="factor-heading"
      className="scroll-mt-24 space-y-5"
    >
      <div>
        <h2
          id="factor-heading"
          className="text-lg sm:text-[19px] font-bold tracking-[-0.015em] text-white"
        >
          Workplace Factor Associations
        </h2>
        <p className="text-[13px] text-[#94A3B8]">
          Observed attrition patterns across workload, experience, compensation, tenure, and promotion intervals. Associations reflect correlation, not proven causation.
        </p>
      </div>

      {/* Factor Selector Segmented Controls */}
      <div className="glass-panel p-1.5 flex flex-wrap gap-1">
        {analytics.factors.map((factor) => {
          const isActive = factor.id === selectedFactor?.id;
          return (
            <button
              key={factor.id}
              type="button"
              onClick={() => setSelectedId(factor.id)}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-[13px] font-medium transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-[#3563F6] text-white shadow-[0_4px_14px_rgba(53,99,246,0.35)]'
                  : 'text-[#CBD5E1] hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              {factor.title.replace(/\s*\(.*\)/, '')}
              <span
                className={`ml-1.5 font-mono text-[11px] tabular-nums ${
                  isActive ? 'text-[#E8E9FF]' : 'text-[#94A3B8]'
                }`}
              >
                {factor.spreadPctPts.toFixed(1)}pt
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Factor Spotlight */}
      {selectedFactor && (
        <div className="glass-panel p-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div>
                <h3 className="text-[15px] font-bold text-white">
                  {selectedFactor.title}
                </h3>
                <p className="text-xs text-[#94A3B8] mt-1">
                  {selectedFactor.subtitle} · Vertical marker indicates selection average (
                  {analytics.overallAttritionRate}%)
                </p>
              </div>

              <FactorBarChart
                buckets={selectedFactor.buckets}
                benchmarkRate={analytics.overallAttritionRate}
              />
            </div>

            <div className="lg:col-span-5 space-y-4 border-t lg:border-t-0 lg:border-l border-white/[0.08] pt-5 lg:pt-0 lg:pl-7">
              <div>
                <div className="text-xs font-semibold text-[#60A5FA]">
                  Observed Association Summary
                </div>
                <p className="mt-1.5 text-sm text-[#E2E8F0] leading-relaxed">
                  {selectedFactor.takeaway}
                </p>
              </div>

              {/* Clean Flat Glass Stat Split */}
              <div className="grid grid-cols-2 gap-4 pt-3 border-t border-white/[0.08]">
                <div className="rounded-xl bg-[#FB7185]/12 border border-[#FB7185]/20 p-3.5">
                  <div className="text-[11px] font-medium text-[#CBD5E1]">
                    Highest-Rate Cohort
                  </div>
                  <div className="mt-1 text-sm font-bold text-white">
                    {selectedFactor.highestRateBucket?.label ?? '—'}
                  </div>
                  <div className="font-mono text-xs font-semibold text-[#FB7185] tabular-nums mt-0.5">
                    {selectedFactor.highestRateBucket
                      ? `${selectedFactor.highestRateBucket.attritionRate.toFixed(1)}% attrition`
                      : '—'}
                  </div>
                </div>

                <div className="rounded-xl bg-[#2DD4BF]/12 border border-[#2DD4BF]/20 p-3.5">
                  <div className="text-[11px] font-medium text-[#CBD5E1]">
                    Lowest-Rate Cohort
                  </div>
                  <div className="mt-1 text-sm font-bold text-white">
                    {selectedFactor.lowestRateBucket?.label ?? '—'}
                  </div>
                  <div className="font-mono text-xs font-semibold text-[#2DD4BF] tabular-nums mt-0.5">
                    {selectedFactor.lowestRateBucket
                      ? `${selectedFactor.lowestRateBucket.attritionRate.toFixed(1)}% attrition`
                      : '—'}
                  </div>
                </div>
              </div>

              {selectedFactor.leaverAvg !== null && selectedFactor.stayerAvg !== null && (
                <div className="flex items-center justify-between rounded-xl bg-[#3563F6]/15 border border-[#60A5FA]/20 px-4 py-2.5 text-xs tabular-nums">
                  <span className="text-[#CBD5E1] font-medium">
                    Mean comparison (Leavers vs Stayers)
                  </span>
                  <span className="font-mono font-bold text-[#60A5FA]">
                    {selectedFactor.leaverAvg} {selectedFactor.unit} vs{' '}
                    {selectedFactor.stayerAvg} {selectedFactor.unit}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* All 7 Factors Matrix Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {analytics.factors.map((factor) => {
          const isSelected = factor.id === selectedFactor?.id;
          return (
            <button
              key={factor.id}
              type="button"
              onClick={() => setSelectedId(factor.id)}
              className={`text-left rounded-2xl border p-4 backdrop-blur-md transition-all duration-150 cursor-pointer ${
                isSelected
                  ? 'border-[#60A5FA]/50 bg-[#3563F6]/20 shadow-[0_8px_24px_rgba(53,99,246,0.20)]'
                  : 'border-white/[0.08] bg-[#161F3D]/65 hover:border-[#A78BFA]/40 hover:bg-[#1B264A]/80'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[13px] font-bold text-white">
                  {factor.title.replace(/\s*\(.*\)/, '')}
                </span>
                <span className="font-mono text-xs font-semibold text-[#A78BFA] tabular-nums shrink-0">
                  {factor.spreadPctPts.toFixed(1)} pt
                </span>
              </div>

              <div className="mt-3 space-y-1.5 text-xs tabular-nums">
                {factor.buckets.slice(0, 3).map((b) => (
                  <div key={b.label} className="flex items-center justify-between text-[#94A3B8]">
                    <span className="truncate pr-2">{b.label}</span>
                    <span className="font-mono font-semibold text-white">
                      {b.attritionRate.toFixed(1)}%
                    </span>
                  </div>
                ))}
                {factor.buckets.length > 3 && (
                  <div className="text-[11px] text-[#64748B] pt-0.5">
                    +{factor.buckets.length - 3} more cohorts · Click to inspect
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
