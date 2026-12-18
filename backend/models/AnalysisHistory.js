const mongoose = require("mongoose");

const analysisHistorySchema = new mongoose.Schema(
    {
        id: { type: String, required: true, unique: true },
        userEmail: { type: String, index: true },
        expiresAt: { type: Date, index: true },
        resumeName: String,
        jobTitle: String,
        company: String,
        date: String,
        timestamp: Number,
        score: Number,
        atsScore: Number,
        status: String,
        type: String,
        fullData: {
            resume: { name: String },
            jd: { name: String, text: String },
            analysisResult: mongoose.Schema.Types.Mixed,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("AnalysisHistory", analysisHistorySchema);