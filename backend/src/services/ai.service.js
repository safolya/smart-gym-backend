const {getUserData}=require("../utils/getUserData")
const {ruleLogic}=require("../utils/ruleLogic")
const {prepareData}=require("../utils/prepareData")
const {aiInsights}=require("../aiInsights/aiInsights")
const {extractJSON}=require("../utils/extractJson")
const {validateAIOutput}=require("../utils/validateOutput")
const {mergeInsights}=require("../utils/mergeInsights")

exports.getInsights=async(gymId,userId)=>{

    //get progress and workout data from user
    const data=await getUserData(gymId,userId);

    //using data create rule based logic
    const ruleData=await ruleLogic(data);
    
    //using data prepare a data for ai recommendation
    const aiData=await prepareData(data);

    let finalAI = {
        insights: [],
        recommendations: [],
    };

    try {

        // Generate AI insights
        const aIInsights = await aiInsights(aiData);

        // Extract JSON from AI response
        const parsed = extractJSON(aIInsights);

        // Validate AI output
        if (validateAIOutput(parsed)) {
            finalAI = parsed;
        }

    } catch (error) {

        // Do not fail the entire endpoint if AI fails
        console.warn(
            "AI insights generation failed:",
            error.message
        );

    }

    // Merge rule-based and AI insights
    const mergeData = mergeInsights(
        ruleData,
        finalAI
    );

    return {
        ruleData,
        aiInsights: mergeData,
    };;
}