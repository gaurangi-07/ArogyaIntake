const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { authMiddleware } = require('../middleware/auth');
const { validateReportInput } = require('../middleware/validation');

router.post('/', authMiddleware, validateReportInput, reportController.createReport);
router.get('/', authMiddleware, reportController.getReports);
router.get('/:id', authMiddleware, reportController.getReportById);
router.put('/:id', authMiddleware, validateReportInput, reportController.updateReport);
router.post('/:id/submit', authMiddleware, reportController.submitReport);

module.exports = router;
