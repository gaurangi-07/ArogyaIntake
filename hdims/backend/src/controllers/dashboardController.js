const prisma = require('../utils/prisma');
const { generateInsights } = require('../services/insightsService');

const getHospitalDashboard = async (req, res, next) => {
  try {
    const hospitalId = req.user.hospitalId;
    if (!hospitalId) {
      return res.status(400).json({ success: false, message: 'No hospital assigned to this account.' });
    }

    const hospital = await prisma.hospital.findUnique({
      where: { id: hospitalId },
      include: { district: true },
    });

    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found.' });
    }

    // Reports of this hospital
    const reports = await prisma.healthReport.findMany({
      where: { hospitalId },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    // Counts
    const totalReports = await prisma.healthReport.count({ where: { hospitalId } });
    const submittedCount = await prisma.healthReport.count({
      where: { hospitalId, status: { in: ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED'] } },
    });
    const pendingCount = await prisma.healthReport.count({
      where: { hospitalId, status: { in: ['SUBMITTED', 'UNDER_REVIEW'] } },
    });
    const approvedCount = await prisma.healthReport.count({
      where: { hospitalId, status: 'APPROVED' },
    });
    const rejectedCount = await prisma.healthReport.count({
      where: { hospitalId, status: 'REJECTED' },
    });

    // Latest report values for operational overview
    const latestReport = reports[0] || null;

    // Aggregates across submitted/approved reports
    const aggregateData = await prisma.healthReport.aggregate({
      where: { hospitalId, status: { in: ['SUBMITTED', 'APPROVED'] } },
      _sum: {
        opdPatients: true,
        ipdAdmissions: true,
        emergencyCases: true,
        discharges: true,
        pregnanciesRegistered: true,
        immunizations: true,
        beneficiariesTreated: true,
      },
    });

    // Recent notifications
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    const unreadNotificationsCount = await prisma.notification.count({
      where: { userId: req.user.id, isRead: false },
    });

    const currentDate = new Date();
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    const currentReportingMonth = months[currentDate.getMonth()];
    const currentReportingYear = currentDate.getFullYear();

    const { insights } = await generateInsights(req.user);

    res.json({
      success: true,
      dashboard: {
        hospital: {
          id: hospital.id,
          name: hospital.name,
          facilityCode: hospital.facilityCode,
          district: hospital.district.name,
          districtId: hospital.districtId,
          address: hospital.address,
        },
        currentReportingMonth,
        currentReportingYear,
        stats: {
          totalOpdPatients: aggregateData._sum.opdPatients || (latestReport ? latestReport.opdPatients : 0),
          totalIpdPatients: aggregateData._sum.ipdAdmissions || (latestReport ? latestReport.ipdAdmissions : 0),
          availableBeds: latestReport ? latestReport.availableBeds : 0,
          totalBeds: latestReport ? latestReport.totalBeds : 0,
          occupiedBeds: latestReport ? latestReport.occupiedBeds : 0,
          reportsSubmitted: submittedCount,
          pendingReports: pendingCount,
          approvedReports: approvedCount,
          rejectedReports: rejectedCount,
          totalReports,
        },
        recentSubmissions: reports,
        notifications,
        unreadNotificationsCount,
        insights,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getDistrictDashboard = async (req, res, next) => {
  try {
    let districtId = req.user.districtId;

    // Super admin can inspect any district
    if (req.user.role === 'SUPER_ADMIN' && req.query.districtId) {
      districtId = req.query.districtId;
    }

    if (!districtId) {
      return res.status(400).json({ success: false, message: 'No district assigned or selected.' });
    }

    const district = await prisma.district.findUnique({
      where: { id: districtId },
    });

    if (!district) {
      return res.status(404).json({ success: false, message: 'District not found.' });
    }

    // Hospitals in this district
    const hospitals = await prisma.hospital.findMany({
      where: { districtId },
      include: {
        reports: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { name: 'asc' },
    });

    // Report stats in this district
    const totalHospitals = hospitals.length;
    const reportsInDistrict = await prisma.healthReport.findMany({
      where: { hospital: { districtId } },
      select: {
        id: true,
        status: true,
        opdPatients: true,
        ipdAdmissions: true,
        totalBeds: true,
        occupiedBeds: true,
        availableBeds: true,
      },
    });

    const totalReports = reportsInDistrict.length;
    const pendingReports = reportsInDistrict.filter((r) => ['SUBMITTED', 'UNDER_REVIEW'].includes(r.status)).length;
    const approvedReports = reportsInDistrict.filter((r) => r.status === 'APPROVED').length;
    const rejectedReports = reportsInDistrict.filter((r) => r.status === 'REJECTED').length;
    const draftReports = reportsInDistrict.filter((r) => r.status === 'DRAFT').length;

    // Hospital status list with their latest report status
    const hospitalStatusList = hospitals.map((h) => {
      const latest = h.reports[0] || null;
      return {
        id: h.id,
        name: h.name,
        facilityCode: h.facilityCode,
        address: h.address,
        latestReportStatus: latest ? latest.status : 'NOT_STARTED',
        latestReportMonth: latest ? `${latest.reportingMonth} ${latest.reportingYear}` : 'N/A',
        latestReportId: latest ? latest.id : null,
        availableBeds: latest ? latest.availableBeds : 0,
      };
    });

    // Recent reports requiring review
    const pendingReviewList = await prisma.healthReport.findMany({
      where: {
        hospital: { districtId },
        status: { in: ['SUBMITTED', 'UNDER_REVIEW'] },
      },
      include: {
        hospital: true,
      },
      orderBy: { submittedAt: 'desc' },
    });

    const { insights } = await generateInsights(req.user);

    res.json({
      success: true,
      dashboard: {
        district: {
          id: district.id,
          name: district.name,
        },
        stats: {
          totalRegisteredHospitals: totalHospitals,
          totalReports,
          reportsSubmitted: totalReports - draftReports,
          pendingReports,
          approvedReports,
          rejectedReports,
        },
        hospitalStatusList,
        pendingReviewList,
        insights,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getAdminDashboard = async (req, res, next) => {
  try {
    const { districtId, hospitalId, month, year } = req.query;

    const whereReport = {};
    if (districtId && districtId !== 'ALL') {
      whereReport.hospital = { districtId };
    }
    if (hospitalId && hospitalId !== 'ALL') {
      whereReport.hospitalId = hospitalId;
    }
    if (month && month !== 'ALL') {
      whereReport.reportingMonth = month;
    }
    if (year && year !== 'ALL') {
      whereReport.reportingYear = parseInt(year, 10);
    }

    const totalHospitals = await prisma.hospital.count();
    const totalDistricts = await prisma.district.count();
    const totalReports = await prisma.healthReport.count({ where: whereReport });
    const pendingApprovals = await prisma.healthReport.count({
      where: { ...whereReport, status: { in: ['SUBMITTED', 'UNDER_REVIEW'] } },
    });
    const approvedReports = await prisma.healthReport.count({
      where: { ...whereReport, status: 'APPROVED' },
    });
    const rejectedReports = await prisma.healthReport.count({
      where: { ...whereReport, status: 'REJECTED' },
    });

    // Overall health performance aggregates
    const performanceAggregates = await prisma.healthReport.aggregate({
      where: { ...whereReport, status: { in: ['SUBMITTED', 'APPROVED'] } },
      _sum: {
        opdPatients: true,
        ipdAdmissions: true,
        emergencyCases: true,
        discharges: true,
        deaths: true,
        pregnanciesRegistered: true,
        antenatalCheckups: true,
        institutionalDeliveries: true,
        immunizations: true,
        totalBeds: true,
        occupiedBeds: true,
        availableBeds: true,
        beneficiariesTreated: true,
      },
    });

    // District-wise healthcare performance
    const allDistricts = await prisma.district.findMany({
      include: {
        hospitals: {
          include: {
            reports: {
              where: whereReport.status ? { status: whereReport.status } : {},
              select: {
                id: true,
                status: true,
                opdPatients: true,
                ipdAdmissions: true,
                totalBeds: true,
                occupiedBeds: true,
                availableBeds: true,
              },
            },
          },
        },
      },
    });

    const districtPerformance = allDistricts.map((d) => {
      let reportsCount = 0;
      let approvedCount = 0;
      let pendingCount = 0;
      let opdSum = 0;
      let ipdSum = 0;
      let totalBedsSum = 0;
      let occupiedBedsSum = 0;

      d.hospitals.forEach((h) => {
        h.reports.forEach((r) => {
          reportsCount++;
          if (r.status === 'APPROVED') approvedCount++;
          if (['SUBMITTED', 'UNDER_REVIEW'].includes(r.status)) pendingCount++;
          opdSum += r.opdPatients;
          ipdSum += r.ipdAdmissions;
          totalBedsSum += r.totalBeds;
          occupiedBedsSum += r.occupiedBeds;
        });
      });

      return {
        districtId: d.id,
        districtName: d.name,
        totalHospitals: d.hospitals.length,
        reportsCount,
        approvedCount,
        pendingCount,
        totalOpd: opdSum,
        totalIpd: ipdSum,
        totalBeds: totalBedsSum,
        occupiedBeds: occupiedBedsSum,
        availableBeds: Math.max(0, totalBedsSum - occupiedBedsSum),
      };
    });

    // Monthly trends (grouping by month)
    const allReportsForTrends = await prisma.healthReport.findMany({
      select: {
        reportingMonth: true,
        reportingYear: true,
        status: true,
        opdPatients: true,
        ipdAdmissions: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    const monthlyTrendsMap = {};
    allReportsForTrends.forEach((r) => {
      const key = `${r.reportingMonth} ${r.reportingYear}`;
      if (!monthlyTrendsMap[key]) {
        monthlyTrendsMap[key] = {
          period: key,
          total: 0,
          approved: 0,
          pending: 0,
          rejected: 0,
          opd: 0,
          ipd: 0,
        };
      }
      monthlyTrendsMap[key].total++;
      if (r.status === 'APPROVED') monthlyTrendsMap[key].approved++;
      if (['SUBMITTED', 'UNDER_REVIEW'].includes(r.status)) monthlyTrendsMap[key].pending++;
      if (r.status === 'REJECTED') monthlyTrendsMap[key].rejected++;
      monthlyTrendsMap[key].opd += r.opdPatients;
      monthlyTrendsMap[key].ipd += r.ipdAdmissions;
    });

    const monthlyTrends = Object.values(monthlyTrendsMap).slice(0, 6);

    // Recent submissions
    const recentSubmissions = await prisma.healthReport.findMany({
      where: whereReport,
      include: {
        hospital: {
          include: { district: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 8,
    });

    const { insights } = await generateInsights(req.user);

    res.json({
      success: true,
      dashboard: {
        summary: {
          totalHospitals,
          totalDistricts,
          totalReports,
          pendingApprovals,
          approvedReports,
          rejectedReports,
        },
        performanceTotals: performanceAggregates._sum,
        districtPerformance,
        monthlyTrends,
        recentSubmissions,
        insights,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getHospitalDashboard,
  getDistrictDashboard,
  getAdminDashboard,
};
