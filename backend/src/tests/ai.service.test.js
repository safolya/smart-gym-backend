jest.mock("../utils/getUserData", () => ({
    getUserData: jest.fn(),
}));

jest.mock("../utils/ruleLogic", () => ({
    ruleLogic: jest.fn(),
}));

jest.mock("../utils/prepareData", () => ({
    prepareData: jest.fn(),
}));

jest.mock("../aiInsights/aiInsights", () => ({
    aiInsights: jest.fn(),
}));

jest.mock("../utils/extractJson", () => ({
    extractJSON: jest.fn(),
}));

jest.mock("../utils/validateOutput", () => ({
    validateAIOutput: jest.fn(),
}));

jest.mock("../utils/mergeInsights", () => ({
    mergeInsights: jest.fn(),
}));


const aiService = require("../services/ai.service");

const getUserDataModule = require("../utils/getUserData");
const ruleLogicModule = require("../utils/ruleLogic");
const prepareDataModule = require("../utils/prepareData");
const aiInsightsModule = require("../aiInsights/aiInsights");
const extractJSONModule = require("../utils/extractJson");
const validateOutputModule = require("../utils/validateOutput");
const mergeInsightsModule = require("../utils/mergeInsights");


describe("AI Service", () => {

    beforeEach(() => {

        jest.clearAllMocks();

        getUserDataModule.getUserData.mockResolvedValue({
            progress: [],
            workout: [],
        });

        ruleLogicModule.ruleLogic.mockResolvedValue({
            insights: [
                "Keep training consistently"
            ],
            recommendations: [
                "Workout regularly"
            ],
        });

        prepareDataModule.prepareData.mockResolvedValue({
            weightTrend: [78, 77],
            workoutCount: 10,
            topExercises: [
                "Bench Press"
            ],
        });

        mergeInsightsModule.mergeInsights.mockImplementation(
            (ruleData, aiData) => ({
                insights: [
                    ...ruleData.insights,
                    ...(aiData?.insights || []),
                ],
                recommendations: [
                    ...ruleData.recommendations,
                    ...(aiData?.recommendations || []),
                ],
            })
        );
    });


    test("should return rule and AI insights when AI works", async () => {

        aiInsightsModule.aiInsights.mockResolvedValue(
            JSON.stringify({
                insights: [
                    {
                        type: "strength",
                        message: "Strength is improving",
                        severity: "medium",
                    },
                ],
                recommendations: [
                    {
                        action: "increase_training",
                        message: "Increase training volume",
                    },
                ],
            })
        );

        extractJSONModule.extractJSON.mockReturnValue({
            insights: [
                {
                    type: "strength",
                    message: "Strength is improving",
                    severity: "medium",
                },
            ],
            recommendations: [
                {
                    action: "increase_training",
                    message: "Increase training volume",
                },
            ],
        });

        validateOutputModule.validateAIOutput.mockReturnValue(true);

        const result = await aiService.getInsights(
            "gym-id",
            "user-id"
        );

        expect(
            mergeInsightsModule.mergeInsights
        ).toHaveBeenCalledTimes(1);

        expect(result).toBeDefined();

        expect(result.aiInsights).toBeDefined();
    });


    test(
        "should fallback to rule-based insights when AI returns invalid output",
        async () => {

            aiInsightsModule.aiInsights.mockResolvedValue(
                "invalid AI response"
            );

            extractJSONModule.extractJSON.mockReturnValue(null);

            validateOutputModule.validateAIOutput.mockReturnValue(false);

            const result = await aiService.getInsights(
                "gym-id",
                "user-id"
            );

            expect(
                mergeInsightsModule.mergeInsights
            ).toHaveBeenCalledTimes(1);

            expect(
                mergeInsightsModule.mergeInsights
            ).toHaveBeenCalledWith(
                {
                    insights: [
                        "Keep training consistently"
                    ],
                    recommendations: [
                        "Workout regularly"
                    ],
                },
                {
                    insights: [],
                    recommendations: [],
                }
            );

            expect(result).toBeDefined();
        }
    );


    test(
        "should fallback to rule-based insights when AI throws an error",
        async () => {

            aiInsightsModule.aiInsights.mockRejectedValue(
                new Error("AI provider unavailable")
            );

            const result = await aiService.getInsights(
                "gym-id",
                "user-id"
            );

            expect(
                mergeInsightsModule.mergeInsights
            ).toHaveBeenCalledTimes(1);

            expect(
                mergeInsightsModule.mergeInsights
            ).toHaveBeenCalledWith(
                {
                    insights: [
                        "Keep training consistently"
                    ],
                    recommendations: [
                        "Workout regularly"
                    ],
                },
                {
                    insights: [],
                    recommendations: [],
                }
            );

            expect(result).toBeDefined();
        }
    );


    test("should handle null AI response safely", async () => {

        aiInsightsModule.aiInsights.mockResolvedValue(null);

        extractJSONModule.extractJSON.mockReturnValue(null);

        validateOutputModule.validateAIOutput.mockReturnValue(false);

        const result = await aiService.getInsights(
            "gym-id",
            "user-id"
        );

        expect(
            mergeInsightsModule.mergeInsights
        ).toHaveBeenCalledTimes(1);

        expect(
            mergeInsightsModule.mergeInsights
        ).toHaveBeenCalledWith(
            {
                insights: [
                    "Keep training consistently"
                ],
                recommendations: [
                    "Workout regularly"
                ],
            },
            {
                insights: [],
                recommendations: [],
            }
        );

        expect(result).toBeDefined();
    });

});