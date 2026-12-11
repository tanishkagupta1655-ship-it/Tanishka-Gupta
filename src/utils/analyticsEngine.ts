import {
  BusinessStory,
  DashboardAnalytics,
  EmployeeRecord,
  ExitReasonItem,
  FactorAnalysisItem,
  FactorBucket,
  FilterState,
  GroupMetric,
  HighPerformerSummary,
  MeasureItem,
  MonthlyExitPoint,
  RecommendationItem,
} from '../types/hr';

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function calcRate(exits: number, headcount: number): number {
  if (headcount <= 0) return 0;
  return round1((exits / headcount) * 100);
}

function calcMean(nums: number[]): number | null {
  if (!nums.length) return null;
  const sum = nums.reduce((acc, n) => acc + n, 0);
  return round1(sum / nums.length);
}

function computeGroupMetrics(
  records: EmployeeRecord[],
  keyFn: (r: EmployeeRecord) => string,
  sortMode: 'rate_desc' | 'natural_level' = 'rate_desc'
): GroupMetric[] {
  const map = new Map<string, EmployeeRecord[]>();
  for (const r of records) {
    const key = keyFn(r) || 'Unspecified';
    const arr = map.get(key);
    if (arr) arr.push(r);
    else map.set(key, [r]);
  }

  const list: GroupMetric[] = [];
  for (const [label, group] of map.entries()) {
    const headcount = group.length;
    const leavers = group.filter((r) => r.Attrition === 'Yes');
    const exits = leavers.length;
    const active = headcount - exits;
    const voluntaryExits = leavers.filter(
      (r) => r.Exit_Type.toLowerCase() === 'voluntary'
    ).length;
    const involuntaryExits = leavers.filter(
      (r) => r.Exit_Type.toLowerCase() === 'involuntary'
    ).length;
    const avgTenureLeavers = calcMean(leavers.map((r) => r.Tenure_Years));

    list.push({
      label,
      headcount,
      exits,
      active,
      attritionRate: calcRate(exits, headcount),
      voluntaryExits,
      involuntaryExits,
      avgTenureLeavers,
    });
  }

  if (sortMode === 'natural_level') {
    const order = ['L1 Entry', 'L2 Executive', 'L3 Manager', 'L4 Senior Manager'];
    list.sort((a, b) => {
      const ia = order.indexOf(a.label);
      const ib = order.indexOf(b.label);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return b.attritionRate - a.attritionRate;
    });
  } else {
    list.sort((a, b) => b.attritionRate - a.attritionRate || b.exits - a.exits);
  }

  return list;
}

function computeMonthlyTrends(records: EmployeeRecord[]): MonthlyExitPoint[] {
  const leavers = records.filter(
    (r) => r.Attrition === 'Yes' && /^\d{4}-\d{2}/.test(r.Exit_Date)
  );

  const map = new Map<string, { total: number; vol: number; invol: number }>();

  for (const r of leavers) {
    const key = r.Exit_Date.slice(0, 7); // YYYY-MM
    const curr = map.get(key) || { total: 0, vol: 0, invol: 0 };
    curr.total += 1;
    const exitType = r.Exit_Type.toLowerCase();
    if (exitType === 'voluntary') curr.vol += 1;
    else if (exitType === 'involuntary') curr.invol += 1;
    map.set(key, curr);
  }

  // Build continuous 12-month sequence if keys fall inside Apr 2025 - Mar 2026, or sort actual keys
  const keys = Array.from(map.keys()).sort();
  if (keys.length === 0) return [];

  const allInsideStandardWindow =
    keys[0] >= '2025-04' && keys[keys.length - 1] <= '2026-03';

  const orderedKeys = allInsideStandardWindow
    ? [
        '2025-04',
        '2025-05',
        '2025-06',
        '2025-07',
        '2025-08',
        '2025-09',
        '2025-10',
        '2025-11',
        '2025-12',
        '2026-01',
        '2026-02',
        '2026-03',
      ]
    : keys;

  return orderedKeys.map((monthKey) => {
    const [y, m] = monthKey.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, 1);
    const label = dt.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    const entry = map.get(monthKey) || { total: 0, vol: 0, invol: 0 };
    return {
      monthKey,
      label,
      totalExits: entry.total,
      voluntaryExits: entry.vol,
      involuntaryExits: entry.invol,
    };
  });
}

function computeExitReasons(leavers: EmployeeRecord[]): ExitReasonItem[] {
  const total = leavers.length;
  if (total === 0) return [];
  const counts = new Map<string, number>();
  for (const r of leavers) {
    const reason = r.Exit_Reason.trim() || 'Not specified';
    counts.set(reason, (counts.get(reason) || 0) + 1);
  }

  return Array.from(counts.entries())
    .map(([reason, count]) => ({
      reason,
      count,
      sharePct: round1((count / total) * 100),
    }))
    .sort((a, b) => b.count - a.count);
}

function buildFactorBuckets(
  records: EmployeeRecord[],
  bucketOrder: { label: string; match: (r: EmployeeRecord) => boolean }[]
): FactorBucket[] {
  return bucketOrder
    .map(({ label, match }) => {
      const subset = records.filter(match);
      const headcount = subset.length;
      const exits = subset.filter((r) => r.Attrition === 'Yes').length;
      return {
        label,
        headcount,
        exits,
        attritionRate: calcRate(exits, headcount),
      };
    })
    .filter((b) => b.headcount > 0);
}

function summarizeFactor(
  id: FactorAnalysisItem['id'],
  title: string,
  subtitle: string,
  records: EmployeeRecord[],
  buckets: FactorBucket[],
  numericValueFn: ((r: EmployeeRecord) => number) | null,
  unit: string,
  takeawayBuilder: (
    highest: FactorBucket | null,
    lowest: FactorBucket | null,
    spread: number,
    leaverAvg: number | null,
    stayerAvg: number | null
  ) => string
): FactorAnalysisItem {
  const nonEmpty = buckets.filter((b) => b.headcount > 0);
  const sorted = [...nonEmpty].sort((a, b) => b.attritionRate - a.attritionRate);
  const highestRateBucket = sorted[0] || null;
  const lowestRateBucket = sorted[sorted.length - 1] || null;
  const spreadPctPts =
    highestRateBucket && lowestRateBucket
      ? round1(highestRateBucket.attritionRate - lowestRateBucket.attritionRate)
      : 0;

  let leaverAvg: number | null = null;
  let stayerAvg: number | null = null;
  if (numericValueFn) {
    const leavers = records.filter((r) => r.Attrition === 'Yes');
    const stayers = records.filter((r) => r.Attrition === 'No');
    leaverAvg = calcMean(leavers.map(numericValueFn));
    stayerAvg = calcMean(stayers.map(numericValueFn));
  }

  return {
    id,
    title,
    subtitle,
    buckets: nonEmpty,
    highestRateBucket,
    lowestRateBucket,
    spreadPctPts,
    leaverAvg,
    stayerAvg,
    unit,
    takeaway: takeawayBuilder(
      highestRateBucket,
      lowestRateBucket,
      spreadPctPts,
      leaverAvg,
      stayerAvg
    ),
  };
}

function computeFactors(records: EmployeeRecord[]): FactorAnalysisItem[] {
  const overtimeBuckets = buildFactorBuckets(records, [
    { label: 'Overtime: Yes', match: (r) => r.Overtime === 'Yes' },
    { label: 'Overtime: No', match: (r) => r.Overtime === 'No' },
  ]);

  const overtimeFactor = summarizeFactor(
    'overtime',
    'Overtime Exposure',
    'Attrition rate by regular overtime status',
    records,
    overtimeBuckets,
    null,
    '',
    (hi, lo, spread) =>
      hi && lo && hi.label !== lo.label
        ? `${hi.label} is associated with ${hi.attritionRate}% attrition vs ${lo.attritionRate}% for ${lo.label} (${spread} pts gap).`
        : 'Insufficient variation across overtime segments in the current selection.'
  );

  const ratingScale = [1, 2, 3, 4, 5];

  const satisfactionBuckets = buildFactorBuckets(
    records,
    ratingScale.map((score) => ({
      label: `Score ${score}`,
      match: (r) => Math.round(r.Job_Satisfaction) === score,
    }))
  );

  const satisfactionFactor = summarizeFactor(
    'job_satisfaction',
    'Job Satisfaction (1–5)',
    'Attrition rate across self-reported satisfaction scores',
    records,
    satisfactionBuckets,
    (r) => r.Job_Satisfaction,
    '/ 5',
    (hi, lo, spread, lAvg, sAvg) =>
      hi && lo
        ? `Lowest-to-highest satisfaction span shows ${hi.attritionRate}% attrition at ${hi.label} vs ${lo.attritionRate}% at ${lo.label} (${spread} pts spread; leaver avg ${lAvg ?? '—'} vs stayer ${sAvg ?? '—'}).`
        : 'No satisfaction data in selection.'
  );

  const wlbBuckets = buildFactorBuckets(
    records,
    ratingScale.map((score) => ({
      label: `Score ${score}`,
      match: (r) => Math.round(r.Work_Life_Balance) === score,
    }))
  );

  const wlbFactor = summarizeFactor(
    'work_life_balance',
    'Work-Life Balance (1–5)',
    'Attrition rate across work-life balance ratings',
    records,
    wlbBuckets,
    (r) => r.Work_Life_Balance,
    '/ 5',
    (hi, lo, spread, lAvg, sAvg) =>
      hi && lo
        ? `Peak attrition is observed at ${hi.label} (${hi.attritionRate}%) compared to ${lo.label} (${lo.attritionRate}%, ${spread} pts gap; leaver avg ${lAvg ?? '—'} vs stayer ${sAvg ?? '—'}).`
        : 'No work-life balance data in selection.'
  );

  const managerBuckets = buildFactorBuckets(
    records,
    ratingScale.map((score) => ({
      label: `Rating ${score}`,
      match: (r) => Math.round(r.Manager_Rating) === score,
    }))
  );

  const managerFactor = summarizeFactor(
    'manager_rating',
    'Manager Rating (1–5)',
    'Attrition rate associated with manager effectiveness scores',
    records,
    managerBuckets,
    (r) => r.Manager_Rating,
    '/ 5',
    (hi, lo, spread, lAvg, sAvg) =>
      hi && lo
        ? `${hi.label} shows ${hi.attritionRate}% attrition vs ${lo.attritionRate}% at ${lo.label} (${spread} pts spread; leaver avg ${lAvg ?? '—'} vs stayer ${sAvg ?? '—'}).`
        : 'No manager rating data in selection.'
  );

  const ctcBuckets = buildFactorBuckets(records, [
    { label: '< ₹5L', match: (r) => r.Annual_CTC_Lakh < 5 },
    { label: '₹5L – ₹10L', match: (r) => r.Annual_CTC_Lakh >= 5 && r.Annual_CTC_Lakh < 10 },
    { label: '₹10L – ₹18L', match: (r) => r.Annual_CTC_Lakh >= 10 && r.Annual_CTC_Lakh < 18 },
    { label: '₹18L+', match: (r) => r.Annual_CTC_Lakh >= 18 },
  ]);

  const ctcFactor = summarizeFactor(
    'annual_ctc',
    'Annual CTC Band (INR Lakh)',
    'Attrition distribution across compensation tiers',
    records,
    ctcBuckets,
    (r) => r.Annual_CTC_Lakh,
    'L',
    (hi, lo, spread, lAvg, sAvg) =>
      hi && lo
        ? `${hi.label} band records the highest attrition (${hi.attritionRate}%) vs ${lo.label} (${lo.attritionRate}%, ${spread} pts spread; leaver avg ₹${lAvg ?? '—'}L vs stayer ₹${sAvg ?? '—'}L).`
        : 'No compensation data in selection.'
  );

  const tenureBuckets = buildFactorBuckets(records, [
    { label: '< 1 yr', match: (r) => r.Tenure_Years < 1 },
    { label: '1 – 2 yrs', match: (r) => r.Tenure_Years >= 1 && r.Tenure_Years < 2 },
    { label: '2 – 5 yrs', match: (r) => r.Tenure_Years >= 2 && r.Tenure_Years < 5 },
    { label: '5+ yrs', match: (r) => r.Tenure_Years >= 5 },
  ]);

  const tenureFactor = summarizeFactor(
    'tenure',
    'Employee Tenure',
    'Attrition rate across tenure cohorts',
    records,
    tenureBuckets,
    (r) => r.Tenure_Years,
    'yrs',
    (hi, lo, spread, lAvg, sAvg) =>
      hi && lo
        ? `Attrition is highest in the ${hi.label} cohort (${hi.attritionRate}%) vs ${lo.label} (${lo.attritionRate}%, ${spread} pts spread; leaver avg ${lAvg ?? '—'} yrs vs stayer ${sAvg ?? '—'} yrs).`
        : 'No tenure data in selection.'
  );

  const promoBuckets = buildFactorBuckets(records, [
    { label: '< 1 yr', match: (r) => r.Years_Since_Promotion < 1 },
    {
      label: '1 – 2 yrs',
      match: (r) => r.Years_Since_Promotion >= 1 && r.Years_Since_Promotion < 2,
    },
    {
      label: '2 – 4 yrs',
      match: (r) => r.Years_Since_Promotion >= 2 && r.Years_Since_Promotion < 4,
    },
    { label: '4+ yrs', match: (r) => r.Years_Since_Promotion >= 4 },
  ]);

  const promoFactor = summarizeFactor(
    'years_since_promotion',
    'Years Since Promotion',
    'Attrition rate by promotion wait interval',
    records,
    promoBuckets,
    (r) => r.Years_Since_Promotion,
    'yrs',
    (hi, lo, spread, lAvg, sAvg) =>
      hi && lo
        ? `The ${hi.label} interval exhibits ${hi.attritionRate}% attrition vs ${lo.attritionRate}% in ${lo.label} (${spread} pts spread; leaver avg ${lAvg ?? '—'} yrs vs stayer ${sAvg ?? '—'} yrs).`
        : 'No promotion interval data in selection.'
  );

  return [
    overtimeFactor,
    satisfactionFactor,
    wlbFactor,
    managerFactor,
    ctcFactor,
    tenureFactor,
    promoFactor,
  ];
}

function computeHighPerformers(records: EmployeeRecord[]): HighPerformerSummary {
  const highPerformers = records.filter(
    (r) => r.Performance_Rating === 4 || r.Performance_Rating === 5
  );
  const others = records.filter(
    (r) => r.Performance_Rating !== 4 && r.Performance_Rating !== 5
  );

  const hpLeavers = highPerformers.filter((r) => r.Attrition === 'Yes');
  const otherLeavers = others.filter((r) => r.Attrition === 'Yes');

  const r4 = highPerformers.filter((r) => r.Performance_Rating === 4);
  const r4Exits = r4.filter((r) => r.Attrition === 'Yes').length;

  const r5 = highPerformers.filter((r) => r.Performance_Rating === 5);
  const r5Exits = r5.filter((r) => r.Attrition === 'Yes').length;

  const voluntaryExits = hpLeavers.filter(
    (r) => r.Exit_Type.toLowerCase() === 'voluntary'
  ).length;
  const involuntaryExits = hpLeavers.filter(
    (r) => r.Exit_Type.toLowerCase() === 'involuntary'
  ).length;

  const deptBreakdown = computeGroupMetrics(highPerformers, (r) => r.Department);

  return {
    totalHighPerformers: highPerformers.length,
    shareOfWorkforcePct: calcRate(highPerformers.length, records.length),
    highPerformerExits: hpLeavers.length,
    highPerformerAttritionRate: calcRate(hpLeavers.length, highPerformers.length),
    otherPerformersHeadcount: others.length,
    otherPerformersExits: otherLeavers.length,
    otherPerformersAttritionRate: calcRate(otherLeavers.length, others.length),
    rating4Headcount: r4.length,
    rating4Exits: r4Exits,
    rating4Rate: calcRate(r4Exits, r4.length),
    rating5Headcount: r5.length,
    rating5Exits: r5Exits,
    rating5Rate: calcRate(r5Exits, r5.length),
    voluntaryExits,
    involuntaryExits,
    exitReasons: computeExitReasons(hpLeavers),
    topHotspotDept: deptBreakdown[0] || null,
  };
}

function buildBusinessStory(
  records: EmployeeRecord[],
  filters: FilterState,
  observationPeriod: string,
  overallAttritionRate: number,
  totalExits: number,
  voluntaryExits: number,
  involuntaryExits: number,
  voluntarySharePct: number,
  avgTenureLeavers: number | null,
  avgTenureStayers: number | null,
  deptMetrics: GroupMetric[],
  levelMetrics: GroupMetric[],
  locMetrics: GroupMetric[],
  peakMonth: MonthlyExitPoint | null,
  overallReasons: ExitReasonItem[],
  factors: FactorAnalysisItem[],
  highPerformers: HighPerformerSummary
): BusinessStory {
  const totalHeadcount = records.length;

  const associationNote =
    'Methodology note: All patterns below describe observed statistical associations in the selected records—not proven causal claims—and exclude age or gender from retention recommendations.';

  if (totalHeadcount === 0) {
    return {
      headline: 'No employee records match the selected filters.',
      contextHeadline: 'No active selection available',
      context:
        'Adjust or clear the Department, Job Level, or Location filters to restore the analytical narrative.',
      contextHighlights: [],
      insightHeadline: 'Insufficient records for pattern analysis',
      insight:
        'No records are available in the active slice to compute statistical associations.',
      insightHighlights: [],
      associationNote,
      recommendations: [],
      measures: [],
    };
  }

  const activeScopeParts: string[] = [];
  if (filters.department !== 'All') activeScopeParts.push(`${filters.department} department`);
  if (filters.jobLevel !== 'All') activeScopeParts.push(`${filters.jobLevel} level`);
  if (filters.location !== 'All') activeScopeParts.push(`${filters.location} location`);
  const scopeLabel =
    activeScopeParts.length > 0 ? activeScopeParts.join(' · ') : 'the organization';

  const topDept = deptMetrics[0];
  const topLevel = [...levelMetrics].sort(
    (a, b) => b.attritionRate - a.attritionRate || b.exits - a.exits
  )[0];
  const topLoc = locMetrics[0];
  const topOverallReason = overallReasons[0];
  const secondOverallReason = overallReasons[1];

  const rankedFactors = [...factors].sort((a, b) => b.spreadPctPts - a.spreadPctPts);
  const topFactor = rankedFactors[0];
  const secondFactor = rankedFactors[1];

  const overtimeFactor = factors.find((f) => f.id === 'overtime');
  const managerFactor = factors.find((f) => f.id === 'manager_rating');
  const ctcFactor = factors.find((f) => f.id === 'annual_ctc');
  const tenureFactor = factors.find((f) => f.id === 'tenure');
  const wlbFactor = factors.find((f) => f.id === 'work_life_balance');

  const empWord = totalHeadcount === 1 ? 'employee' : 'employees';

  // Headline Finding
  const headline =
    totalExits === 0
      ? `Zero attrition recorded across ${totalHeadcount.toLocaleString()} ${empWord} in ${scopeLabel}.`
      : `${overallAttritionRate}% attrition (${totalExits.toLocaleString()} of ${totalHeadcount.toLocaleString()} ${empWord}) in ${scopeLabel}, with ${voluntarySharePct}% voluntary exits${
          topDept && filters.department === 'All' && deptMetrics.length > 1
            ? ` and ${topDept.label} highest at ${topDept.attritionRate}%`
            : ''
        }.`;

  // Context
  const contextHeadline =
    totalExits === 0
      ? `Full retention across ${totalHeadcount.toLocaleString()} ${empWord} (${observationPeriod})`
      : `${voluntaryExits.toLocaleString()} voluntary and ${involuntaryExits.toLocaleString()} involuntary exits across ${totalHeadcount.toLocaleString()} ${empWord}`;

  const contextParts: string[] = [
    `During ${observationPeriod}, ${scopeLabel} recorded ${totalExits.toLocaleString()} ${
      totalExits === 1 ? 'departure' : 'departures'
    } across ${totalHeadcount.toLocaleString()} ${empWord} (${overallAttritionRate}% overall attrition rate).`,
  ];

  const contextHighlights: string[] = [
    `Workforce split: ${(totalHeadcount - totalExits).toLocaleString()} active employees vs ${totalExits.toLocaleString()} departed (${overallAttritionRate}% attrition).`,
  ];

  if (totalExits > 0) {
    contextParts.push(
      `Voluntary separations account for ${voluntarySharePct}% of turnover (${voluntaryExits} exits), compared to ${round1(
        100 - voluntarySharePct
      )}% involuntary (${involuntaryExits} exits).`
    );
    contextHighlights.push(
      `Exit mix: ${voluntaryExits.toLocaleString()} voluntary (${voluntarySharePct}%) · ${involuntaryExits.toLocaleString()} involuntary (${round1(
        100 - voluntarySharePct
      )}%).`
    );
    if (avgTenureLeavers !== null) {
      contextHighlights.push(
        `Tenure comparison: Leavers averaged ${avgTenureLeavers} yrs${
          avgTenureStayers !== null ? ` vs ${avgTenureStayers} yrs for active employees` : ''
        }.`
      );
    }
    if (peakMonth && peakMonth.totalExits > 0) {
      contextHighlights.push(
        `Peak exit month: ${peakMonth.label} with ${peakMonth.totalExits} departures (${peakMonth.voluntaryExits} voluntary).`
      );
    }
  }

  // Insight (strictly reporting observed associations, never proven causes)
  let insightHeadline = `No exit risk concentrations observed in ${scopeLabel}`;
  const insightParts: string[] = [];
  const insightHighlights: string[] = [];

  if (totalExits === 0) {
    insightParts.push(
      `Zero separations occurred in ${scopeLabel} during ${observationPeriod}, so no departure clusters or factor gaps appear in this slice.`
    );
  } else {
    insightHeadline = `${
      topDept && deptMetrics.length > 1 ? `${topDept.label} (${topDept.attritionRate}%)` : scopeLabel
    }${
      topFactor && topFactor.highestRateBucket
        ? ` and ${topFactor.title.replace(/\s*\(.*\)/, '').toLowerCase()} pressures show the strongest attrition associations`
        : ' shows concentrated voluntary turnover'
    }`;

    const hotspotSnippets: string[] = [];
    if (topDept && deptMetrics.length > 1) {
      hotspotSnippets.push(`${topDept.label} (${topDept.attritionRate}%, ${topDept.exits}/${topDept.headcount})`);
    }
    if (topLevel && levelMetrics.length > 1) {
      hotspotSnippets.push(`${topLevel.label} (${topLevel.attritionRate}%, ${topLevel.exits}/${topLevel.headcount})`);
    }
    if (topLoc && locMetrics.length > 1) {
      hotspotSnippets.push(`${topLoc.label} (${topLoc.attritionRate}%, ${topLoc.exits}/${topLoc.headcount})`);
    }

    if (hotspotSnippets.length > 0) {
      insightParts.push(
        `Departures are unevenly distributed, concentrating in ${hotspotSnippets.join(', ')}.`
      );
      insightHighlights.push(`Segment hotspots: ${hotspotSnippets.join(' · ')}.`);
    }

    if (topFactor && topFactor.highestRateBucket && topFactor.lowestRateBucket) {
      insightParts.push(
        `In workplace factor analysis, ${topFactor.title} shows the widest observed association (${topFactor.spreadPctPts} percentage-point gap: ${topFactor.highestRateBucket.label} at ${topFactor.highestRateBucket.attritionRate}% vs ${topFactor.lowestRateBucket.label} at ${topFactor.lowestRateBucket.attritionRate}%), indicating co-occurring risk rather than a single proven cause.`
      );
      insightHighlights.push(
        `Primary factor association: ${topFactor.title} spans ${topFactor.spreadPctPts} pts (${topFactor.highestRateBucket.label} ${topFactor.highestRateBucket.attritionRate}% vs ${topFactor.lowestRateBucket.label} ${topFactor.lowestRateBucket.attritionRate}%)${
          secondFactor && secondFactor.highestRateBucket && secondFactor.lowestRateBucket
            ? `; ${secondFactor.title} spans ${secondFactor.spreadPctPts} pts`
            : ''
        }.`
      );
    }

    if (topOverallReason) {
      insightHighlights.push(
        `Top exit reasons: "${topOverallReason.reason}" (${topOverallReason.sharePct}%)${
          secondOverallReason
            ? ` and "${secondOverallReason.reason}" (${secondOverallReason.sharePct}%)`
            : ''
        }.`
      );
    }

    if (highPerformers.totalHighPerformers > 0) {
      insightHighlights.push(
        `High performers (Rating 4–5): ${highPerformers.highPerformerExits} of ${highPerformers.totalHighPerformers} exited (${highPerformers.highPerformerAttritionRate}%)${
          highPerformers.exitReasons[0]
            ? `, led by "${highPerformers.exitReasons[0].reason}" (${highPerformers.exitReasons[0].sharePct}%)`
            : ''
        }.`
      );
    }
  }

  // Three Practical HR Recommendations + Measurable KPIs
  const recommendations: RecommendationItem[] = [];
  const otYes = overtimeFactor?.buckets.find((b) => b.label === 'Overtime: Yes');
  const otNo = overtimeFactor?.buckets.find((b) => b.label === 'Overtime: No');
  const hasStrongOvertimeSignal =
    otYes && otNo && otYes.attritionRate > otNo.attritionRate + 2;

  const lowMgrBucket = managerFactor?.buckets.find(
    (b) => b.label === 'Rating 1' || b.label === 'Rating 2'
  );
  const highMgrBucket = managerFactor?.buckets.find((b) => b.label === 'Rating 5');
  const hasManagerSignal =
    managerFactor && managerFactor.spreadPctPts >= 5 && lowMgrBucket;

  const earlyTenureBucket = tenureFactor?.buckets.find((b) => b.label === '< 1 yr');
  const lowCtcBucket = ctcFactor?.buckets.find((b) => b.label === '< ₹5L');
  const hpTopReason =
    highPerformers.exitReasons[0]?.reason || topOverallReason?.reason || 'Career growth';

  if (totalExits === 0) {
    recommendations.push(
      {
        priority: 'Action 1 · Sustain (0–30 Days)',
        title: 'Document Effective Team Practices & Workload Norms',
        targetGroup: scopeLabel,
        rationale: `Zero exits occurred across ${totalHeadcount.toLocaleString()} ${empWord}, providing a benchmark cohort for retention practices.`,
        actionSteps:
          'Capture scheduling, workload distribution, and shift handoff routines used in this group to replicate across higher-attrition teams.',
        measurableKpi: 'KPI: Monthly voluntary attrition rate · Target: Sustain ≤ 5% annualized.',
      },
      {
        priority: 'Action 2 · Preventative (30–60 Days)',
        title: 'Maintain Quarterly Stay Conversations & Manager Check-Ins',
        targetGroup: `Managers & early-tenure staff in ${scopeLabel}`,
        rationale: `Proactive manager dialogue sustains engagement before overtime or role-clarity friction builds up.`,
        actionSteps:
          'Keep bi-weekly 1:1 check-ins and quarterly anonymous team pulse checks active to catch early workload or growth signals.',
        measurableKpi: 'KPI: Job Satisfaction & Manager Rating avg · Target: Maintain ≥ 4.0 / 5.0.',
      },
      {
        priority: 'Action 3 · Growth (60–90 Days)',
        title: 'Protect High-Performer Career Visibility & Skill Progression',
        targetGroup: `Rating 4–5 contributors (n=${highPerformers.totalHighPerformers})`,
        rationale: `Maintaining clear internal growth pathways prevents future voluntary poaching among strong performers.`,
        actionSteps:
          'Review upcoming promotion eligibility, cross-functional stretch projects, and market-aligned compensation bands annually.',
        measurableKpi: 'KPI: Rating 4–5 retention rate · Target: Maintain ≥ 92% annual retention.',
      }
    );
  } else {
    // Rec 1: Workload / Overtime or Hotspot Team Sprint
    if (hasStrongOvertimeSignal && otYes && otNo) {
      recommendations.push({
        priority: 'Action 1 · Immediate (0–30 Days)',
        title: 'Rebalance Overtime & Shift Capacity in Hotspot Teams',
        targetGroup: `${topDept ? `${topDept.label} · ` : ''}${
          topLevel ? topLevel.label : 'Overtime-exposed roles'
        }`,
        rationale: `Overtime logging is associated with ${otYes.attritionRate}% attrition vs ${otNo.attritionRate}% without overtime (${round1(
          otYes.attritionRate - otNo.attritionRate
        )} pts higher), alongside elevated exits in "${
          wlbFactor?.highestRateBucket?.label || 'low work-life balance'
        }" cohorts.`,
        actionSteps:
          'Audit overtime hours by team, rebalance queue/account coverage or deploy surge staffing during peak weeks, and enforce compensatory recovery time off.',
        measurableKpi:
          'KPI: Overtime headcount share & WLB-cited exits · Target: Cut sustained overtime by 25% in 60 days.',
      });
    } else {
      recommendations.push({
        priority: 'Action 1 · Immediate (0–30 Days)',
        title: `Run Targeted Retention Reviews in ${topDept ? topDept.label : 'High-Exit Teams'}`,
        targetGroup: `${topDept ? topDept.label : scopeLabel} (${
          topLevel ? topLevel.label : 'Priority bands'
        })`,
        rationale: `${
          topDept
            ? `${topDept.label} records ${topDept.attritionRate}% attrition (${topDept.exits}/${topDept.headcount})`
            : `Selection attrition is ${overallAttritionRate}%`
        }, highest at ${topLevel ? `${topLevel.label} (${topLevel.attritionRate}%)` : 'entry-to-mid levels'}.`,
        actionSteps:
          'Conduct confidential stay interviews across high-exit teams and locations to resolve workflow friction, shift predictability, and role bottlenecks.',
        measurableKpi:
          'KPI: Hotspot department voluntary attrition · Target: Reduce by 4+ pts within two quarters.',
      });
    }

    // Rec 2: Manager Capability & Early-Tenure Support
    if (hasManagerSignal && lowMgrBucket && highMgrBucket) {
      recommendations.push({
        priority: 'Action 2 · Short-Term (30–60 Days)',
        title: 'Deploy Manager Coaching & Structured 30-60-90 Onboarding',
        targetGroup: `Teams with Manager Rating ≤ 2 (${lowMgrBucket.attritionRate}% attrition)`,
        rationale: `Lower manager ratings co-occur with ${lowMgrBucket.attritionRate}% attrition vs ${highMgrBucket.attritionRate}% for Rating 5 managers, while ${
          earlyTenureBucket
            ? `${earlyTenureBucket.label} staff exit at ${earlyTenureBucket.attritionRate}%`
            : `leavers average ${avgTenureLeavers ?? '—'} yrs tenure`
        }.`,
        actionSteps:
          'Launch practical coaching on feedback, workload planning, and 30-60-90 day onboarding check-ins, tracked via team-level upward pulse surveys.',
        measurableKpi:
          'KPI: Avg Manager Rating & early-tenure (<1 yr) exits · Target: Lift ≤ 2 teams by +0.5 pts.',
      });
    } else {
      recommendations.push({
        priority: 'Action 2 · Short-Term (30–60 Days)',
        title: 'Strengthen First-Year Onboarding & Manager Check-In Cadence',
        targetGroup: `${
          earlyTenureBucket ? `${earlyTenureBucket.label} tenure cohort` : 'Early-tenure staff'
        }`,
        rationale: `Departing staff average ${avgTenureLeavers ?? '—'} yrs tenure${
          earlyTenureBucket
            ? `, with <1 yr employees showing ${earlyTenureBucket.attritionRate}% attrition`
            : ''
        }.`,
        actionSteps:
          'Standardize peer buddy pairing, clear 30-60-90 day role milestones, and structured manager check-ins during the first year.',
        measurableKpi:
          'KPI: First-year attrition rate & avg leaver tenure · Target: Reduce <1 yr attrition by 5 pts.',
      });
    }

    // Rec 3: High Performer Pay & Career Progression
    recommendations.push({
      priority: 'Action 3 · Medium-Term (60–90 Days)',
      title: 'Benchmark Pay Bands & Clarify Progression for Strong Performers',
      targetGroup: `Rating 4–5 Performers (${highPerformers.highPerformerAttritionRate}% attrition) & ${
        lowCtcBucket ? `${lowCtcBucket.label} band` : 'entry-to-mid tiers'
      }`,
      rationale: `${highPerformers.highPerformerExits} high performers exited (${highPerformers.highPerformerAttritionRate}% rate), most often citing "${hpTopReason}" alongside promotion-wait gaps.`,
      actionSteps:
        'Benchmark entry-to-mid CTC ranges against market medians, publish transparent 12–18 month promotion criteria, and prioritize internal mobility before external hiring.',
      measurableKpi:
        'KPI: High-performer attrition & pay/growth exit share · Target: Bring Rating 4–5 attrition below 15%.',
    });
  }

  const otHeadcountPct = round1(((otYes?.headcount || 0) / totalHeadcount) * 100);
  const mgrLeaverAvg = factors.find((f) => f.id === 'manager_rating')?.leaverAvg;
  const mgrStayerAvg = factors.find((f) => f.id === 'manager_rating')?.stayerAvg;

  // Measurable KPIs for evaluating the recommended actions
  const measures: MeasureItem[] = [
    {
      metric: 'Voluntary Attrition Rate (Overall & Hotspot Dept)',
      linkedAction: 'Action 1 · Capacity & Stay Reviews',
      currentBaseline: `${round1((voluntaryExits / totalHeadcount) * 100)}% overall (${voluntaryExits} exits)`,
      targetDirection:
        totalExits === 0 ? 'Sustain below 5% annualized' : 'Reduce by 3–5 percentage points over 2 quarters',
      cadence: 'Monthly HR review',
    },
    {
      metric: 'Overtime Incidence in High-Attrition Teams',
      linkedAction: 'Action 1 · Overtime Rebalancing',
      currentBaseline: `${otHeadcountPct}% logging overtime (${otYes?.attritionRate ?? 0}% attrition)`,
      targetDirection: 'Reduce sustained overtime exposure by 25%',
      cadence: 'Bi-weekly ops check',
    },
    {
      metric: 'Manager Rating & First-Year (<1 yr) Attrition',
      linkedAction: 'Action 2 · Coaching & Onboarding',
      currentBaseline: `Mgr ${mgrLeaverAvg ?? '—'} (leavers) vs ${mgrStayerAvg ?? '—'} (stayers)`,
      targetDirection: 'Lift low-rated team scores by +0.5 pts; cut <1 yr exits by 5 pts',
      cadence: 'Quarterly pulse survey',
    },
    {
      metric: 'High Performer (Rating 4–5) Attrition Rate',
      linkedAction: 'Action 3 · Pay & Career Pathways',
      currentBaseline: `${highPerformers.highPerformerAttritionRate}% (${highPerformers.highPerformerExits}/${highPerformers.totalHighPerformers})`,
      targetDirection:
        highPerformers.highPerformerAttritionRate <= 10
          ? 'Maintain below 10%'
          : 'Reduce below 15% over 2 quarters',
      cadence: 'Quarterly talent review',
    },
  ];

  return {
    headline,
    contextHeadline,
    context: contextParts.join(' '),
    contextHighlights,
    insightHeadline,
    insight: insightParts.join(' '),
    insightHighlights,
    associationNote,
    recommendations,
    measures,
  };
}

export function computeDashboardAnalytics(
  records: EmployeeRecord[],
  filters: FilterState,
  observationPeriod = '1 April 2025 – 31 March 2026'
): DashboardAnalytics {
  const totalHeadcount = records.length;
  const leavers = records.filter((r) => r.Attrition === 'Yes');
  const stayers = records.filter((r) => r.Attrition === 'No');

  const totalExits = leavers.length;
  const activeEmployees = totalHeadcount - totalExits;
  const overallAttritionRate = calcRate(totalExits, totalHeadcount);
  const avgTenureLeavers = calcMean(leavers.map((r) => r.Tenure_Years));
  const avgTenureStayers = calcMean(stayers.map((r) => r.Tenure_Years));

  const voluntaryExits = leavers.filter(
    (r) => r.Exit_Type.toLowerCase() === 'voluntary'
  ).length;
  const involuntaryExits = leavers.filter(
    (r) => r.Exit_Type.toLowerCase() === 'involuntary'
  ).length;
  const unspecifiedExits = Math.max(0, totalExits - voluntaryExits - involuntaryExits);

  const voluntarySharePct = totalExits > 0 ? round1((voluntaryExits / totalExits) * 100) : 0;
  const involuntarySharePct =
    totalExits > 0 ? round1((involuntaryExits / totalExits) * 100) : 0;

  const departmentMetrics = computeGroupMetrics(records, (r) => r.Department, 'rate_desc');
  const jobLevelMetrics = computeGroupMetrics(records, (r) => r.Job_Level, 'natural_level');
  const locationMetrics = computeGroupMetrics(records, (r) => r.Location, 'rate_desc');
  const monthlyTrends = computeMonthlyTrends(records);
  const peakExitMonth =
    monthlyTrends.length > 0
      ? [...monthlyTrends].sort((a, b) => b.totalExits - a.totalExits)[0]
      : null;

  const overallExitReasons = computeExitReasons(leavers);
  const factors = computeFactors(records);
  const highPerformers = computeHighPerformers(records);

  const story = buildBusinessStory(
    records,
    filters,
    observationPeriod,
    overallAttritionRate,
    totalExits,
    voluntaryExits,
    involuntaryExits,
    voluntarySharePct,
    avgTenureLeavers,
    avgTenureStayers,
    departmentMetrics,
    jobLevelMetrics,
    locationMetrics,
    peakExitMonth,
    overallExitReasons,
    factors,
    highPerformers
  );

  return {
    totalHeadcount,
    totalExits,
    activeEmployees,
    overallAttritionRate,
    avgTenureLeavers,
    avgTenureStayers,
    voluntaryExits,
    involuntaryExits,
    unspecifiedExits,
    voluntarySharePct,
    involuntarySharePct,
    departmentMetrics,
    jobLevelMetrics,
    locationMetrics,
    monthlyTrends,
    peakExitMonth,
    overallExitReasons,
    factors,
    highPerformers,
    story,
  };
}
