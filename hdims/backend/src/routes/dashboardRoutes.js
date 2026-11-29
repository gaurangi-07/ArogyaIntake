const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { authMiddleware, authorizeRoles } = require('../middleware/auth');

router.get(
  '/hospital',
  authMiddleware,
  authorizeRoles('HOSPITAL_STAFF', 'SUPER_ADMIN'),
  dashboardController.getHospitalDashboard
);

router.get(
  '/district',
  authMiddleware,
  authorizeRoles('DISTRICT_OFFICER', 'SUPER_ADMIN'),
  dashboardController.getDistrictDashboard
);

router.get(
  '/admin',
  authMiddleware,
  authorizeRoles('SUPER_ADMIN'),
  dashboardController.getAdminDashboard
);

module.exports = router;
