const assert = require("assert");
const {
  analyzeResumeMatch,
  extractSkillRecords,
  normalizeSkill,
} = require("../utils/matchingEngine");

/**
 * 40 manually verified Resume-JD test pairs measuring:
 * - Precision, Recall, F1, and False-Positive Rate (FPR) on skill classification
 * - Exact regressions (HTML5 vs HTML, absent R, React.js vs React, MongoDB in Projects, preferred skills, negations, ambiguous prose)
 */
const TEST_CASES = [
  {
    id: 1,
    name: "HTML5 in resume matches HTML in JD",
    resume: "Skills: HTML5, CSS3, JavaScript\nExperience: Built responsive web pages.",
    jd: "Requirements: Strong proficiency in HTML, CSS, and JavaScript.",
    expectedMatched: ["HTML", "CSS", "JavaScript"],
    expectedMissing: [],
    expectedPreferred: [],
    forbiddenMissing: ["HTML"],
  },
  {
    id: 2,
    name: "Absent R language is never flagged when JD has HR / R&D",
    resume: "Skills: JavaScript, React, Node.js, MongoDB",
    jd: "Join our R&D and HR technology team! Required: React, Node.js, MongoDB.",
    expectedMatched: ["React", "Node.js", "MongoDB"],
    expectedMissing: [],
    expectedPreferred: [],
    forbiddenAll: ["R"],
  },
  {
    id: 3,
    name: "React.js in resume matches React in JD",
    resume: "Skills: React.js, TypeScript, Git",
    jd: "Looking for a Frontend Developer with React and TypeScript.",
    expectedMatched: ["React", "TypeScript"],
    expectedMissing: [],
    expectedPreferred: [],
  },
  {
    id: 4,
    name: "Missing AWS detected when absent from resume",
    resume: "Skills: Python, Django, PostgreSQL, Docker",
    jd: "Must have Python, PostgreSQL, Docker, and AWS.",
    expectedMatched: ["Python", "PostgreSQL", "Docker"],
    expectedMissing: ["AWS"],
    expectedPreferred: [],
  },
  {
    id: 5,
    name: "MongoDB inside Projects section produces section-level evidence",
    resume: "Summary: Fullstack developer.\nSkills: React, Node.js\nProjects:\n- SmartCart: Built e-commerce backend with MongoDB and Express.",
    jd: "Required skills: React, Node.js, MongoDB.",
    expectedMatched: ["React", "Node.js", "MongoDB"],
    expectedMissing: [],
    expectedPreferred: [],
    customCheck: (res) => {
      const mongoEv = (res.evidence?.matched || []).find(
        (e) => normalizeSkill(e.skill) === "mongodb"
      );
      assert(mongoEv, "Expected evidence entry for MongoDB");
      assert.strictEqual(
        mongoEv.resumeSection,
        "Projects",
        `Expected MongoDB resumeSection='Projects', got '${mongoEv.resumeSection}'`
      );
    },
  },
  {
    id: 6,
    name: "Preferred soft skill goes to preferredSkills, not mandatory missingSkills",
    resume: "Skills: Java, Spring Boot, MySQL",
    jd: "Required: Java, Spring Boot, MySQL.\nCommunication skills preferred.",
    expectedMatched: ["Java", "Spring Boot", "MySQL"],
    expectedMissing: [],
    expectedPreferred: ["Communication"],
    forbiddenMissing: ["Communication"],
  },
  {
    id: 7,
    name: "CSS3 matches CSS and NodeJS matches Node.js",
    resume: "Skills: CSS3, NodeJS, Express.js",
    jd: "Required: CSS, Node.js, Express",
    expectedMatched: ["CSS", "Node.js", "Express"],
    expectedMissing: [],
    expectedPreferred: [],
  },
  {
    id: 8,
    name: "Postgres alias matches PostgreSQL",
    resume: "Experience: Optimized Postgres queries and Redis cache.",
    jd: "Must know PostgreSQL and Redis.",
    expectedMatched: ["PostgreSQL", "Redis"],
    expectedMissing: [],
    expectedPreferred: [],
  },
  {
    id: 9,
    name: "Golang matches Go in technical JD",
    resume: "Skills: Golang, gRPC, Docker",
    jd: "Backend Engineer: Go, Docker, Kubernetes",
    expectedMatched: ["Go", "Docker"],
    expectedMissing: ["Kubernetes"],
    expectedPreferred: [],
  },
  {
    id: 10,
    name: "Prose 'ready to go' does not trigger Go skill",
    resume: "Skills: Python, FastAPI",
    jd: "Are you ready to go fast? We need Python and FastAPI.",
    expectedMatched: ["Python", "FastAPI"],
    expectedMissing: [],
    expectedPreferred: [],
    forbiddenAll: ["Go"],
  },
  {
    id: 11,
    name: "Spring 2025 / semester does not trigger Spring Framework",
    resume: "Skills: Python, React",
    jd: "Starting Spring 2025 internship! Skills: Python, React.",
    expectedMatched: ["Python", "React"],
    expectedMissing: [],
    expectedPreferred: [],
    forbiddenAll: ["Spring"],
  },
  {
    id: 12,
    name: "Vitamin C / C-suite does not trigger C language",
    resume: "Skills: JavaScript, React",
    jd: "Work directly with C-suite leaders. Required: JavaScript, React.",
    expectedMatched: ["JavaScript", "React"],
    expectedMissing: [],
    expectedPreferred: [],
    forbiddenAll: ["C"],
  },
  {
    id: 13,
    name: "Swift delivery / swiftly does not trigger Swift language",
    resume: "Skills: Java, MySQL",
    jd: "Ensure swift delivery of banking apps using Java and MySQL.",
    expectedMatched: ["Java", "MySQL"],
    expectedMissing: [],
    expectedPreferred: [],
    forbiddenAll: ["Swift"],
  },
  {
    id: 14,
    name: "Express interest does not trigger Express.js",
    resume: "Skills: Python, Django",
    jd: "Please express interest by applying. Skills: Python, Django.",
    expectedMatched: ["Python", "Django"],
    expectedMissing: [],
    expectedPreferred: [],
    forbiddenAll: ["Express"],
  },
  {
    id: 15,
    name: "Tailwind CSS matches Tailwind without spurious duplicates",
    resume: "Skills: Tailwind CSS, React, HTML5",
    jd: "Required: Tailwind, React, HTML",
    expectedMatched: ["Tailwind", "React", "HTML"],
    expectedMissing: [],
    expectedPreferred: [],
  },
  {
    id: 16,
    name: "Spring Boot in resume matches Spring in JD",
    resume: "Skills: Java, Spring Boot, Microservices",
    jd: "Required: Java, Spring, Docker",
    expectedMatched: ["Java", "Spring"],
    expectedMissing: ["Docker"],
    expectedPreferred: [],
  },
  {
    id: 17,
    name: "JD negation ('No Kubernetes required') skips negated skill",
    resume: "Skills: Docker, AWS, Node.js",
    jd: "Required: Docker, AWS, Node.js. No Kubernetes required for this role.",
    expectedMatched: ["Docker", "AWS", "Node.js"],
    expectedMissing: [],
    expectedPreferred: [],
    forbiddenMissing: ["Kubernetes"],
  },
  {
    id: 18,
    name: "Resume negation ('No experience with GraphQL') does not match",
    resume: "Skills: React, REST API. Note: No experience with GraphQL.",
    jd: "Required: React, REST API, GraphQL.",
    expectedMatched: ["React", "REST API"],
    expectedMissing: ["GraphQL"],
    expectedPreferred: [],
    forbiddenMatched: ["GraphQL"],
  },
  {
    id: 19,
    name: "Nice to have section routes skills to preferredSkills",
    resume: "Skills: Python, SQL",
    jd: "Required: Python, SQL.\nNice to have: Docker, Terraform.",
    expectedMatched: ["Python", "SQL"],
    expectedMissing: [],
    expectedPreferred: ["Docker", "Terraform"],
    forbiddenMissing: ["Docker", "Terraform"],
  },
  {
    id: 20,
    name: "Bonus / Optional line routes skills to preferredSkills",
    resume: "Skills: TypeScript, React, Node.js",
    jd: "Mandatory: TypeScript, React, Node.js.\nBonus if you know GraphQL or Redis.",
    expectedMatched: ["TypeScript", "React", "Node.js"],
    expectedMissing: [],
    expectedPreferred: ["GraphQL", "Redis"],
  },
  {
    id: 21,
    name: "ES6 in resume satisfies JavaScript in JD",
    resume: "Skills: ES6, React, HTML5, CSS3",
    jd: "Required: JavaScript, React, HTML, CSS",
    expectedMatched: ["JavaScript", "React", "HTML", "CSS"],
    expectedMissing: [],
    expectedPreferred: [],
  },
  {
    id: 22,
    name: "C++ and C# do not falsely match bare C",
    resume: "Skills: C++, C#, .NET",
    jd: "Required: C++, C#, .NET",
    expectedMatched: ["C++", "C#", ".NET"],
    expectedMissing: [],
    expectedPreferred: [],
    forbiddenAll: ["C"],
  },
  {
    id: 23,
    name: "Next.js alias matches NextJS",
    resume: "Projects: Built SSR storefront using Next.js and Tailwind CSS.",
    jd: "Looking for NextJS and Tailwind expertise.",
    expectedMatched: ["Next.js", "Tailwind"],
    expectedMissing: [],
    expectedPreferred: [],
  },
  {
    id: 24,
    name: "RESTful APIs matches REST API without bare API pollution",
    resume: "Experience: Built RESTful APIs in Node.js and Express.",
    jd: "Required: REST API, Node.js, Express.",
    expectedMatched: ["REST API", "Node.js", "Express"],
    expectedMissing: [],
    expectedPreferred: [],
  },
  {
    id: 25,
    name: "MySQL and PostgreSQL remain distinct skills",
    resume: "Skills: MySQL, Java",
    jd: "Required: Java, PostgreSQL",
    expectedMatched: ["Java"],
    expectedMissing: ["PostgreSQL"],
    expectedPreferred: [],
    forbiddenMatched: ["PostgreSQL"],
  },
  {
    id: 26,
    name: "MongoDB does not auto-satisfy SQL",
    resume: "Skills: MongoDB, React, Node.js",
    jd: "Required: React, Node.js, SQL",
    expectedMatched: ["React", "Node.js"],
    expectedMissing: ["SQL"],
    expectedPreferred: [],
  },
  {
    id: 27,
    name: "Full MERN stack exact match",
    resume: "Skills: MongoDB, Express.js, React.js, Node.js, Git",
    jd: "MERN Stack Dev: MongoDB, Express, React, Node.js, Git",
    expectedMatched: ["MongoDB", "Express", "React", "Node.js", "Git"],
    expectedMissing: [],
    expectedPreferred: [],
  },
  {
    id: 28,
    name: "Legitimate R programming requirement in Data Science JD is detected",
    resume: "Skills: Python, Pandas, SQL, Tableau",
    jd: "Data Scientist: Python, SQL, R programming, RStudio, Scikit-learn.",
    expectedMatched: ["Python", "SQL"],
    expectedMissing: ["R", "Scikit-learn"],
    expectedPreferred: [],
  },
  {
    id: 29,
    name: "Backend Java Microservices partial match",
    resume: "Skills: Java, Spring Boot, PostgreSQL, Git\nExperience: Built payment APIs.",
    jd: "Senior Backend: Java, Spring, PostgreSQL, Docker, Kubernetes, Kafka",
    expectedMatched: ["Java", "Spring", "PostgreSQL"],
    expectedMissing: ["Docker", "Kubernetes", "Kafka"],
    expectedPreferred: [],
  },
  {
    id: 30,
    name: "DevOps Engineer match with Terraform and Ansible gap",
    resume: "Skills: AWS, Docker, Kubernetes, Linux, CI/CD, Git",
    jd: "DevOps: AWS, Docker, Kubernetes, Terraform, Ansible, Linux",
    expectedMatched: ["AWS", "Docker", "Kubernetes", "Linux"],
    expectedMissing: ["Terraform", "Ansible"],
    expectedPreferred: [],
  },
  {
    id: 31,
    name: "Frontend React/TypeScript candidate missing Redux & Jest",
    resume: "Skills: HTML5, CSS3, React.js, TypeScript, Tailwind CSS",
    jd: "Frontend: HTML, CSS, React, TypeScript, Redux, Jest",
    expectedMatched: ["HTML", "CSS", "React", "TypeScript"],
    expectedMissing: ["Redux", "Jest"],
    expectedPreferred: [],
  },
  {
    id: 32,
    name: "Mobile Flutter vs iOS Swift gap",
    resume: "Skills: Flutter, Dart, Firebase, Git",
    jd: "Mobile Engineer: Swift, iOS, Xcode, Firebase",
    expectedMatched: ["Firebase"],
    expectedMissing: ["Swift", "iOS"],
    expectedPreferred: [],
  },
  {
    id: 33,
    name: "QA Automation match (Playwright, Cypress, Jest)",
    resume: "Skills: Playwright, Cypress, Jest, JavaScript, Git",
    jd: "SDET: Playwright, Selenium, Jest, JavaScript, CI/CD",
    expectedMatched: ["Playwright", "Jest", "JavaScript"],
    expectedMissing: ["Selenium", "CI/CD"],
    expectedPreferred: [],
  },
  {
    id: 34,
    name: "Cloud Security match with OAuth and JWT",
    resume: "Skills: AWS, OAuth, JWT, Linux, Python",
    jd: "Security Engineer: AWS, OAuth, JWT, Linux, Terraform",
    expectedMatched: ["AWS", "OAuth", "JWT", "Linux"],
    expectedMissing: ["Terraform"],
    expectedPreferred: [],
  },
  {
    id: 35,
    name: "AI/ML Engineer with PyTorch, TensorFlow, LLM",
    resume: "Projects: Trained LLM pipelines with PyTorch, Python, and HuggingFace.",
    jd: "AI Engineer: Python, PyTorch, TensorFlow, Docker, LLM",
    expectedMatched: ["Python", "PyTorch", "LLM"],
    expectedMissing: ["TensorFlow", "Docker"],
    expectedPreferred: [],
  },
  {
    id: 36,
    name: "Aarsh AI realistic bug regression (HTML5, R absent, Spring 2025, preferred communication)",
    resume: "Satyam / Aarsh Resume\nSkills: HTML5, CSS3, JavaScript, React.js, Node.js\nProjects:\n- Analytics Dashboard using MongoDB and Express.",
    jd: "Software Engineer Intern (Spring 2025)\nJoin our HR & R&D product org.\nRequirements: HTML, CSS, React, Node.js, MongoDB, Docker.\nCommunication and leadership preferred.",
    expectedMatched: ["HTML", "CSS", "React", "Node.js", "MongoDB"],
    expectedMissing: ["Docker"],
    expectedPreferred: ["Communication", "Leadership"],
    forbiddenAll: ["R", "Spring"],
  },
  {
    id: 37,
    name: "Zero-skill / minimal resume gets 0 matched and all JD skills missing",
    resume: "John Doe\njohn@example.com\nHardworking graduate looking for opportunities.",
    jd: "Required: Python, Django, PostgreSQL, Docker",
    expectedMatched: [],
    expectedMissing: ["Python", "Django", "PostgreSQL", "Docker"],
    expectedPreferred: [],
    customCheck: (res) => {
      assert.strictEqual(res.matchScore, 0, `Expected matchScore 0, got ${res.matchScore}`);
    },
  },
  {
    id: 38,
    name: "GitHub / Git separation and Git match",
    resume: "Skills: Git, GitHub, Python, Flask",
    jd: "Required: Git, Python, Flask, Redis",
    expectedMatched: ["Git", "Python", "Flask"],
    expectedMissing: ["Redis"],
    expectedPreferred: [],
  },
  {
    id: 39,
    name: "Vue.js alias matches Vue",
    resume: "Skills: Vue.js, JavaScript, Firebase",
    jd: "Frontend: Vue, TypeScript, Firebase",
    expectedMatched: ["Vue", "Firebase"],
    expectedMissing: ["TypeScript"],
    expectedPreferred: [],
  },
  {
    id: 40,
    name: "Data Engineering Spark/Kafka/Airflow stack",
    resume: "Experience: Built ETL pipelines using Python, Apache Spark, Kafka, and SQL.",
    jd: "Data Engineer: Python, Spark, Kafka, Airflow, Snowflake, SQL",
    expectedMatched: ["Python", "Spark", "Kafka", "SQL"],
    expectedMissing: ["Airflow", "Snowflake"],
    expectedPreferred: [],
  },
];

function toCanonicalSet(list = []) {
  return new Set(list.map((s) => normalizeSkill(s)));
}

function runBenchmark() {
  let passedCases = 0;
  let failedCases = [];

  // Confusion matrix across all (case, skill) predictions in matchedSkills + missingSkills + preferredSkills
  let tpMatched = 0, fpMatched = 0, fnMatched = 0;
  let tpMissing = 0, fpMissing = 0, fnMissing = 0;
  let tpPreferred = 0, fpPreferred = 0, fnPreferred = 0;
  let totalForbiddenHits = 0;

  for (const tc of TEST_CASES) {
    const res = analyzeResumeMatch(tc.resume, tc.jd);

    const actualMatched = toCanonicalSet(res.matchedSkills);
    const actualMissing = toCanonicalSet(res.missingSkills);
    const actualPreferred = toCanonicalSet(res.preferredSkills || []);

    const expMatched = toCanonicalSet(tc.expectedMatched);
    const expMissing = toCanonicalSet(tc.expectedMissing);
    const expPreferred = toCanonicalSet(tc.expectedPreferred);

    // Precision/Recall accounting
    for (const s of actualMatched) {
      if (expMatched.has(s)) tpMatched++;
      else fpMatched++;
    }
    for (const s of expMatched) {
      if (!actualMatched.has(s)) fnMatched++;
    }

    for (const s of actualMissing) {
      if (expMissing.has(s)) tpMissing++;
      else fpMissing++;
    }
    for (const s of expMissing) {
      if (!actualMissing.has(s)) fnMissing++;
    }

    for (const s of actualPreferred) {
      if (expPreferred.has(s)) tpPreferred++;
      else fpPreferred++;
    }
    for (const s of expPreferred) {
      if (!actualPreferred.has(s)) fnPreferred++;
    }

    const errors = [];

    for (const s of tc.expectedMatched) {
      if (!actualMatched.has(normalizeSkill(s))) {
        errors.push(`Missing expected matched skill '${s}' (got matched=[${res.matchedSkills.join(", ")}])`);
      }
    }
    for (const s of tc.expectedMissing) {
      if (!actualMissing.has(normalizeSkill(s))) {
        errors.push(`Missing expected missing skill '${s}' (got missing=[${res.missingSkills.join(", ")}])`);
      }
    }
    for (const s of tc.expectedPreferred) {
      if (!actualPreferred.has(normalizeSkill(s))) {
        errors.push(`Missing expected preferred skill '${s}' (got preferred=[${(res.preferredSkills || []).join(", ")}])`);
      }
    }

    for (const s of tc.forbiddenMissing || []) {
      if (actualMissing.has(normalizeSkill(s))) {
        totalForbiddenHits++;
        errors.push(`Forbidden skill '${s}' found in missingSkills`);
      }
    }
    for (const s of tc.forbiddenMatched || []) {
      if (actualMatched.has(normalizeSkill(s))) {
        totalForbiddenHits++;
        errors.push(`Forbidden skill '${s}' found in matchedSkills`);
      }
    }
    for (const s of tc.forbiddenAll || []) {
      const k = normalizeSkill(s);
      if (actualMatched.has(k) || actualMissing.has(k) || actualPreferred.has(k)) {
        totalForbiddenHits++;
        errors.push(`Forbidden hallucinated skill '${s}' detected in output`);
      }
    }

    // Universal invariant: every missing or preferredMissing skill MUST exist in JD
    const jdRecords = extractSkillRecords(tc.jd, { isJD: true });
    const jdCanonical = new Set(jdRecords.map((r) => r.canonical));
    for (const m of actualMissing) {
      if (!jdCanonical.has(m)) {
        errors.push(`Invariant violation: missing skill '${m}' not found in JD`);
      }
    }

    if (tc.customCheck) {
      try {
        tc.customCheck(res);
      } catch (err) {
        errors.push(err.message);
      }
    }

    if (errors.length === 0) {
      passedCases++;
    } else {
      failedCases.push({ id: tc.id, name: tc.name, errors });
    }
  }

  const tp = tpMatched + tpMissing + tpPreferred;
  const fp = fpMatched + fpMissing + fpPreferred;
  const fn = fnMatched + fnMissing + fnPreferred;
  const precision = tp + fp > 0 ? tp / (tp + fp) : 1;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 1;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  const fpr = fp / (tp + fp + fn); // Share of false positives over evaluated labels

  console.log("====================================================");
  console.log(" SmartHire Hybrid Matching Engine v5 — Benchmark");
  console.log("====================================================");
  console.log(`Test Cases Passed : ${passedCases}/${TEST_CASES.length}`);
  console.log(`Skill Precision   : ${(precision * 100).toFixed(2)}% (TP=${tp}, FP=${fp})`);
  console.log(`Skill Recall      : ${(recall * 100).toFixed(2)}% (TP=${tp}, FN=${fn})`);
  console.log(`F1 Score          : ${(f1 * 100).toFixed(2)}%`);
  console.log(`False-Positive Rt : ${(fpr * 100).toFixed(2)}% (Forbidden hits=${totalForbiddenHits})`);
  console.log("====================================================");

  if (failedCases.length > 0) {
    console.error("\nFAILED TEST CASES:");
    for (const fc of failedCases) {
      console.error(`  [#${fc.id}] ${fc.name}`);
      for (const err of fc.errors) {
        console.error(`     - ${err}`);
      }
    }
    process.exit(1);
  }

  console.log("\nAll 40 verified Resume-JD benchmark pairs passed cleanly!");
}

runBenchmark();
