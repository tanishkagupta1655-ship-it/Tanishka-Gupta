import React from 'react';
import { DashboardAnalytics } from '../types/hr';
import {
  ExitTypeDonutChart,
  HorizontalRateChart,
  LocationLollipopChart,
  MonthlyTrendAreaChart,
  VerticalColumnChart,
} from './Charts';

interface AttritionAnalysisSectionProps {
  analytics: DashboardAnalytics;
}

export const AttritionAnalysisSection: React.FC<AttritionAnalysisSectionProps> = ({
  analytics,
}) => {
  const topDept = analytics.departmentMetrics[0];
  const topLevel = [...analytics.jobLevelMetrics].sort(
    (a, b) => b.attritionRate - a.attritionRate
  )[0];
  const topLoc = analytics.locationMetrics[0];

  return (
    <section
      id="attrition-analysis"
      aria-labelledby="attrition-heading"
      className="scroll-mt-24 space-y-5"
    >
      <div>
        <h2
          id="attrition-heading"
          className="text-lg sm:text-[19px] font-bold tracking-[-0.015em] text-white"
        >
          Attrition Analysis
        </h2>
        <p className="text-[13px] text-[#94A3B8]">
          Where exits concentrate across departments, seniority levels, office locations, exit types, and calendar months.
        </p>
      </div>

      {/* Row 1: Department + Job Level */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-panel glass-panel-interactive p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="text-[15px] font-bold text-white">
                  Department-Wise Attrition Rate
                </h3>
                <p className="text-xs text-[#94A3B8] mt-1">
                  {topDept
                    ? `${topDept.label} leads at ${topDept.attritionRate.toFixed(1)}% (${topDept.exits} of ${topDept.headcount} employees)`
                    : 'No department breakdown available'}
                </p>
              </div>
              {topDept && (
                <span className="font-mono text-xs font-semibold text-[#60A5FA] tabular-nums shrink-0">
                  Top: {topDept.attritionRate.toFixed(1)}%
                </span>
              )}
            </div>
            <HorizontalRateChart
              data={analytics.departmentMetrics}
              benchmarkRate={analytics.overallAttritionRate}
            />
          </div>
        </div>

        <div className="glass-panel glass-panel-interactive p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="text-[15px] font-bold text-white">
                  Job-Level Attrition Rate
                </h3>
                <p className="text-xs text-[#94A3B8] mt-1">
                  {topLevel
                    ? `${topLevel.label} shows the highest turnover at ${topLevel.attritionRate.toFixed(1)}% (${topLevel.exits}/${topLevel.headcount})`
                    : 'No job level breakdown available'}
                </p>
              </div>
              {topLevel && (
                <span className="font-mono text-xs font-semibold text-[#A78BFA] tabular-nums shrink-0">
                  Peak: {topLevel.label.split(' ')[0]}
                </span>
              )}
            </div>
            <VerticalColumnChart
              data={analytics.jobLevelMetrics}
              benchmarkRate={analytics.overallAttritionRate}
            />
          </div>
        </div>
      </div>

      {/* Row 2: Location + Voluntary vs Involuntary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-panel glass-panel-interactive p-6">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h3 className="text-[15px] font-bold text-white">
                Location-Wise Attrition Rate
              </h3>
              <p className="text-xs text-[#94A3B8] mt-1">
                {topLoc
                  ? `${topLoc.label} records the highest location attrition at ${topLoc.attritionRate.toFixed(1)}% (${topLoc.exits} exits)`
                  : 'No location breakdown available'}
              </p>
            </div>
            {topLoc && (
              <span className="font-mono text-xs font-semibold text-[#2DD4BF] tabular-nums shrink-0">
                {topLoc.label}
              </span>
            )}
          </div>
          <LocationLollipopChart
            data={analytics.locationMetrics}
            benchmarkRate={analytics.overallAttritionRate}
          />
        </div>

        <div className="glass-panel glass-panel-interactive p-6">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h3 className="text-[15px] font-bold text-white">
                Voluntary vs Involuntary Exits
              </h3>
              <p className="text-xs text-[#94A3B8] mt-1">
                {analytics.totalExits > 0
                  ? `${analytics.voluntarySharePct.toFixed(1)}% of all departures are voluntary (${analytics.voluntaryExits} of ${analytics.totalExits})`
                  : 'No exits recorded in selection'}
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-[#60A5FA] tabular-nums shrink-0">
              {analytics.voluntarySharePct.toFixed(1)}% Vol
            </span>
          </div>
          <ExitTypeDonutChart
            voluntary={analytics.voluntaryExits}
            involuntary={analytics.involuntaryExits}
            unspecified={analytics.unspecifiedExits}
            totalExits={analytics.totalExits}
          />
        </div>
      </div>

      {/* Row 3: Monthly Exit Trends */}
      <div className="glass-panel glass-panel-interactive p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <div>
            <h3 className="text-[15px] font-bold text-white">
              Monthly Employee Exit Trends
            </h3>
            <p className="text-xs text-[#94A3B8] mt-1">
              {analytics.peakExitMonth && analytics.peakExitMonth.totalExits > 0
                ? `Exit volume peaked in ${analytics.peakExitMonth.label} with ${analytics.peakExitMonth.totalExits} exits (${analytics.peakExitMonth.voluntaryExits} voluntary)`
                : 'Chronological separation trajectory across the observation period'}
            </p>
          </div>
          <span className="text-xs text-[#94A3B8] tabular-nums">
            Hover data points for monthly voluntary / involuntary split
          </span>
        </div>
        <MonthlyTrendAreaChart data={analytics.monthlyTrends} />
      </div>
    </section>
  );
};
