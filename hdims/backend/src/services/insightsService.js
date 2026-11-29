const prisma = require('../utils/prisma');

const MONTH_INDEX = {
  January: 1,
  February: 2,
  March: 3,
  April: 4,
  May: 5,
  June: 6,
  July: 7,
  August: 8,
  September: 9,
  October: 10,
  November: 11,
  December: 12,
};

const getPeriodOrder = (report) => {
  const m = MONTH_INDEX[report.reportingMonth] || 0;
  return (report.reportingYear || 2024) * 12 + m;
};

const pctChange = (prev, curr) => {
  if (!prev || prev === 0) return null;
  return Math.round(((curr - prev) / prev) * 100);
};

// Enforce strict RBAC scoping on every DB query
const buildScopeWhere = (user) => {
  if (user.role === 'HOSPITAL_STAFF') {
    return user.hospitalId ? { hospitalId: user.hospitalId } : { hospitalId: '__NONE__' };
  }
  if (user.role === 'DISTRICT_OFFICER') {
    return user.districtId ? { hospital: { districtId: user.districtId } } : {};
  }
  return {}; // SUPER_ADMIN
};

const getScopeLabel = (user) => {
  if (user.role === 'HOSPITAL_STAFF') {
    return `Authorized Scope: ${user.hospital?.name || 'Assigned Hospital'}`;
  }
  if (user.role === 'DISTRICT_OFFICER') {
    return `Authorized Scope: ${user.district?.name || 'Assigned District'}`;
  }
  return 'Authorized Scope: All Districts (State / UT Super Admin)';
};

/**
 * Generates plain-English actionable insights from real PostgreSQL reports.
 */
const generateInsights = async (user) => {
  const where = buildScopeWhere(user);

  const reports = await prisma.healthReport.findMany({
    where,
    include: {
      hospital: {
        include: { district: true },
      },
    },
  });

  if (!reports || reports.length === 0) {
    return {
      insights: [
        {
          id: 'no-data',
          category: 'SYSTEM',
          severity: 'info',
          title: 'Awaiting Performance Data',
          message: 'No healthcare reports have been filed in your authorized scope yet. Submit a monthly report to unlock automated insights.',
          metricDelta: 'N/A',
        },
      ],
      scopeLabel: getScopeLabel(user),
    };
  }

  // Group reports by hospital and sort chronologically (oldest -> newest)
  const byHospital = {};
  for (const r of reports) {
    if (!byHospital[r.hospitalId]) byHospital[r.hospitalId] = [];
    byHospital[r.hospitalId].push(r);
  }
  for (const hId of Object.keys(byHospital)) {
    byHospital[hId].sort((a, b) => getPeriodOrder(a) - getPeriodOrder(b));
  }

  const insights = [];

  // Per-hospital chronological analysis
  for (const hReports of Object.values(byHospital)) {
    const latest = hReports[hReports.length - 1];
    const prev = hReports.length >= 2 ? hReports[hReports.length - 2] : null;
    const hName = latest.hospital?.name || 'Facility';
    const dName = latest.hospital?.district?.name || 'Delhi';

    // 1. OPD Attendance Decrease or Patient Load Surge
    if (prev) {
      const opdPct = pctChange(prev.opdPatients, latest.opdPatients);
      if (opdPct !== null && opdPct <= -15) {
        insights.push({
          id: `opd-drop-${latest.hospitalId}`,
          category: 'OPD_DROP',
          severity: 'warning',
          title: `OPD Decline at ${hName}`,
          message: `OPD visits have decreased by ${Math.abs(opdPct)}% (${prev.opdPatients.toLocaleString()} → ${latest.opdPatients.toLocaleString()}) compared to ${prev.reportingMonth}. Please review patient attendance and service availability.`,
          metricDelta: `${opdPct}%`,
          hospitalName: hName,
          districtName: dName,
        });
      } else if (opdPct !== null && opdPct >= 10) {
        insights.push({
          id: `opd-surge-${latest.hospitalId}`,
          category: 'PATIENT_LOAD',
          severity: opdPct >= 25 ? 'warning' : 'info',
          title: `Increasing Patient Load: ${hName}`,
          message: `OPD patient load rose by ${opdPct}% (${prev.opdPatients.toLocaleString()} → ${latest.opdPatients.toLocaleString()}) from ${prev.reportingMonth} to ${latest.reportingMonth}. Consider scaling outpatient doctors and triage counters.`,
          metricDelta: `+${opdPct}%`,
          hospitalName: hName,
          districtName: dName,
        });
      }

      // 2. Unusual Department / Clinical Performance Changes
      const emergPct = pctChange(prev.emergencyCases, latest.emergencyCases);
      if (emergPct !== null && emergPct >= 20) {
        insights.push({
          id: `emerg-spike-${latest.hospitalId}`,
          category: 'DEPARTMENT_CHANGE',
          severity: 'critical',
          title: `Emergency Department Surge (${hName})`,
          message: `Emergency cases spiked by ${emergPct}% (${prev.emergencyCases.toLocaleString()} → ${latest.emergencyCases.toLocaleString()}) in ${latest.reportingMonth}. Audit emergency ward readiness and trauma staffing.`,
          metricDelta: `+${emergPct}%`,
          hospitalName: hName,
          districtName: dName,
        });
      }

      const delivPct = pctChange(prev.institutionalDeliveries, latest.institutionalDeliveries);
      if (delivPct !== null && delivPct <= -12) {
        insights.push({
          id: `mch-drop-${latest.hospitalId}`,
          category: 'DEPARTMENT_CHANGE',
          severity: 'warning',
          title: `MCH Delivery Drop (${hName})`,
          message: `Institutional deliveries dropped by ${Math.abs(delivPct)}% (${prev.institutionalDeliveries} → ${latest.institutionalDeliveries}) in ${latest.reportingMonth}. Review maternity ward referrals.`,
          metricDelta: `${delivPct}%`,
          hospitalName: hName,
          districtName: dName,
        });
      }

      // 3. Government Schemes Declining Beneficiary Coverage
      const schemePct = pctChange(prev.beneficiariesTreated, latest.beneficiariesTreated);
      if (schemePct !== null && schemePct <= -10) {
        insights.push({
          id: `scheme-drop-${latest.hospitalId}`,
          category: 'SCHEME_DECLINE',
          severity: 'warning',
          title: `Declining Scheme Coverage (${hName})`,
          message: `Government scheme beneficiaries treated fell by ${Math.abs(schemePct)}% (${prev.beneficiariesTreated.toLocaleString()} → ${latest.beneficiariesTreated.toLocaleString()}), with ${latest.pendingApplications} applications still pending.`,
          metricDelta: `${schemePct}%`,
          hospitalName: hName,
          districtName: dName,
        });
      }
    }

    // 4. Insufficient Available Beds (latest report)
    if (latest.totalBeds > 0) {
      const occupancyPct = Math.round((latest.occupiedBeds / latest.totalBeds) * 100);
      if (occupancyPct >= 85) {
        insights.push({
          id: `low-beds-${latest.hospitalId}`,
          category: 'BED_SHORTAGE',
          severity: 'critical',
          title: `Insufficient Available Beds: ${hName}`,
          message: `Only ${latest.availableBeds} of ${latest.totalBeds} beds remain available (${occupancyPct}% occupancy) in ${dName}. Prepare surge capacity or inter-facility referrals.`,
          metricDelta: `${latest.availableBeds} left`,
          hospitalName: hName,
          districtName: dName,
        });
      }
    }
  }

  // 5. District-level Low Vaccination Coverage (when multiple districts or facilities exist)
  const districtVaccines = {};
  for (const hReports of Object.values(byHospital)) {
    const latest = hReports[hReports.length - 1];
    const dName = latest.hospital?.district?.name || 'Unknown';
    if (!districtVaccines[dName]) {
      districtVaccines[dName] = { total: 0, facilities: 0 };
    }
    districtVaccines[dName].total += latest.immunizations || 0;
    districtVaccines[dName].facilities += 1;
  }

  const districtEntries = Object.entries(districtVaccines);
  if (districtEntries.length > 1) {
    const avgPerDistrict =
      districtEntries.reduce((acc, [, v]) => acc + v.total, 0) / districtEntries.length;

    for (const [dName, stats] of districtEntries) {
      if (stats.total < avgPerDistrict * 0.55 || stats.total < 500) {
        insights.push({
          id: `low-vax-${dName}`,
          category: 'LOW_VACCINATION',
          severity: 'warning',
          title: `Low Vaccination Coverage: ${dName}`,
          message: `${dName} recorded ${stats.total.toLocaleString()} child immunizations in the latest cycle, well below the active regional average (${Math.round(avgPerDistrict).toLocaleString()}). Schedule targeted immunization outreach.`,
          metricDelta: `${stats.total} doses`,
          districtName: dName,
        });
      }
    }
  }

  // 6. Pending & Rejected Report Workflow Insights
  const pendingCount = reports.filter((r) => ['SUBMITTED', 'UNDER_REVIEW'].includes(r.status)).length;
  const rejectedCount = reports.filter((r) => r.status === 'REJECTED').length;

  if (pendingCount > 0) {
    insights.push({
      id: 'pending-workflow',
      category: 'WORKFLOW',
      severity: 'info',
      title: `${pendingCount} Report${pendingCount > 1 ? 's' : ''} Pending Review`,
      message: `${pendingCount} submitted monthly report${pendingCount > 1 ? 's are' : ' is'} awaiting district verification and sign-off.`,
      metricDelta: `${pendingCount} pending`,
    });
  }

  if (rejectedCount > 0) {
    insights.push({
      id: 'rejected-workflow',
      category: 'WORKFLOW',
      severity: 'critical',
      title: `${rejectedCount} Correction Request${rejectedCount > 1 ? 's' : ''} Open`,
      message: `${rejectedCount} report${rejectedCount > 1 ? 's were' : ' was'} returned with officer remarks and require facility correction and resubmission.`,
      metricDelta: `${rejectedCount} rejected`,
    });
  }

  // Sort critical first, then warning, then info, then positive
  const severityRank = { critical: 0, warning: 1, info: 2, positive: 3 };
  insights.sort((a, b) => (severityRank[a.severity] ?? 9) - (severityRank[b.severity] ?? 9));

  return {
    insights,
    scopeLabel: getScopeLabel(user),
  };
};

/**
 * Answers natural language questions strictly from authorized PostgreSQL data.
 */
const answerAiQuestion = async (user, rawQuestion) => {
  const question = (rawQuestion || '').trim();
  const q = question.toLowerCase();
  const scopeLabel = getScopeLabel(user);
  const where = buildScopeWhere(user);

  if (!question) {
    return {
      answer: 'Please enter a healthcare data question to query your authorized HDIMS registry.',
      dataPoints: [],
      scopeLabel,
      suggestedFollowUps: [
        'Which district has the highest OPD?',
        'Which hospitals have pending reports?',
        'Show vaccination trends for the last three months.',
        'Which hospitals have low bed availability?',
      ],
    };
  }

  const reports = await prisma.healthReport.findMany({
    where,
    include: {
      hospital: { include: { district: true } },
    },
  });

  // 1. Vaccination / Immunization trends (last 3 months)
  if (q.includes('vaccin') || q.includes('immuniz') || q.includes('three month') || q.includes('3 month')) {
    const byPeriod = {};
    for (const r of reports) {
      const key = `${r.reportingMonth} ${r.reportingYear}`;
      if (!byPeriod[key]) {
        byPeriod[key] = {
          period: key,
          order: getPeriodOrder(r),
          immunizations: 0,
          reportCount: 0,
        };
      }
      byPeriod[key].immunizations += r.immunizations || 0;
      byPeriod[key].reportCount += 1;
    }

    const sortedPeriods = Object.values(byPeriod)
      .sort((a, b) => a.order - b.order)
      .slice(-3);

    if (sortedPeriods.length === 0) {
      return {
        answer: 'No immunization records are available yet within your authorized scope.',
        dataPoints: [],
        scopeLabel,
        suggestedFollowUps: ['Which hospitals have pending reports?'],
      };
    }

    const first = sortedPeriods[0];
    const last = sortedPeriods[sortedPeriods.length - 1];
    const delta = sortedPeriods.length >= 2 ? pctChange(first.immunizations, last.immunizations) : null;
    const trendPhrase =
      delta !== null
        ? delta >= 0
          ? `showing a +${delta}% overall increase from ${first.period} to ${last.period}`
          : `showing a ${delta}% decrease from ${first.period} to ${last.period}`
        : 'based on available reporting data';

    return {
      answer: `Here are the immunization totals across the last ${sortedPeriods.length} reporting month(s), ${trendPhrase}:`,
      dataPoints: sortedPeriods.map((p) => ({
        label: p.period,
        value: `${p.immunizations.toLocaleString()} doses (${p.reportCount} reports)`,
      })),
      scopeLabel,
      suggestedFollowUps: [
        'Which district has the highest OPD?',
        'Which hospitals have low bed availability?',
      ],
    };
  }

  // 2. Pending / Submitted reports
  if (q.includes('pending') || q.includes('waiting') || q.includes('unapproved') || q.includes('under review')) {
    const pending = reports.filter((r) => ['SUBMITTED', 'UNDER_REVIEW'].includes(r.status));
    if (pending.length === 0) {
      return {
        answer: 'All submitted reports in your authorized scope have already been reviewed — there are currently 0 pending reports.',
        dataPoints: [{ label: 'Pending Reports', value: '0' }],
        scopeLabel,
        suggestedFollowUps: ['Which hospitals have low bed availability?', 'Give me key insights'],
      };
    }

    return {
      answer: `There are currently ${pending.length} report(s) awaiting officer review and approval:`,
      dataPoints: pending.slice(0, 6).map((r) => ({
        label: `${r.hospital?.name} (${r.hospital?.facilityCode})`,
        value: `${r.reportingMonth} ${r.reportingYear} • ${r.status}`,
      })),
      scopeLabel,
      suggestedFollowUps: [
        'Which hospitals have low bed availability?',
        'Show vaccination trends for the last three months.',
      ],
    };
  }

  // 3. Rejected / Correction reports
  if (q.includes('reject') || q.includes('correction')) {
    const rejected = reports.filter((r) => r.status === 'REJECTED');
    if (rejected.length === 0) {
      return {
        answer: 'There are currently 0 rejected reports requiring corrections in your authorized scope.',
        dataPoints: [{ label: 'Rejected Reports', value: '0' }],
        scopeLabel,
        suggestedFollowUps: ['Which hospitals have pending reports?'],
      };
    }

    return {
      answer: `Found ${rejected.length} report(s) marked as Rejected / Correction Required:`,
      dataPoints: rejected.map((r) => ({
        label: `${r.hospital?.name} (${r.hospital?.facilityCode})`,
        value: `${r.reportingMonth} ${r.reportingYear}`,
      })),
      scopeLabel,
      suggestedFollowUps: ['Which hospitals have pending reports?'],
    };
  }

  // 4. Low bed availability / bed occupancy
  if (q.includes('bed') || q.includes('occupan') || q.includes('capacity')) {
    // Take latest report per hospital
    const latestByHosp = {};
    for (const r of reports) {
      if (!latestByHosp[r.hospitalId] || getPeriodOrder(r) > getPeriodOrder(latestByHosp[r.hospitalId])) {
        latestByHosp[r.hospitalId] = r;
      }
    }

    const sortedBeds = Object.values(latestByHosp)
      .filter((r) => r.totalBeds > 0)
      .map((r) => ({
        name: r.hospital?.name,
        code: r.hospital?.facilityCode,
        district: r.hospital?.district?.name,
        available: r.availableBeds,
        total: r.totalBeds,
        occPct: Math.round((r.occupiedBeds / r.totalBeds) * 100),
      }))
      .sort((a, b) => b.occPct - a.occPct);

    const lowBeds = sortedBeds.filter((b) => b.occPct >= 85);
    const listToShow = lowBeds.length > 0 ? lowBeds : sortedBeds.slice(0, 4);

    return {
      answer:
        lowBeds.length > 0
          ? `${lowBeds.length} hospital(s) currently have low bed availability (≥85% bed occupancy):`
          : 'No hospitals are currently above the 85% critical bed occupancy threshold. Here is the current bed availability ranking:',
      dataPoints: listToShow.map((b) => ({
        label: `${b.name} (${b.district})`,
        value: `${b.available}/${b.total} free (${b.occPct}% full)`,
      })),
      scopeLabel,
      suggestedFollowUps: [
        'Which district has the highest OPD?',
        'Which hospitals have pending reports?',
      ],
    };
  }

  // 5. Highest OPD by District (or Hospital)
  if (q.includes('highest opd') || q.includes('top district') || (q.includes('district') && q.includes('opd'))) {
    const byDistrict = {};
    for (const r of reports) {
      const dName = r.hospital?.district?.name || 'Unknown';
      byDistrict[dName] = (byDistrict[dName] || 0) + (r.opdPatients || 0);
    }

    const ranked = Object.entries(byDistrict).sort((a, b) => b[1] - a[1]);
    if (ranked.length === 0) {
      return {
        answer: 'No OPD data is available in your authorized scope yet.',
        dataPoints: [],
        scopeLabel,
        suggestedFollowUps: ['Which hospitals have pending reports?'],
      };
    }

    const [topDist, topVal] = ranked[0];
    return {
      answer: `${topDist} has the highest cumulative OPD volume in your authorized registry with ${topVal.toLocaleString()} OPD patients across reported periods.`,
      dataPoints: ranked.slice(0, 5).map(([name, val]) => ({
        label: name,
        value: `${val.toLocaleString()} OPD`,
      })),
      scopeLabel,
      suggestedFollowUps: [
        'Which hospitals have low bed availability?',
        'Show vaccination trends for the last three months.',
      ],
    };
  }

  // 6. OPD drops/surges or Government Schemes or General Insights
  if (q.includes('scheme') || q.includes('beneficiar') || q.includes('arogya')) {
    const totals = reports.reduce(
      (acc, r) => {
        acc.reg += r.beneficiariesRegistered || 0;
        acc.treated += r.beneficiariesTreated || 0;
        acc.pending += r.pendingApplications || 0;
        return acc;
      },
      { reg: 0, treated: 0, pending: 0 }
    );
    return {
      answer: `Across your authorized reports, ${totals.treated.toLocaleString()} beneficiaries have been treated out of ${totals.reg.toLocaleString()} registered under Government Health Schemes, with ${totals.pending.toLocaleString()} pending applications.`,
      dataPoints: [
        { label: 'Beneficiaries Registered', value: totals.reg.toLocaleString() },
        { label: 'Beneficiaries Treated', value: totals.treated.toLocaleString() },
        { label: 'Pending Applications', value: totals.pending.toLocaleString() },
      ],
      scopeLabel,
      suggestedFollowUps: ['Give me key insights', 'Which hospitals have pending reports?'],
    };
  }

  // 7. Default: Return synthesized top actionable insights + totals from authorized DB
  const { insights } = await generateInsights(user);
  const topInsights = insights.slice(0, 4);

  return {
    answer: `Based on ${reports.length} authorized healthcare report(s), here are the key analytical insights detected right now:`,
    dataPoints: topInsights.map((ins) => ({
      label: `${ins.title} (${ins.metricDelta})`,
      value: ins.message,
    })),
    scopeLabel,
    suggestedFollowUps: [
      'Which district has the highest OPD?',
      'Which hospitals have pending reports?',
      'Show vaccination trends for the last three months.',
      'Which hospitals have low bed availability?',
    ],
  };
};

module.exports = {
  generateInsights,
  answerAiQuestion,
};
