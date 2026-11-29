const prisma = require('../utils/prisma');

// Helper to notify district officers
const notifyDistrictOfficers = async (districtId, title, message) => {
  try {
    const officers = await prisma.user.findMany({
      where: {
        role: 'DISTRICT_OFFICER',
        districtId: districtId,
      },
    });

    if (officers.length > 0) {
      await prisma.notification.createMany({
        data: officers.map((officer) => ({
          userId: officer.id,
          title,
          message,
        })),
      });
    }
  } catch (err) {
    console.error('Error notifying district officers:', err);
  }
};

// Helper to notify hospital staff
const notifyHospitalStaff = async (hospitalId, title, message) => {
  try {
    const staffMembers = await prisma.user.findMany({
      where: {
        role: 'HOSPITAL_STAFF',
        hospitalId: hospitalId,
      },
    });

    if (staffMembers.length > 0) {
      await prisma.notification.createMany({
        data: staffMembers.map((staff) => ({
          userId: staff.id,
          title,
          message,
        })),
      });
    }
  } catch (err) {
    console.error('Error notifying hospital staff:', err);
  }
};

const createReport = async (req, res, next) => {
  try {
    let hospitalId = req.body.hospitalId;
    if (req.user.role === 'HOSPITAL_STAFF') {
      hospitalId = req.user.hospitalId;
      if (!hospitalId) {
        return res.status(400).json({
          success: false,
          message: 'Your account is not linked to any hospital facility.',
        });
      }
    }

    if (!hospitalId) {
      return res.status(400).json({ success: false, message: 'Hospital ID is required.' });
    }

    const {
      reportingMonth,
      reportingYear,
      opdPatients = 0,
      ipdAdmissions = 0,
      emergencyCases = 0,
      discharges = 0,
      deaths = 0,
      pregnanciesRegistered = 0,
      antenatalCheckups = 0,
      institutionalDeliveries = 0,
      immunizations = 0,
      totalBeds = 0,
      occupiedBeds = 0,
      availableBeds,
      doctors = 0,
      nurses = 0,
      equipmentAvailable = 0,
      beneficiariesRegistered = 0,
      beneficiariesTreated = 0,
      applicationsProcessed = 0,
      pendingApplications = 0,
      status = 'DRAFT',
    } = req.body;

    const yearNum = parseInt(reportingYear, 10);
    const calculatedAvailable = Math.max(0, parseInt(totalBeds, 10) - parseInt(occupiedBeds, 10));

    // Check for existing report for this period
    const existing = await prisma.healthReport.findUnique({
      where: {
        hospitalId_reportingMonth_reportingYear: {
          hospitalId,
          reportingMonth,
          reportingYear: yearNum,
        },
      },
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: `A report for ${reportingMonth} ${yearNum} already exists for this hospital (Status: ${existing.status}).`,
      });
    }

    const isSubmitted = status === 'SUBMITTED';

    const report = await prisma.healthReport.create({
      data: {
        hospitalId,
        reportingMonth,
        reportingYear: yearNum,
        opdPatients: parseInt(opdPatients, 10) || 0,
        ipdAdmissions: parseInt(ipdAdmissions, 10) || 0,
        emergencyCases: parseInt(emergencyCases, 10) || 0,
        discharges: parseInt(discharges, 10) || 0,
        deaths: parseInt(deaths, 10) || 0,
        pregnanciesRegistered: parseInt(pregnanciesRegistered, 10) || 0,
        antenatalCheckups: parseInt(antenatalCheckups, 10) || 0,
        institutionalDeliveries: parseInt(institutionalDeliveries, 10) || 0,
        immunizations: parseInt(immunizations, 10) || 0,
        totalBeds: parseInt(totalBeds, 10) || 0,
        occupiedBeds: parseInt(occupiedBeds, 10) || 0,
        availableBeds: calculatedAvailable,
        doctors: parseInt(doctors, 10) || 0,
        nurses: parseInt(nurses, 10) || 0,
        equipmentAvailable: parseInt(equipmentAvailable, 10) || 0,
        beneficiariesRegistered: parseInt(beneficiariesRegistered, 10) || 0,
        beneficiariesTreated: parseInt(beneficiariesTreated, 10) || 0,
        applicationsProcessed: parseInt(applicationsProcessed, 10) || 0,
        pendingApplications: parseInt(pendingApplications, 10) || 0,
        status: isSubmitted ? 'SUBMITTED' : 'DRAFT',
        submittedAt: isSubmitted ? new Date() : null,
      },
      include: {
        hospital: {
          include: { district: true },
        },
      },
    });

    // Record history
    await prisma.reportHistory.create({
      data: {
        reportId: report.id,
        changedBy: req.user.id,
        previousStatus: 'NEW',
        newStatus: report.status,
        remarks: isSubmitted ? 'Initial report submission.' : 'Draft created.',
      },
    });

    // Create notification for hospital user
    await prisma.notification.create({
      data: {
        userId: req.user.id,
        title: isSubmitted ? 'Report Submitted' : 'Draft Saved',
        message: isSubmitted
          ? `Your performance report for ${reportingMonth} ${yearNum} has been submitted.`
          : `Draft report for ${reportingMonth} ${yearNum} has been saved.`,
      },
    });

    // If submitted, notify district officers
    if (isSubmitted && report.hospital?.districtId) {
      await notifyDistrictOfficers(
        report.hospital.districtId,
        'New Report Submission',
        `${report.hospital.name} submitted healthcare report for ${reportingMonth} ${yearNum}.`
      );
    }

    res.status(201).json({
      success: true,
      message: isSubmitted ? 'Report submitted successfully.' : 'Draft saved successfully.',
      report,
    });
  } catch (error) {
    next(error);
  }
};

const getReports = async (req, res, next) => {
  try {
    const { hospitalId, districtId, status, month, year, search } = req.query;
    const where = {};

    // Role-based scoping
    if (req.user.role === 'HOSPITAL_STAFF') {
      if (!req.user.hospitalId) {
        return res.status(200).json({ success: true, count: 0, reports: [] });
      }
      where.hospitalId = req.user.hospitalId;
    } else if (req.user.role === 'DISTRICT_OFFICER') {
      if (req.user.districtId) {
        where.hospital = { districtId: req.user.districtId };
      }
    }

    // Additional filters
    if (hospitalId && req.user.role !== 'HOSPITAL_STAFF') {
      where.hospitalId = hospitalId;
    }

    if (districtId && req.user.role === 'SUPER_ADMIN') {
      where.hospital = { ...where.hospital, districtId: districtId };
    }

    if (status && status !== 'ALL') {
      where.status = status;
    }

    if (month && month !== 'ALL') {
      where.reportingMonth = month;
    }

    if (year && year !== 'ALL') {
      where.reportingYear = parseInt(year, 10);
    }

    if (search) {
      where.OR = [
        { hospital: { name: { contains: search, mode: 'insensitive' } } },
        { hospital: { facilityCode: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const reports = await prisma.healthReport.findMany({
      where,
      include: {
        hospital: {
          include: { district: true },
        },
        approvals: {
          include: { officer: { select: { id: true, name: true, employeeId: true } } },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: [{ reportingYear: 'desc' }, { createdAt: 'desc' }],
    });

    res.json({
      success: true,
      count: reports.length,
      reports,
    });
  } catch (error) {
    next(error);
  }
};

const getReportById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const report = await prisma.healthReport.findUnique({
      where: { id },
      include: {
        hospital: {
          include: { district: true },
        },
        approvals: {
          include: { officer: { select: { id: true, name: true, employeeId: true, role: true } } },
          orderBy: { createdAt: 'desc' },
        },
        history: {
          include: { user: { select: { id: true, name: true, role: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!report) {
      return res.status(404).json({ success: false, message: 'Report not found.' });
    }

    // Role-based permission check
    if (req.user.role === 'HOSPITAL_STAFF' && report.hospitalId !== req.user.hospitalId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view your own hospital reports.',
      });
    }

    if (
      req.user.role === 'DISTRICT_OFFICER' &&
      req.user.districtId &&
      report.hospital.districtId !== req.user.districtId
    ) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view reports from your district.',
      });
    }

    res.json({ success: true, report });
  } catch (error) {
    next(error);
  }
};

const updateReport = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await prisma.healthReport.findUnique({
      where: { id },
      include: { hospital: true },
    });

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Report not found.' });
    }

    // Role check
    if (req.user.role === 'HOSPITAL_STAFF' && existing.hospitalId !== req.user.hospitalId) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    // Business rule: Approved reports cannot be edited directly
    if (existing.status === 'APPROVED') {
      return res.status(400).json({
        success: false,
        message: 'Approved reports cannot be edited directly. Any modifications require an official revision workflow.',
      });
    }

    const {
      reportingMonth,
      reportingYear,
      opdPatients,
      ipdAdmissions,
      emergencyCases,
      discharges,
      deaths,
      pregnanciesRegistered,
      antenatalCheckups,
      institutionalDeliveries,
      immunizations,
      totalBeds,
      occupiedBeds,
      doctors,
      nurses,
      equipmentAvailable,
      beneficiariesRegistered,
      beneficiariesTreated,
      applicationsProcessed,
      pendingApplications,
      status,
    } = req.body;

    const total = totalBeds !== undefined ? parseInt(totalBeds, 10) : existing.totalBeds;
    const occupied = occupiedBeds !== undefined ? parseInt(occupiedBeds, 10) : existing.occupiedBeds;
    const available = Math.max(0, total - occupied);

    const updateData = {
      ...(reportingMonth && { reportingMonth }),
      ...(reportingYear && { reportingYear: parseInt(reportingYear, 10) }),
      ...(opdPatients !== undefined && { opdPatients: parseInt(opdPatients, 10) }),
      ...(ipdAdmissions !== undefined && { ipdAdmissions: parseInt(ipdAdmissions, 10) }),
      ...(emergencyCases !== undefined && { emergencyCases: parseInt(emergencyCases, 10) }),
      ...(discharges !== undefined && { discharges: parseInt(discharges, 10) }),
      ...(deaths !== undefined && { deaths: parseInt(deaths, 10) }),
      ...(pregnanciesRegistered !== undefined && { pregnanciesRegistered: parseInt(pregnanciesRegistered, 10) }),
      ...(antenatalCheckups !== undefined && { antenatalCheckups: parseInt(antenatalCheckups, 10) }),
      ...(institutionalDeliveries !== undefined && { institutionalDeliveries: parseInt(institutionalDeliveries, 10) }),
      ...(immunizations !== undefined && { immunizations: parseInt(immunizations, 10) }),
      ...(totalBeds !== undefined && { totalBeds: total }),
      ...(occupiedBeds !== undefined && { occupiedBeds: occupied }),
      availableBeds: available,
      ...(doctors !== undefined && { doctors: parseInt(doctors, 10) }),
      ...(nurses !== undefined && { nurses: parseInt(nurses, 10) }),
      ...(equipmentAvailable !== undefined && { equipmentAvailable: parseInt(equipmentAvailable, 10) }),
      ...(beneficiariesRegistered !== undefined && { beneficiariesRegistered: parseInt(beneficiariesRegistered, 10) }),
      ...(beneficiariesTreated !== undefined && { beneficiariesTreated: parseInt(beneficiariesTreated, 10) }),
      ...(applicationsProcessed !== undefined && { applicationsProcessed: parseInt(applicationsProcessed, 10) }),
      ...(pendingApplications !== undefined && { pendingApplications: parseInt(pendingApplications, 10) }),
    };

    if (status) {
      updateData.status = status;
      if (status === 'SUBMITTED' && existing.status !== 'SUBMITTED') {
        updateData.submittedAt = new Date();
      }
    }

    const updated = await prisma.healthReport.update({
      where: { id },
      data: updateData,
      include: { hospital: { include: { district: true } } },
    });

    // Record history
    await prisma.reportHistory.create({
      data: {
        reportId: id,
        changedBy: req.user.id,
        previousStatus: existing.status,
        newStatus: updated.status,
        remarks: req.body.remarks || `Report updated by ${req.user.name}.`,
      },
    });

    res.json({
      success: true,
      message: 'Report updated successfully.',
      report: updated,
    });
  } catch (error) {
    next(error);
  }
};

const submitReport = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await prisma.healthReport.findUnique({
      where: { id },
      include: { hospital: { include: { district: true } } },
    });

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Report not found.' });
    }

    if (req.user.role === 'HOSPITAL_STAFF' && existing.hospitalId !== req.user.hospitalId) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    if (existing.status === 'APPROVED') {
      return res.status(400).json({
        success: false,
        message: 'This report has already been approved.',
      });
    }

    const previousStatus = existing.status;
    const updated = await prisma.healthReport.update({
      where: { id },
      data: {
        status: 'SUBMITTED',
        submittedAt: new Date(),
      },
      include: { hospital: { include: { district: true } } },
    });

    // Record history
    await prisma.reportHistory.create({
      data: {
        reportId: id,
        changedBy: req.user.id,
        previousStatus: previousStatus,
        newStatus: 'SUBMITTED',
        remarks: previousStatus === 'REJECTED' ? 'Resubmitted after corrections.' : 'Submitted for district review.',
      },
    });

    // Notification for hospital user
    await prisma.notification.create({
      data: {
        userId: req.user.id,
        title: 'Report Submitted',
        message: `Report #${updated.id.slice(-6).toUpperCase()} for ${updated.reportingMonth} ${updated.reportingYear} submitted for review.`,
      },
    });

    // Notify district officers
    if (updated.hospital?.districtId) {
      await notifyDistrictOfficers(
        updated.hospital.districtId,
        'Report Submitted for Approval',
        `${updated.hospital.name} submitted performance report for ${updated.reportingMonth} ${updated.reportingYear}.`
      );
    }

    res.json({
      success: true,
      message: 'Report submitted successfully.',
      report: updated,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createReport,
  getReports,
  getReportById,
  updateReport,
  submitReport,
};
