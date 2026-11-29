const { deduplicateInsights } = require("./duplicateInsights")
exports.mergeInsights = (ruleData, aiData) => {

  const normalizeAction = (str) =>
    str.toLowerCase().replace(/\s+/g, "_");

  // Safe defaults
  const safeRuleData = {
    insights: Array.isArray(ruleData?.insights)
      ? ruleData.insights
      : [],

    recommendations: Array.isArray(ruleData?.recommendations)
      ? ruleData.recommendations
      : [],
  };

  const safeAIData = {
    insights: Array.isArray(aiData?.insights)
      ? aiData.insights
      : [],

    recommendations: Array.isArray(aiData?.recommendations)
      ? aiData.recommendations
      : [],
  };


  const ruleInsights = safeRuleData.insights.map(i => ({
    type: "general",
    message: i,
    severity: "medium",
    source: "rule"
  }));

  const ruleRecommendations = safeRuleData.recommendations.map(r => ({
    action: normalizeAction(r),
    message: r,
    source: "rule"
  }));

  const aiInsights = safeAIData.insights.map(i => ({
    ...i,
    type: i.type || "general",
    source: "ai"
  }));

  const aiRecommendations = safeAIData.recommendations.map(r => ({
    action: normalizeAction(r.action),
    message: r.message,
    source: "ai"
  }));

  const insights = deduplicateInsights([
    ...ruleInsights,
    ...aiInsights
  ]);

  const recommendations = [
    ...ruleRecommendations,
    ...aiRecommendations
  ];

  return { insights, recommendations };
}