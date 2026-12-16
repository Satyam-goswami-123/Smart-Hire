import { extractSkills, generateInterviewQuestions } from './matchingEngine.js';

const LEADING_VERB_REGEX = /^(?:i\s+)?(?:have\s+)?(?:worked\s+on|was\s+responsible\s+for|responsible\s+for|helped\s+(?:with|in|to)?|assisted\s+(?:with|in)?|handled|did|made|fixed|built|developed|created|implemented|designed|engineered|managed|used|created\s+a)\s+/i;

const SMALL_TALK_RULES = [
  {
    match: /^(?:hi|hello|hey|hii+|heyy+|hola|namaste|good\s+(?:morning|afternoon|evening)|how\s+are\s+you(?:\s+doing)?|what'?s\s+up|sup)[!?. ]*$/i,
    reply: () =>
      "Hi! I'm SmartHire AI. Choose any prompt below to analyze your latest resume, rewrite bullets, or prepare for interviews."
  },
  {
    match: /^(?:ok|okay|kk|k|alright|got\s+it|understood|noted|fine|sure|sounds\s+good|yep|yes|yeah|yup|cool|nice|great|awesome|good|perfect)[!?. ]*$/i,
    reply: () =>
      "Got it! Select one of the next suggested prompts below to continue."
  }
];

function cleanBulletSubject(rawInput) {
  let text = rawInput
    .replace(/^(?:please\s+)?(?:can you\s+)?(?:rewrite|rephrase|improve|polish|fix|optimize)\s*(?:this\s*(?:resume\s*)?(?:bullet|line|point)?\s*)?:?\s*/i, '')
    .trim();

  let prev;
  do {
    prev = text;
    text = text.replace(LEADING_VERB_REGEX, '').trim();
  } while (text !== prev);

  text = text.replace(/[.]+$/, '').trim();
  return text || 'backend APIs and database queries';
}

function getLatestAnalysisContext() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem('smarthire_analysis_history');
    if (!raw) return null;
    const list = JSON.parse(raw);
    if (Array.isArray(list) && list.length > 0) {
      return list[0];
    }
  } catch {
    return null;
  }
  return null;
}

function getAnalysisHelpers(latestAnalysis) {
  const resData = latestAnalysis?.fullData?.analysisResult || null;
  const resumeName = latestAnalysis?.resumeName || 'Your Resume';
  const jdTitle = latestAnalysis?.jobTitle || 'Target Role';
  const jdText = latestAnalysis?.fullData?.jd?.text || '';
  const matched = Array.isArray(resData?.matchedSkills) ? resData.matchedSkills : [];
  const missing = Array.isArray(resData?.missingSkills) ? resData.missingSkills : [];
  const jdSkills = jdText ? extractSkills(jdText) : Array.from(new Set([...matched, ...missing]));
  const primaryTech = missing[0] || jdSkills[0] || matched[0] || 'React';
  const stackPreview = (jdSkills.length > 0 ? jdSkills : [...missing, ...matched]).slice(0, 3);

  return {
    hasAnalysis: Boolean(resData),
    resData,
    resumeName,
    jdTitle,
    jdText,
    matched,
    missing,
    jdSkills,
    primaryTech,
    stackLabel: stackPreview.length > 0 ? stackPreview.join(', ') : 'React, Node.js, SQL'
  };
}

export function getInitialAnalysisPrompts(latestAnalysis = getLatestAnalysisContext()) {
  const ctx = getAnalysisHelpers(latestAnalysis);

  if (!ctx.hasAnalysis) {
    return [
      "How can I boost my ATS score from 70% to 90%+?",
      "Rewrite: Worked on backend APIs and fixed database issues",
      "Give me React and Node.js interview questions",
      "Write a resume summary for a Software Engineer",
      "How to add quantifiable metrics to resume bullets?",
      "How to handle salary negotiation?"
    ];
  }

  const missingPreview = ctx.missing.slice(0, 2).join(' & ');
  const prompts = [];

  if (ctx.missing.length > 0) {
    prompts.push(`How do I fix my missing skills (${missingPreview}) for ${ctx.resumeName}?`);
    prompts.push(`Rewrite bullet points to include ${missingPreview}`);
  } else {
    prompts.push(`Rewrite bullet points to strengthen ${ctx.stackLabel}`);
  }

  prompts.push(`How can I boost my ATS score (${ctx.resData.atsScore ?? 70}% → 90%+)?`);
  prompts.push(`Show my ATS checklist gaps & improvement roadmap`);
  prompts.push(`Generate interview questions for ${ctx.stackLabel}`);
  prompts.push(`What do recruiters see in ${ctx.resumeName}?`);

  return prompts;
}

export function getNextSuggestedPrompts(lastPrompt = '', latestAnalysis = getLatestAnalysisContext()) {
  const q = lastPrompt.toLowerCase();
  const ctx = getAnalysisHelpers(latestAnalysis);
  const missingPair = ctx.missing.slice(0, 2).join(' & ') || ctx.primaryTech;
  const matchedPair = ctx.matched.slice(0, 3).join(', ') || ctx.stackLabel;

  let candidates = [];

  if (/missing\s+skill|fix.*skill|keyword\s+replace/.test(q)) {
    candidates = [
      `Rewrite bullet points to include ${missingPair}`,
      `Show skill wording replacements for better ATS recognition`,
      `Show my ATS checklist gaps & improvement roadmap`,
      `Generate interview questions for ${ctx.primaryTech}`
    ];
  } else if (/ats|score|checklist|roadmap|boost/.test(q)) {
    candidates = [
      ctx.missing.length > 0
        ? `How do I fix my missing skills (${missingPair}) for ${ctx.resumeName}?`
        : `Show skill wording replacements for better ATS recognition`,
      `How to add quantifiable metrics to resume bullets?`,
      `Give me high-impact action verbs for my bullets`,
      `What do recruiters see in ${ctx.resumeName}?`
    ];
  } else if (/recruiter|strength|improvement/.test(q)) {
    candidates = [
      `Show my ATS checklist gaps & improvement roadmap`,
      `Write a tailored resume summary highlighting ${matchedPair}`,
      `Rewrite bullet points to include ${missingPair}`,
      `Generate interview questions for ${ctx.stackLabel}`
    ];
  } else if (/rewrite|bullet|metric|verb/.test(q)) {
    candidates = [
      `How to add quantifiable metrics to resume bullets?`,
      `Give me high-impact action verbs for my bullets`,
      `Write a tailored resume summary highlighting ${matchedPair}`,
      `What do recruiters see in ${ctx.resumeName}?`
    ];
  } else if (/system\s+design/.test(q)) {
    candidates = [
      `Behavioral STAR prep for ${ctx.primaryTech}`,
      `How to answer "Tell me about yourself" for ${ctx.jdTitle}?`,
      `How to handle salary negotiation?`,
      `Generate interview questions for ${ctx.stackLabel}`
    ];
  } else if (/behavioral|star|tell\s+me\s+about\s+yourself/.test(q)) {
    candidates = [
      `Show System Design questions for ${ctx.stackLabel}`,
      `How to answer "Why should we hire you?"`,
      `How to handle salary negotiation?`,
      `Write a LinkedIn recruiter outreach message`
    ];
  } else if (/interview|question/.test(q)) {
    candidates = [
      `Show System Design questions for ${ctx.stackLabel}`,
      `Behavioral STAR prep for ${ctx.primaryTech}`,
      `How to answer "Tell me about yourself" for ${ctx.jdTitle}?`,
      `How to handle salary negotiation?`
    ];
  } else if (/summary|cover\s+letter|outreach|salary|negotiat/.test(q)) {
    candidates = [
      `Write a tailored cover letter for ${ctx.jdTitle}`,
      `Write a LinkedIn recruiter outreach message`,
      `Generate interview questions for ${ctx.stackLabel}`,
      `How to handle salary negotiation?`
    ];
  } else {
    candidates = getInitialAnalysisPrompts(latestAnalysis);
  }

  // Filter out the prompt just clicked so suggestions always move forward
  return candidates.filter(p => p.toLowerCase() !== q).slice(0, 4);
}

export function generateAssistantResponse(input, latestAnalysis = getLatestAnalysisContext()) {
  const clean = input.trim();
  const query = clean.toLowerCase();
  const ctx = getAnalysisHelpers(latestAnalysis);

  for (const rule of SMALL_TALK_RULES) {
    if (rule.match.test(clean)) {
      return rule.reply();
    }
  }

  const detectedSkills = extractSkills(clean);
  const stackText = detectedSkills.length > 0 ? detectedSkills.slice(0, 4).join(', ') : ctx.stackLabel;

  // 1. ATS Checklist Gaps & Improvement Roadmap (personalized from latest analysis)
  if (/checklist\s+gap|improvement\s+roadmap|roadmap/.test(query)) {
    if (ctx.hasAnalysis) {
      const checklistItems = ctx.resData.checklist?.items || [];
      const failed = checklistItems.filter(i => !i.ok).map(i => i.text);
      const passed = checklistItems.filter(i => i.ok).map(i => i.text);
      const roadmap = ctx.resData.roadmap;

      return (
        `ATS Checklist & Roadmap for ${ctx.resumeName}:\n\n` +
        `• Current Match: ${ctx.resData.matchScore}% → Expected After Fixes: ${roadmap?.expectedScore ?? Math.min(98, (ctx.resData.matchScore || 0) + 16)}% (${roadmap?.totalGain || '+16%'})\n` +
        `• Passed (${passed.length}): ${passed.join(', ') || 'None yet'}\n` +
        `• Gaps to Fix (${failed.length}): ${failed.join(', ') || 'None—great formatting!'}\n\n` +
        (roadmap?.steps?.length > 0
          ? `Step-by-Step Plan:\n` + roadmap.steps.map(s => `${s.step}. ${s.action} (${s.gain})`).join('\n')
          : '')
      );
    }
    return (
      `ATS Checklist Essentials:\n\n` +
      `1. Complete sections: Contact Info, Summary, Skills, Experience, Projects, Education.\n` +
      `2. Clickable LinkedIn & GitHub URLs.\n` +
      `3. At least 3 strong action verbs and 2+ quantifiable metrics (%, ms, users).\n` +
      `4. Run an analysis in "New Analysis" to get your exact personal roadmap.`
    );
  }

  // 2. What Recruiters See (Strengths & Improvements from latest analysis)
  if (/what\s+do\s+recruiters\s+see|recruiter/.test(query) && !/outreach|message/.test(query)) {
    if (ctx.hasAnalysis) {
      const strengths = ctx.resData.strengths || [];
      const improvements = ctx.resData.improvements || [];
      return (
        `Recruiter Perspective on ${ctx.resumeName}:\n\n` +
        `Strengths:\n` +
        (strengths.length > 0 ? strengths.map(s => `✓ ${s}`).join('\n') : `✓ Clear baseline structure`) +
        `\n\nAreas to Improve:\n` +
        (improvements.length > 0 ? improvements.map(i => `✕ ${i}`).join('\n') : `✕ Add more role-specific metrics and JD keywords`)
      );
    }
  }

  // 3. Skill Wording Replacements
  if (/skill\s+wording\s+replacement|skill\s+replacement/.test(query)) {
    const replacements = ctx.resData?.skillReplacements || [
      { current: 'React', suggested: 'React.js / Next.js (Hooks, SSR & Performance Optimization)' },
      { current: 'JavaScript', suggested: 'Modern JavaScript (ES6+, Async Patterns & TypeScript)' },
      { current: 'SQL', suggested: 'Relational Databases & SQL Query Optimization' }
    ];
    return (
      `Recommended Skill Wording Upgrades:\n\n` +
      replacements.map(r => `• ${r.current} → ${r.suggested}`).join('\n') +
      `\n\nTip: Use the expanded phrasing in your Skills section and inside project bullets for stronger ATS matching.`
    );
  }

  // 4. Fix Missing Skills from Latest Analysis
  if (/fix.*missing\s+skill|missing\s+skill/.test(query)) {
    if (ctx.hasAnalysis && ctx.missing.length > 0) {
      const topMissing = ctx.missing.slice(0, 5);
      return (
        `How to Close Missing Skill Gaps in ${ctx.resumeName}:\n\n` +
        `• Current Match Score: ${ctx.resData.matchScore}% (Matched: ${ctx.matched.join(', ') || 'None yet'})\n` +
        `• Missing JD Skills: ${topMissing.join(', ')}\n\n` +
        `Action Plan:\n` +
        `1. Add skills you actually know to your Skills section using the exact JD spelling.\n` +
        `2. Weave ${topMissing.slice(0, 2).join(' and ')} into 1–2 project or experience bullets with a concrete result.\n` +
        `3. If you're missing ${topMissing[0]} completely, build a small focused feature or mini-project using it and link the GitHub repo.`
      );
    }
  }

  // 5. Quantifiable Metrics Guide
  if (/quantifiable\s+metric|add\s+metric/.test(query)) {
    return (
      `How to Add Quantifiable Metrics to Weak Bullets:\n\n` +
      `Use the formula: [Action Verb] + [What You Built (${stackText})] + [By How Much / Scale]\n\n` +
      `Examples:\n` +
      `• Performance: "Optimized SQL queries and API caching, cutting response latency by 42% (from 480ms to 280ms)."\n` +
      `• Scale: "Built RESTful backend serving 10,000+ monthly active users with 99.9% uptime."\n` +
      `• Efficiency: "Automated CI/CD test pipeline, reducing manual QA regression time by 5 hours per sprint."`
    );
  }

  // 6. System Design Questions
  if (/system\s+design/.test(query)) {
    const qs = generateInterviewQuestions(ctx.jdSkills, ctx.matched, ctx.missing, ctx.jdText);
    return (
      `System Design Prep (${ctx.stackLabel}):\n\n` +
      qs['System Design'].slice(0, 4).map((q, i) => `${i + 1}. ${q}`).join('\n') +
      `\n\nStructure every answer with: Requirements & Scale → High-Level Architecture → Database & Caching → Bottlenecks & Tradeoffs.`
    );
  }

  // 7. Behavioral STAR Prep
  if (/behavioral|star\s+prep/.test(query)) {
    const qs = generateInterviewQuestions(ctx.jdSkills, ctx.matched, ctx.missing, ctx.jdText);
    return (
      `Behavioral Interview Prep (STAR Framework):\n\n` +
      qs.Behavioral.slice(0, 4).map((q, i) => `${i + 1}. ${q}`).join('\n') +
      `\n\nHow to answer each (STAR):\n• Situation (15%) → Task (15%) → Action YOU took (50%) → Measurable Result (20%).`
    );
  }

  // 8. Tell Me About Yourself / Why Hire You / Summary / Cover Letter / Outreach / Salary
  if (/tell\s+me\s+about\s+yourself/.test(query)) {
    return (
      `60-Second "Tell Me About Yourself" Script (${ctx.jdTitle}):\n\n` +
      `1. Present: "I'm a Software Developer focused on ${ctx.matched.length > 0 ? ctx.matched.slice(0, 3).join(', ') : ctx.stackLabel}."\n` +
      `2. Proof: "In my recent work (${ctx.resumeName}), I built and optimized production features, improving reliability and response speed."\n` +
      `3. Fit: "I'm excited about this role because it aligns closely with ${ctx.stackLabel}, and I'm eager to ramp up fast on ${ctx.missing[0] || 'your core stack'}."`
    );
  }

  if (/why\s+should\s+we\s+hire/.test(query)) {
    return (
      `How to Answer "Why Should We Hire You?":\n\n` +
      `1. Direct Stack Alignment: Hands-on experience with ${ctx.matched.slice(0, 3).join(', ') || ctx.stackLabel}.\n` +
      `2. Proven Ownership: Ability to build end-to-end features, debug bottlenecks, and ship clean code.\n` +
      `3. Fast Learner: Ready to bridge remaining gaps (${ctx.missing.slice(0, 2).join(', ') || 'new tools'}) quickly and contribute from week one.`
    );
  }

  if (/salary|negotiat/.test(query)) {
    return (
      `Salary Negotiation Playbook:\n\n` +
      `1. Ask the range early: "Could you share the budgeted compensation range for this role?"\n` +
      `2. Anchor with market data + value: Highlight your impact and skills in ${ctx.stackLabel}.\n` +
      `3. Negotiate total comp: Base pay, signing bonus, annual bonus, equity, and learning stipends.\n` +
      `4. Script: "I'm excited to join the team. Given the role scope and my experience in ${ctx.stackLabel}, is there flexibility to bring the base closer to [Target X]?"`
    );
  }

  if (/outreach|referral|cold\s+(?:email|dm|message)/.test(query)) {
    return (
      `LinkedIn Recruiter / Referral Outreach Template:\n\n` +
      `"Hi [Name], I noticed the ${ctx.jdTitle} opening at [Company]. I have hands-on experience in ${ctx.matched.slice(0, 3).join(', ') || ctx.stackLabel} and recently shipped [1-line project + metric].\n\n` +
      `I'd love to be considered or referred for the role. Resume: [Link]. Thank you!"`
    );
  }

  if (/cover\s+letter/.test(query)) {
    return (
      `Tailored Cover Letter (${ctx.jdTitle}):\n\n` +
      `Dear Hiring Manager,\n\n` +
      `I am excited to apply for the ${ctx.jdTitle} position. My background includes hands-on development with ${ctx.matched.slice(0, 3).join(', ') || ctx.stackLabel}, focused on clean architecture, performance optimization, and reliable delivery.\n\n` +
      `Recently, I built [Project Name] where I improved system efficiency and delivered measurable user impact. I would welcome the opportunity to bring this ownership to your team.\n\n` +
      `Sincerely,\n[Your Name]`
    );
  }

  if (/summary/.test(query)) {
    const highlight = ctx.matched.length > 0 ? ctx.matched.slice(0, 4).join(', ') : stackText;
    return (
      `Tailored Resume Summary (${ctx.resumeName}):\n\n` +
      `"Results-driven Software Developer skilled in ${highlight}. Experienced in building scalable applications, optimizing database and API performance, and shipping clean, tested code—delivering measurable improvements in speed and reliability."\n\n` +
      `Tip: Place this 2–3 line summary right under your contact header and mirror top JD keywords${ctx.missing.length > 0 ? ` (${ctx.missing.slice(0, 2).join(', ')})` : ''}.`
    );
  }

  // 9. Technical Interview Questions (JD/context aware)
  if (/interview|question/.test(query)) {
    const targetSkills = detectedSkills.length > 0 ? detectedSkills : ctx.jdSkills;
    const qs = generateInterviewQuestions(targetSkills, ctx.matched, ctx.missing, ctx.jdText || clean);
    const label = targetSkills.length > 0 ? targetSkills.slice(0, 4).join(', ') : 'Software Engineering';

    return (
      `Targeted Interview Questions (${label}):\n\n` +
      `Technical:\n` +
      qs.Technical.slice(0, 5).map((q, i) => `${i + 1}. ${q}`).join('\n') +
      `\n\nSystem Design:\n` +
      qs['System Design'].slice(0, 2).map((q, i) => `${i + 1}. ${q}`).join('\n')
    );
  }

  // 10. Action Verbs (check before generic "bullet" rewrite match)
  if (/verb|action\s+word/.test(query)) {
    return (
      `High-Impact Action Verbs:\n\n` +
      `• Engineering: Architected, Engineered, Built, Designed, Implemented, Developed\n` +
      `• Performance: Optimized, Accelerated, Streamlined, Reduced, Automated, Refactored\n` +
      `• Ownership: Spearheaded, Led, Mentored, Orchestrated, Coordinated, Delivered\n\n` +
      `Replace weak phrases: "Worked on" → "Engineered", "Fixed bugs" → "Resolved root-cause defects", "Helped" → "Collaborated on".`
    );
  }

  // 11. Bullet Point Rewrite (including missing-skill weaving!)
  if (/rewrite|bullet|worked\s+on/.test(query)) {
    if (/include/.test(query) && ctx.missing.length > 0) {
      const targetMissing = ctx.missing.slice(0, 2).join(' and ');
      return (
        `Tailored Bullet Rewrites Incorporating ${targetMissing}:\n\n` +
        `1. Feature & Reliability:\n` +
        `• Designed and implemented scalable backend services using ${targetMissing}, improving API reliability to 99.9% and cutting response latency by 35%.\n\n` +
        `2. Database & Optimization:\n` +
        `• Built data-driven modules with ${targetMissing} and indexed queries, supporting 10k+ requests/day with 40% faster execution.\n\n` +
        `3. Testing & Delivery:\n` +
        `• Integrated automated testing and CI/CD workflows around ${targetMissing}, reducing production defects by 30%.\n\n` +
        `Tip: Only add keywords you have practiced or implemented in a project, and replace sample metrics with your own numbers.`
      );
    }

    const subject = cleanBulletSubject(clean);
    const techClause = stackText && !detectedSkills.some(s => subject.toLowerCase().includes(s.toLowerCase()))
      ? ` using ${stackText}`
      : '';

    return (
      `Stronger Resume Bullet Options:\n\n` +
      `1. Performance Impact:\n` +
      `• Engineered ${subject}${techClause}, reducing response latency by 38% and eliminating recurring bottlenecks.\n\n` +
      `2. Scale & Reliability:\n` +
      `• Architected and maintained ${subject}${techClause} with automated testing, achieving 99.9% uptime across 10k+ active users.\n\n` +
      `3. Delivery & Quality:\n` +
      `• Streamlined ${subject}${techClause}, cutting manual debugging effort by 30% and accelerating feature releases.`
    );
  }

  // 12. ATS Score Boost
  if (/ats|score|boost/.test(query)) {
    if (ctx.hasAnalysis) {
      const missingTech = ctx.missing.slice(0, 5);
      const imps = ctx.resData.improvements || [];
      return (
        `ATS Boost Plan for ${ctx.resumeName} (Current ATS: ${ctx.resData.atsScore}% | Match: ${ctx.resData.matchScore}%):\n\n` +
        (missingTech.length > 0
          ? `1. Add Missing JD Keywords: ${missingTech.join(', ')} in both Skills and Project bullets.\n`
          : `1. Keyword Match: Core keywords already match well!\n`) +
        `2. Quantify Bullets: Add measurable metrics (%, ms, users) to your projects and experience.\n` +
        (imps.length > 0 ? `3. Key Audit Fixes:\n${imps.slice(0, 3).map(i => `   • ${i}`).join('\n')}` : '')
      );
    }

    return (
      `How to Boost Your ATS Score from 70% to 90%+:\n\n` +
      `1. Mirror exact JD keywords in both Skills and Experience/Project bullets.\n` +
      `2. Add quantifiable metrics to 60%+ of bullets (%, ms, users, scale).\n` +
      `3. Include LinkedIn & GitHub links and standard section headers in a single-column PDF.`
    );
  }

  // 13. What is React (for default prompt)
  if (/what\s+is\s+react/.test(query)) {
    return (
      `React (React.js) is an open-source JavaScript library created by Meta for building fast, component-based user interfaces.\n\n` +
      `Key concepts:\n` +
      `• Components & Props: Reusable UI blocks receiving read-only inputs.\n` +
      `• State & Hooks (\`useState\`, \`useEffect\`, \`useMemo\`): Manage dynamic data and lifecycle side effects.\n` +
      `• Virtual DOM: Diffs UI state updates efficiently so only changed DOM nodes re-render.`
    );
  }

  return (
    `Guidance for ${ctx.resumeName}:\n\n` +
    `• Focus on matching JD keywords (${ctx.missing.slice(0, 3).join(', ') || ctx.stackLabel}) with measurable bullet results.\n` +
    `• Click one of the suggested follow-up prompts below to dive deeper.`
  );
}

export async function askAssistantSmart({
  prompt,
  latestAnalysis = getLatestAnalysisContext()
}) {
  const reply = generateAssistantResponse(prompt, latestAnalysis);
  const nextPrompts = getNextSuggestedPrompts(prompt, latestAnalysis);
  return { reply, nextPrompts };
}
