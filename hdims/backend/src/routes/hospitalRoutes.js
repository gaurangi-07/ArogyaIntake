const express = require('express');
const router = express.Router();
const hospitalController = require('../controllers/hospitalController');
const { authMiddleware } = require('../middleware/auth');

router.get('/', authMiddleware, hospitalController.getAllHospitals);
router.get('/districts', authMiddleware, hospitalController.getAllDistricts);
router.get('/:id', authMiddleware, hospitalController.getHospitalById);

module.exports = router;
