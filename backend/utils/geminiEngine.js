const { GoogleGenerativeAI } = require("@google/generative-ai");
const { analyzeResumeMatch } = require("./matchingEngine");

async function analyzeWithGemini(resumeText, jdText) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY not set in .env file");

  // Step 1: Run deterministic, evidence-verified skill extraction & matching first.
  // Never allow the LLM to invent missing skills that are absent from the JD.
  const deterministic = analyzeResumeMatch(resumeText, jdText);

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  // Truncate to stay well within token limits
  const truncate = (text, max) => text.length > max ? text.slice(0, max) + "..." : text;
  const resumeSnippet = truncate(resumeText, 3000);
  const jdSnippet = truncate(jdText, 2000);

  const prompt = `You are an expert ATS (Applicant Tracking System) and resume coach with 10+ years of experience in hiring.

Analyze the following RESUME against the JOB DESCRIPTION and return ONLY a valid JSON object.
Use ONLY the verified skills below when commenting on skill gaps—never invent skills not present in the JD.

VERIFIED MATCHED SKILLS: ${deterministic.matchedSkills.join(", ") || "None"}
VERIFIED MANDATORY MISSING SKILLS: ${deterministic.missingSkills.join(", ") || "None"}
VERIFIED PREFERRED/BONUS SKILLS MISSING: ${(deterministic.preferredSkills || []).join(", ") || "None"}

RESUME:
${resumeSnippet}

JOB DESCRIPTION:
${jdSnippet}

Return ONLY this JSON (no markdown, no extra text):
{
  "atsScore": <integer 0-100, how ATS-friendly the resume is>,
  "strengths": [<3 specific strengths of this resume for this role>],
  "improvements": [<3 specific actionable improvements grounded in the verified missing skills and resume metrics>],
  "summary": "<2-sentence professional verdict on this candidate's fit>",
  "experienceMatch": "<Strong|Partial|Weak>"
}`;

  const result = await model.generateContent(prompt);
  const raw = result.response.text();

  // Extract JSON from response
  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("Gemini returned unexpected format");

  const parsed = JSON.parse(jsonMatch[0]);
  const llmAts = Number(parsed.atsScore);
  const blendedAts = Number.isFinite(llmAts)
    ? Math.round(deterministic.atsScore * 0.6 + Math.min(100, Math.max(0, llmAts)) * 0.4)
    : deterministic.atsScore;

  return {
    ...deterministic,
    atsScore: blendedAts,
    strengths: Array.isArray(parsed.strengths) && parsed.strengths.length > 0
      ? parsed.strengths.slice(0, 4)
      : deterministic.strengths,
    improvements: Array.isArray(parsed.improvements) && parsed.improvements.length > 0
      ? parsed.improvements.slice(0, 4)
      : deterministic.improvements,
    summary: typeof parsed.summary === "string" && parsed.summary.trim()
      ? parsed.summary.trim()
      : deterministic.summary,
    experienceMatch: ["Strong", "Partial", "Weak"].includes(parsed.experienceMatch)
      ? parsed.experienceMatch
      : deterministic.experienceMatch,
    aiPowered: true,
    validated: true,
    engine: "SmartHire Hybrid AI (Gemini 1.5 Flash + Verified Engine v5)",
  };
}

async function askAssistantWithGemini(prompt, context = null) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

  const contextBlock = context
    ? `\nCandidate Context (latest resume analysis): Resume="${context.resumeName || "Resume"}", MatchScore=${context.matchScore ?? "N/A"}%, ATSScore=${context.atsScore ?? "N/A"}%, MatchedSkills=[${(context.matchedSkills || []).join(", ")}], MissingSkills=[${(context.missingSkills || []).join(", ")}].\n`
    : "";

  const fullPrompt =
    `You are SmartHire AI Career & Resume Assistant, an expert senior software engineer, technical interviewer, and ATS resume coach.\n` +
    `Answer clearly, concisely, and accurately with practical, actionable bullet points tailored directly to the user's question and technologies.\n` +
    contextBlock +
    `\nUser Question:\n${String(prompt).slice(0, 2000)}`;

  const result = await model.generateContent(fullPrompt);
  const text = result.response.text();
  return text ? text.trim() : null;
}

module.exports = { analyzeWithGemini, askAssistantWithGemini };
