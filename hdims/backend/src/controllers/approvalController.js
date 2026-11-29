const prisma = require('../utils/prisma');

const getPendingApprovals = async (req, res, next) => {
  try {
    const where = {
      status: { in: ['SUBMITTED', 'UNDER_REVIEW'] },
    };

    if (req.user.role === 'DISTRICT_OFFICER' && req.user.districtId) {
      where.hospital = { districtId: req.user.districtId };
    }

    const pendingReports = await prisma.healthReport.findMany({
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
      orderBy: { submittedAt: 'desc' },
    });

    res.json({
      success: true,
      count: pendingReports.length,
      reports: pendingReports,
    });
  } catch (error) {
    next(error);
  }
};

const approveReport = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { remarks } = req.body;

    const report = await prisma.healthReport.findUnique({
      where: { id },
      include: { hospital: true },
    });

    if (!report) {
      return res.status(404).json({ success: false, message: 'Report not found.' });
    }

    // Check district permission
    if (
      req.user.role === 'DISTRICT_OFFICER' &&
      req.user.districtId &&
      report.hospital.districtId !== req.user.districtId
    ) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You can only approve reports for your assigned district.',
      });
    }

    const previousStatus = report.status;

    // Update report
    const updated = await prisma.healthReport.update({
      where: { id },
      data: { status: 'APPROVED' },
      include: { hospital: true },
    });

    // Create approval record
    const approval = await prisma.approval.create({
      data: {
        reportId: id,
        officerId: req.user.id,
        status: 'APPROVED',
        remarks: remarks || 'Report reviewed and approved successfully.',
      },
    });

    // Record history
    await prisma.reportHistory.create({
      data: {
        reportId: id,
        changedBy: req.user.id,
        previousStatus,
        newStatus: 'APPROVED',
        remarks: remarks || 'Approved by Officer.',
      },
    });

    // Notify hospital staff
    const staffMembers = await prisma.user.findMany({
      where: { hospitalId: report.hospitalId, role: 'HOSPITAL_STAFF' },
    });

    if (staffMembers.length > 0) {
      await prisma.notification.createMany({
        data: staffMembers.map((staff) => ({
          userId: staff.id,
          title: 'Report Approved ✓',
          message: `Your healthcare report for ${report.reportingMonth} ${report.reportingYear} was approved by ${req.user.name}.${remarks ? ` Remarks: ${remarks}` : ''}`,
        })),
      });
    }

    res.json({
      success: true,
      message: 'Report approved successfully.',
      report: updated,
      approval,
    });
  } catch (error) {
    next(error);
  }
};

const rejectReport = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { remarks } = req.body;

    if (!remarks || remarks.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Rejection remarks are mandatory to explain required corrections.',
      });
    }

    const report = await prisma.healthReport.findUnique({
      where: { id },
      include: { hospital: true },
    });

    if (!report) {
      return res.status(404).json({ success: false, message: 'Report not found.' });
    }

    // Check district permission
    if (
      req.user.role === 'DISTRICT_OFFICER' &&
      req.user.districtId &&
      report.hospital.districtId !== req.user.districtId
    ) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You can only reject reports for your assigned district.',
      });
    }

    const previousStatus = report.status;

    // Update report
    const updated = await prisma.healthReport.update({
      where: { id },
      data: { status: 'REJECTED' },
      include: { hospital: true },
    });

    // Create approval record
    const approval = await prisma.approval.create({
      data: {
        reportId: id,
        officerId: req.user.id,
        status: 'REJECTED',
        remarks: remarks.trim(),
      },
    });

    // Record history
    await prisma.reportHistory.create({
      data: {
        reportId: id,
        changedBy: req.user.id,
        previousStatus,
        newStatus: 'REJECTED',
        remarks: remarks.trim(),
      },
    });

    // Notify hospital staff
    const staffMembers = await prisma.user.findMany({
      where: { hospitalId: report.hospitalId, role: 'HOSPITAL_STAFF' },
    });

    if (staffMembers.length > 0) {
      await prisma.notification.createMany({
        data: staffMembers.map((staff) => ({
          userId: staff.id,
          title: 'Report Correction Requested ⚠️',
          message: `Your report for ${report.reportingMonth} ${report.reportingYear} requires corrections. Reason: ${remarks.trim()}`,
        })),
      });
    }

    res.json({
      success: true,
      message: 'Report returned with rejection remarks.',
      report: updated,
      approval,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPendingApprovals,
  approveReport,
  rejectReport,
};
