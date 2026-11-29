const express = require('express');
const router = express.Router();
const hospitalController = require('../controllers/hospitalController');
const { authMiddleware, authorizeRoles } = require('../middleware/auth');

router.get('/', authMiddleware, hospitalController.getAllHospitals);
router.get('/districts', authMiddleware, hospitalController.getAllDistricts);
router.get('/:id', authMiddleware, hospitalController.getHospitalById);

// Super Admin CRUD Operations
router.post('/', authMiddleware, authorizeRoles('SUPER_ADMIN'), hospitalController.createHospital);
router.put('/:id', authMiddleware, authorizeRoles('SUPER_ADMIN'), hospitalController.updateHospital);
router.delete('/:id', authMiddleware, authorizeRoles('SUPER_ADMIN'), hospitalController.deleteHospital);

module.exports = router;
