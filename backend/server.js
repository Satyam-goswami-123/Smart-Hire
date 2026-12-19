const express = require("express");
const cors = require("cors");
const multer = require("multer");
const pdfParse = require("pdf-parse");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const { analyzeResumeMatch } = require("./utils/matchingEngine");
const { askAssistantWithGemini } = require("./utils/geminiEngine");
const { sendOtpEmail } = require("./utils/mailer");
const connectDB = require("./config/db");
const AnalysisHistory = require("./models/AnalysisHistory");
const User = require("./models/User");
const OtpCode = require("./models/OtpCode");
require("dotenv").config();

const PLAN_CONFIG = {
  free: { planId: "free", maxAnalyses: 10, retentionDays: 15, unlimitedDays: null },
  pack_9: { planId: "pack_9", maxAnalyses: 30, retentionDays: 365, unlimitedDays: null },
  unlimited_50: { planId: "unlimited_50", maxAnalyses: null, retentionDays: 150, unlimitedDays: 60 },
};

// In-memory fallback stores if MongoDB is unreachable
const memUsers = new Map();
const memOtps = new Map();

function formatUserResponse(u) {
  return {
    uid: u._id ? String(u._id) : `usr_${Buffer.from(u.email).toString("hex").slice(0, 12)}`,
    email: u.email,
    name: u.name || "",
    provider: u.provider || "Email",
    photoURL: u.photoURL || null,
    emailVerified: Boolean(u.emailVerified),
    profileCompleted: Boolean(u.profileCompleted),
    planId: u.planId || "free",
    usedCount: u.usedCount || 0,
    maxAnalyses: u.maxAnalyses !== undefined ? u.maxAnalyses : 10,
    retentionDays: u.retentionDays || 15,
    activatedAt: u.activatedAt ? new Date(u.activatedAt).getTime() : Date.now(),
    planExpiresAt: u.planExpiresAt ? new Date(u.planExpiresAt).getTime() : null,
  };
}

async function getOrCreateUser(email, defaults = {}) {
  const cleanEmail = String(email || "").trim().toLowerCase();
  if (mongooseConnected) {
    let user = await User.findOne({ email: cleanEmail });
    if (!user) {
      user = await User.create({ email: cleanEmail, ...defaults });
    }
    return user;
  }
  if (!memUsers.has(cleanEmail)) {
    memUsers.set(cleanEmail, {
      email: cleanEmail,
      name: "",
      provider: "Email",
      emailVerified: false,
      profileCompleted: false,
      planId: "free",
      usedCount: 0,
      maxAnalyses: 10,
      retentionDays: 15,
      activatedAt: new Date(),
      planExpiresAt: null,
      ...defaults,
    });
  }
  return memUsers.get(cleanEmail);
}

async function evaluateQuota(user) {
  if (user.planId === "unlimited_50") {
    if (user.planExpiresAt && Date.now() > new Date(user.planExpiresAt).getTime()) {
      user.planId = "free";
      user.usedCount = 0;
      user.maxAnalyses = 10;
      user.retentionDays = 15;
      user.planExpiresAt = null;
      user.activatedAt = new Date();
      if (mongooseConnected && user.save) await user.save();
    } else {
      return { allowed: true };
    }
  }

  const limit = user.maxAnalyses ?? 10;
  if ((user.usedCount || 0) >= limit) {
    return {
      allowed: false,
      error:
        user.planId === "free"
          ? "You have used all 10 free resume analyses. Upgrade to ₹9 (30 analyses) or ₹50 (2 months unlimited) to continue."
          : `You have used all ${limit} analyses in your ₹9 pack. Upgrade to continue.`,
    };
  }
  return { allowed: true };
}

const app = express();
const corsMiddleware = cors();
app.use((req, res, next) => {
  const origin = String(req.headers.origin || "");
  // Production requests from onslate.in pass through Zoho Catalyst ZGS gateway, which already
  // injects Access-Control-Allow-Origin for Authorized Domains. Calling cors() as well creates
  // a duplicate header ("https://smart.onslate.in,*") that browsers reject with "Failed to fetch".
  if (/^https:\/\/([a-z0-9-]+\.)?onslate\.in$/i.test(origin)) {
    return next();
  }
  return corsMiddleware(req, res, next);
});
app.use(express.json());

// 📌 Root & Health check for Zoho Catalyst AppSail
app.get("/", (req, res) => {
  res.json({
    status: "ok",
    message: "SmartHire AI Backend is live on Zoho Catalyst AppSail!",
    timestamp: new Date().toISOString()
  });
});

app.get("/health", async (req, res) => {
  let storedCount = null;
  if (mongooseConnected) {
    try {
      storedCount = await AnalysisHistory.countDocuments();
    } catch {
      storedCount = null;
    }
  }
  res.json({
    status: "healthy",
    storage: mongooseConnected ? "MongoDB" : "Local JSON",
    mongodbConnected: mongooseConnected,
    database: mongooseConnected ? (require("mongoose").connection.name || "test") : null,
    collection: mongooseConnected ? "analysishistories" : null,
    storedRecords: storedCount
  });
});

const upload = multer({ storage: multer.memoryStorage() });

const HISTORY_FILE = path.join(__dirname, "data", "history.json");

// Helper to read history
function readHistory() {
  try {
    if (!fs.existsSync(HISTORY_FILE)) return [];
    const raw = fs.readFileSync(HISTORY_FILE, "utf8");
    return JSON.parse(raw || "[]");
  } catch (err) {
    console.error("Error reading history.json:", err);
    return [];
  }
}

// Helper to write history
function writeHistory(list) {
  try {
    const dir = path.dirname(HISTORY_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(list, null, 2), "utf8");
  } catch (err) {
    console.error("Error writing history.json:", err);
  }
}

async function extractPdfText(buffer) {
  const pdfFn = typeof pdfParse === "function" ? pdfParse : pdfParse.default || pdfParse;
  const data = await pdfFn(buffer);
  return data.text;
}

// 📌 /api/analyze — Main analysis endpoint
app.post("/api/analyze", upload.fields([
  { name: "resume", maxCount: 1 },
  { name: "jdFile", maxCount: 1 },
]), async (req, res) => {
  try {
    if (!req.files || !req.files["resume"])
      return res.status(400).json({ error: "Resume PDF is required." });

    const resumeName = req.files["resume"][0].originalname || "Uploaded_Resume.pdf";
    const resumeText = await extractPdfText(req.files["resume"][0].buffer);

    let jdText = req.body.jdText || "";
    let jdName = "Target Job Description";

    if (req.files && req.files["jdFile"]) {
      jdName = req.files["jdFile"][0].originalname || "Job_Description.pdf";
      jdText = await extractPdfText(req.files["jdFile"][0].buffer);
    }

    if (!jdText.trim())
      return res.status(400).json({ error: "Job Description is required." });

    const userEmail = req.body.userEmail ? String(req.body.userEmail).trim().toLowerCase() : null;
    let activeUser = null;
    if (userEmail) {
      activeUser = await getOrCreateUser(userEmail);
      const quotaCheck = await evaluateQuota(activeUser);
      if (!quotaCheck.allowed) {
        return res.status(403).json({ error: quotaCheck.error, quotaExceeded: true });
      }
    }

    const result = analyzeResumeMatch(resumeText, jdText);

    const retentionDays = activeUser
      ? activeUser.retentionDays || 15
      : Math.max(1, Number(req.body.retentionDays) || 15);
    const now = Date.now();
    const expiresAt = new Date(now + retentionDays * 24 * 60 * 60 * 1000);

    // Save record to backend history
    const historyItem = {
      id: "analysis_" + now,
      userEmail,
      expiresAt,
      resumeName,
      jobTitle: jdName.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " "),
      company: "Target Role",
      date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      timestamp: now,
      score: result.matchScore,
      atsScore: result.atsScore,
      status: result.matchScore >= 70 ? "Completed" : "Action Needed",
      type: result.matchScore >= 70 ? "success" : "warning",
      fullData: {
        resume: { name: resumeName },
        jd: { name: req.files && req.files["jdFile"] ? jdName : null, text: jdText },
        analysisResult: result
      }
    };

    if (mongooseConnected) {
      await AnalysisHistory.create(historyItem);
      if (activeUser) {
        activeUser.usedCount = (activeUser.usedCount || 0) + 1;
        await activeUser.save();
      }
    } else {
      const currentHistory = readHistory();
      currentHistory.unshift(historyItem);
      // Keep max 50 recent analyses
      writeHistory(currentHistory.slice(0, 50));
      if (activeUser) {
        activeUser.usedCount = (activeUser.usedCount || 0) + 1;
      }
    }

    res.json({
      success: true,
      data: result,
      record: historyItem,
      userPlan: activeUser ? formatUserResponse(activeUser) : null,
    });

  } catch (error) {
    console.error("Analysis error:", error);
    res.status(500).json({ error: `Analysis failed: ${error.message}` });
  }
});

// 📌 Auth: Send 6-digit OTP via SMTP
app.post("/api/auth/send-otp", async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }

    const code = String(crypto.randomInt(100000, 999999));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    if (mongooseConnected) {
      await OtpCode.deleteMany({ email });
      await OtpCode.create({ email, code, expiresAt });
    } else {
      memOtps.set(email, { code, attempts: 0, expiresAt: expiresAt.getTime() });
    }

    await sendOtpEmail(email, code);
    res.json({ success: true, message: `Verification OTP sent to ${email}` });
  } catch (error) {
    console.error("Send OTP error:", error);
    const status = error.code === "SMTP_NOT_CONFIGURED" ? 503 : 500;
    res.status(status).json({ error: error.message || "Failed to send OTP email." });
  }
});

// 📌 Auth: Verify 6-digit OTP
app.post("/api/auth/verify-otp", async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const code = String(req.body?.code || "").trim();
    if (!email || !code) {
      return res.status(400).json({ error: "Email and 6-digit OTP are required." });
    }

    if (mongooseConnected) {
      const otpDoc = await OtpCode.findOne({ email }).sort({ expiresAt: -1 });
      if (!otpDoc || otpDoc.expiresAt.getTime() < Date.now()) {
        return res.status(400).json({ error: "OTP expired or not found. Please request a new code." });
      }
      if (otpDoc.attempts >= 5) {
        return res.status(429).json({ error: "Too many incorrect attempts. Request a new OTP." });
      }
      if (otpDoc.code !== code) {
        otpDoc.attempts += 1;
        await otpDoc.save();
        return res.status(400).json({ error: "Invalid OTP code. Please check your email and try again." });
      }
      await OtpCode.deleteMany({ email });
    } else {
      const mem = memOtps.get(email);
      if (!mem || mem.expiresAt < Date.now()) {
        return res.status(400).json({ error: "OTP expired or not found. Please request a new code." });
      }
      if (mem.code !== code) {
        mem.attempts += 1;
        return res.status(400).json({ error: "Invalid OTP code. Please try again." });
      }
      memOtps.delete(email);
    }

    const user = await getOrCreateUser(email, { provider: "Email", emailVerified: true });
    user.emailVerified = true;
    if (mongooseConnected && user.save) await user.save();

    const formatted = formatUserResponse(user);
    res.json({
      success: true,
      user: formatted,
      needsName: !formatted.profileCompleted || !formatted.name,
    });
  } catch (error) {
    console.error("Verify OTP error:", error);
    res.status(500).json({ error: error.message || "OTP verification failed." });
  }
});

// 📌 Auth: Sync Google Login user & check if Name onboarding is needed
app.post("/api/auth/google-sync", async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const displayName = String(req.body?.name || "").trim();
    const photoURL = req.body?.photoURL || null;
    if (!email) {
      return res.status(400).json({ error: "Google account email is required." });
    }

    const user = await getOrCreateUser(email, {
      provider: "Google",
      emailVerified: true,
      photoURL,
    });
    user.emailVerified = true;
    if (photoURL && !user.photoURL) user.photoURL = photoURL;
    if (mongooseConnected && user.save) await user.save();

    const formatted = formatUserResponse(user);
    res.json({
      success: true,
      user: { ...formatted, suggestedName: formatted.name || displayName },
      needsName: !formatted.profileCompleted || !formatted.name,
    });
  } catch (error) {
    console.error("Google sync error:", error);
    res.status(500).json({ error: error.message || "Failed to sync Google user." });
  }
});

// 📌 Auth: Complete onboarding by saving user's Name
app.post("/api/auth/complete-profile", async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const name = String(req.body?.name || "").trim();
    const provider = req.body?.provider === "Google" ? "Google" : "Email";

    if (!email || !name) {
      return res.status(400).json({ error: "Email and full name are required." });
    }

    const user = await getOrCreateUser(email, { provider, emailVerified: true });
    user.name = name;
    user.profileCompleted = true;
    user.emailVerified = true;
    if (mongooseConnected && user.save) await user.save();

    res.json({ success: true, user: formatUserResponse(user) });
  } catch (error) {
    console.error("Complete profile error:", error);
    res.status(500).json({ error: error.message || "Failed to save profile." });
  }
});

// 📌 Plan & Quota endpoints
app.get("/api/plan", async (req, res) => {
  try {
    const email = String(req.query.email || "").trim().toLowerCase();
    if (!email) return res.status(400).json({ error: "Email is required." });

    const user = await getOrCreateUser(email);
    await evaluateQuota(user);
    res.json({ success: true, user: formatUserResponse(user) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/plan/activate", async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const planId = req.body?.planId;
    const cfg = PLAN_CONFIG[planId];
    if (!email || !cfg) {
      return res.status(400).json({ error: "Valid email and planId are required." });
    }

    const user = await getOrCreateUser(email);
    const now = new Date();
    user.planId = cfg.planId;
    user.usedCount = 0;
    user.maxAnalyses = cfg.maxAnalyses;
    user.retentionDays = cfg.retentionDays;
    user.activatedAt = now;
    user.planExpiresAt = cfg.unlimitedDays
      ? new Date(now.getTime() + cfg.unlimitedDays * 24 * 60 * 60 * 1000)
      : null;

    if (mongooseConnected && user.save) await user.save();
    res.json({ success: true, user: formatUserResponse(user) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 📌 /api/history — Retrieve saved analysis history (auto-pruning expired records)
app.get("/api/history", async (req, res) => {
  try {
    const userEmail = req.query.userEmail ? String(req.query.userEmail).trim().toLowerCase() : null;
    const retentionDays = Math.max(1, Number(req.query.retentionDays) || 15);
    const cutoffMs = Date.now() - retentionDays * 24 * 60 * 60 * 1000;

    if (mongooseConnected) {
      const nowDate = new Date();
      const pruneFilter = userEmail
        ? { userEmail, $or: [{ expiresAt: { $lte: nowDate } }, { timestamp: { $lt: cutoffMs } }] }
        : { expiresAt: { $lte: nowDate } };
      await AnalysisHistory.deleteMany(pruneFilter);

      const queryFilter = userEmail ? { userEmail } : {};
      const history = await AnalysisHistory.find(queryFilter).sort({ timestamp: -1 }).limit(50).lean();
      return res.json({ success: true, history });
    }

    let history = readHistory();
    history = history.filter((item) => !item.timestamp || item.timestamp >= cutoffMs);
    if (userEmail) {
      history = history.filter((item) => !item.userEmail || item.userEmail === userEmail);
    }
    writeHistory(history);
    res.json({ success: true, history });
  } catch (error) {
    console.error("Error fetching history:", error);
    res.status(500).json({ error: `Failed to load history: ${error.message}` });
  }
});

// 📌 /api/history/:id — Delete a specific analysis
app.delete("/api/history/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (mongooseConnected) {
      await AnalysisHistory.deleteOne({ id });
      const history = await AnalysisHistory.find().sort({ timestamp: -1 }).limit(50).lean();
      return res.json({ success: true, history });
    }
    let history = readHistory();
    history = history.filter(item => item.id !== id);
    writeHistory(history);
    res.json({ success: true, history });
  } catch (error) {
    console.error("Error deleting history item:", error);
    res.status(500).json({ error: `Failed to delete history item: ${error.message}` });
  }
});

// 📌 /api/chat — Career & Resume Assistant endpoint (Gemini when key configured)
app.post("/api/chat", async (req, res) => {
  try {
    const { prompt, context } = req.body || {};
    if (!prompt || !String(prompt).trim()) {
      return res.status(400).json({ error: "Prompt is required." });
    }
    const reply = await askAssistantWithGemini(prompt, context);
    if (!reply) {
      return res.status(503).json({ fallback: true, error: "Gemini API key not configured" });
    }
    res.json({ success: true, reply, engine: "Gemini AI" });
  } catch (error) {
    console.error("Chat assistant error:", error);
    res.status(500).json({ fallback: true, error: error.message });
  }
});

// 📌 /api/history — Clear all history
app.delete("/api/history", async (req, res) => {
  try {
    if (mongooseConnected) {
      await AnalysisHistory.deleteMany({});
    } else {
      writeHistory([]);
    }
    res.json({ success: true, history: [] });
  } catch (error) {
    console.error("Error clearing history:", error);
    res.status(500).json({ error: `Failed to clear history: ${error.message}` });
  }
});

const PORT = process.env.X_ZOHO_CATALYST_LISTEN_PORT || process.env.PORT || 5001;
let mongooseConnected = false;

function startServer(connected) {
  mongooseConnected = Boolean(connected);
  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`SmartHire Backend running on port ${PORT}`);
    console.log(`Engine: SmartHire Hybrid Engine v5 (Evidence-Verified, No API key needed)`);
    console.log(`History Storage: ${mongooseConnected ? "MongoDB" : HISTORY_FILE}`);
  });
  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") console.error(`Port ${PORT} already in use.`);
    else console.error("Server error:", err);
  });
}

connectDB()
  .then(startServer)
  .catch((err) => {
    console.warn("MongoDB startup fallback triggered:", err.message);
    startServer(false);
  });
