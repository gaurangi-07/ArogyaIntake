const validateReportInput = (req, res, next) => {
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
    availableBeds,
    doctors,
    nurses,
    equipmentAvailable,
    beneficiariesRegistered,
    beneficiariesTreated,
    applicationsProcessed,
    pendingApplications,
  } = req.body;

  // For POST create
  if (req.method === 'POST') {
    if (!reportingMonth || !reportingYear) {
      return res.status(400).json({
        success: false,
        message: 'Reporting month and year are required.',
      });
    }
  }

  // Numerical check
  const numericFields = {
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
    availableBeds,
    doctors,
    nurses,
    equipmentAvailable,
    beneficiariesRegistered,
    beneficiariesTreated,
    applicationsProcessed,
    pendingApplications,
  };

  for (const [key, val] of Object.entries(numericFields)) {
    if (val !== undefined && val !== null && val !== '') {
      const num = Number(val);
      if (isNaN(num) || num < 0) {
        return res.status(400).json({
          success: false,
          message: `Field '${key}' must be a non-negative number. Got: ${val}`,
        });
      }
    }
  }

  // Validate bed logic if beds are provided
  if (totalBeds !== undefined && occupiedBeds !== undefined) {
    const total = Number(totalBeds);
    const occupied = Number(occupiedBeds);
    if (occupied > total) {
      return res.status(400).json({
        success: false,
        message: 'Occupied beds cannot exceed total beds capacity.',
      });
    }
    const calculatedAvailable = total - occupied;
    if (availableBeds !== undefined && Number(availableBeds) !== calculatedAvailable) {
      // Auto-correct or reject
      req.body.availableBeds = calculatedAvailable;
    }
  }

  next();
};

module.exports = {
  validateReportInput,
};
