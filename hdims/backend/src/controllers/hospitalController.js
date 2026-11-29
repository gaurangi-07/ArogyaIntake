const prisma = require('../utils/prisma');

const getAllHospitals = async (req, res, next) => {
  try {
    const { districtId } = req.query;
    const where = {};

    // If district officer, enforce district filter
    if (req.user.role === 'DISTRICT_OFFICER' && req.user.districtId) {
      where.districtId = req.user.districtId;
    } else if (districtId) {
      where.districtId = districtId;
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

    res.json({ success: true, count: hospitals.length, hospitals });
  } catch (error) {
    next(error);
  }
};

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
  getAllHospitals,
  getHospitalById,
  getAllDistricts,
};
