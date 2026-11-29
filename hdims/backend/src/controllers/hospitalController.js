const prisma = require('../utils/prisma');

// 1. CREATE Hospital (Super Admin only)
const createHospital = async (req, res, next) => {
  try {
    const { name, facilityCode, districtId, address, totalBeds = 100 } = req.body;

    if (!name || !facilityCode || !districtId) {
      return res.status(400).json({
        success: false,
        message: 'Hospital name, facility code (hospital ID), and district are required.',
      });
    }

    const trimmedCode = facilityCode.trim().toUpperCase();
    const trimmedName = name.trim();

    // Check duplicate primary/unique key: facilityCode
    const existing = await prisma.hospital.findUnique({
      where: { facilityCode: trimmedCode },
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Hospital with ID / Facility Code '${trimmedCode}' already exists (${existing.name}).`,
      });
    }

    // Verify district exists
    const district = await prisma.district.findUnique({
      where: { id: districtId },
    });

    if (!district) {
      return res.status(404).json({
        success: false,
        message: 'Selected district not found.',
      });
    }

    const bedsNum = parseInt(totalBeds, 10);
    if (isNaN(bedsNum) || bedsNum <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Total beds must be a positive integer.',
      });
    }

    const hospital = await prisma.hospital.create({
      data: {
        name: trimmedName,
        facilityCode: trimmedCode,
        districtId: districtId,
        address: address ? address.trim() : `${district.name}, Delhi`,
        totalBeds: bedsNum,
        isActive: true,
      },
      include: {
        district: true,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Hospital registered successfully.',
      hospital,
    });
  } catch (error) {
    next(error);
  }
};

// 2. READ: Get All Hospitals (with Filtering, Searching & Sorting)
const getAllHospitals = async (req, res, next) => {
  try {
    const { districtId, search, status } = req.query;
    const where = {};

    // Role-based scoping: District officer only sees their district
    if (req.user.role === 'DISTRICT_OFFICER' && req.user.districtId) {
      where.districtId = req.user.districtId;
    } else if (districtId && districtId !== 'ALL') {
      where.districtId = districtId;
    }

    // Status filter (Active / Inactive)
    if (status === 'ACTIVE') {
      where.isActive = true;
    } else if (status === 'INACTIVE') {
      where.isActive = false;
    }

    // Search filter: Search by hospital name or facility code
    if (search && search.trim() !== '') {
      where.OR = [
        { name: { contains: search.trim(), mode: 'insensitive' } },
        { facilityCode: { contains: search.trim(), mode: 'insensitive' } },
        { address: { contains: search.trim(), mode: 'insensitive' } },
      ];
    }

    const hospitals = await prisma.hospital.findMany({
      where,
      include: {
        district: true,
        _count: {
          select: { reports: true, users: true },
        },
      },
      orderBy: { name: 'asc' },
    });

    res.json({
      success: true,
      count: hospitals.length,
      hospitals,
    });
  } catch (error) {
    next(error);
  }
};

// 3. READ: Get Single Hospital by ID
const getHospitalById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const hospital = await prisma.hospital.findUnique({
      where: { id },
      include: {
        district: true,
        reports: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    });

    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found.' });
    }

    res.json({ success: true, hospital });
  } catch (error) {
    next(error);
  }
};

// 4. UPDATE Hospital Details (Super Admin only)
const updateHospital = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, facilityCode, districtId, address, totalBeds, isActive } = req.body;

    const existing = await prisma.hospital.findUnique({
      where: { id },
    });

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Hospital not found.' });
    }

    const updateData = {};

    if (name) updateData.name = name.trim();
    if (address !== undefined) updateData.address = address.trim();
    if (isActive !== undefined) updateData.isActive = Boolean(isActive);

    if (totalBeds !== undefined) {
      const beds = parseInt(totalBeds, 10);
      if (isNaN(beds) || beds <= 0) {
        return res.status(400).json({ success: false, message: 'Total beds must be a positive integer.' });
      }
      updateData.totalBeds = beds;
    }

    if (districtId) {
      const dist = await prisma.district.findUnique({ where: { id: districtId } });
      if (!dist) return res.status(404).json({ success: false, message: 'District not found.' });
      updateData.districtId = districtId;
    }

    if (facilityCode) {
      const trimmedCode = facilityCode.trim().toUpperCase();
      if (trimmedCode !== existing.facilityCode) {
        const dup = await prisma.hospital.findUnique({ where: { facilityCode: trimmedCode } });
        if (dup) {
          return res.status(409).json({
            success: false,
            message: `Facility Code '${trimmedCode}' is already assigned to another hospital.`,
          });
        }
        updateData.facilityCode = trimmedCode;
      }
    }

    const updated = await prisma.hospital.update({
      where: { id },
      data: updateData,
      include: { district: true },
    });

    res.json({
      success: true,
      message: 'Hospital details updated successfully.',
      hospital: updated,
    });
  } catch (error) {
    next(error);
  }
};

// 5. DELETE / Deactivate Hospital (Super Admin only)
const deleteHospital = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { permanent } = req.query; // If permanent=true and no reports, hard delete

    const existing = await prisma.hospital.findUnique({
      where: { id },
      include: {
        _count: { select: { reports: true, users: true } },
      },
    });

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Hospital not found.' });
    }

    // If permanent deletion requested and no reports exist
    if (permanent === 'true' && existing._count.reports === 0) {
      await prisma.hospital.delete({ where: { id } });
      return res.json({
        success: true,
        message: `Hospital '${existing.name}' permanently deleted.`,
      });
    }

    // Otherwise, toggle or deactivate (Soft Delete)
    const newStatus = !existing.isActive;
    const updated = await prisma.hospital.update({
      where: { id },
      data: { isActive: newStatus },
      include: { district: true },
    });

    res.json({
      success: true,
      message: `Hospital '${existing.name}' has been ${newStatus ? 'reactivated' : 'deactivated'}.`,
      hospital: updated,
    });
  } catch (error) {
    next(error);
  }
};

// Helper: Get all districts
const getAllDistricts = async (req, res, next) => {
  try {
    const districts = await prisma.district.findMany({
      include: {
        _count: {
          select: { hospitals: true },
        },
      },
      orderBy: { name: 'asc' },
    });

    res.json({ success: true, districts });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createHospital,
  getAllHospitals,
  getHospitalById,
  updateHospital,
  deleteHospital,
  getAllDistricts,
};
