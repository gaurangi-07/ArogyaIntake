const insightsService = require('../services/insightsService');

const getInsights = async (req, res, next) => {
  try {
    const result = await insightsService.generateInsights(req.user);
    res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

const askAi = async (req, res, next) => {
  try {
    const { question } = req.body;
    const response = await insightsService.answerAiQuestion(req.user, question);
    res.json({
      success: true,
      question,
      ...response,
      answeredAt: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getInsights,
  askAi,
};
