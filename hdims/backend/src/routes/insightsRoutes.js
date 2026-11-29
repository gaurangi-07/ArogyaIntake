const express = require('express');
const router = express.Router();
const insightsController = require('../controllers/insightsController');
const { authMiddleware } = require('../middleware/auth');

router.get('/', authMiddleware, insightsController.getInsights);
router.post('/ask', authMiddleware, insightsController.askAi);

module.exports = router;
