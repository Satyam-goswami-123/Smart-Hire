const mongoose = require("mongoose");
async function connectDB() {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
        console.warn("MONGODB_URI not set — running with local JSON history fallback.");
        return false;
    }
    try {
        await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
        console.log("MongoDB connected:", mongoose.connection.host);
        return true;
    } catch (err) {
        console.warn("MongoDB Atlas unreachable (check IP whitelist in Atlas Network Access) — using local JSON history fallback:", err.message);
        return false;
    }
}

module.exports = connectDB;