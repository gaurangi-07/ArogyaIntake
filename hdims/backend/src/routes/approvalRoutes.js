const express = require('express');
const router = express.Router();
const approvalController = require('../controllers/approvalController');
const { authMiddleware, authorizeRoles } = require('../middleware/auth');

router.get(
  '/pending',
  authMiddleware,
  authorizeRoles('DISTRICT_OFFICER', 'SUPER_ADMIN'),
  approvalController.getPendingApprovals
);

router.post(
  '/:id/approve',
  authMiddleware,
  authorizeRoles('DISTRICT_OFFICER', 'SUPER_ADMIN'),
  approvalController.approveReport
);

router.post(
  '/:id/reject',
  authMiddleware,
  authorizeRoles('DISTRICT_OFFICER', 'SUPER_ADMIN'),
  approvalController.rejectReport
);

module.exports = router;
