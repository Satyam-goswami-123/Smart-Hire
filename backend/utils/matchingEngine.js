// ============================================================
// SmartHire AI - Hybrid Deterministic Analysis Engine v5
// Document Cleaning -> Section Detection -> Context-Aware Extraction ->
// Canonical Normalization -> Evidence Verification -> Validation Layer
// ============================================================

const SKILLS_DB = {
  frontend: [
    "React", "React.js", "ReactJS", "Next.js", "NextJS", "Vue", "Vue.js", "VueJS", "Nuxt.js", "Angular", "Svelte",
    "HTML", "HTML5", "CSS", "CSS3", "SASS", "SCSS", "Tailwind", "Tailwind CSS", "TailwindCSS",
    "Bootstrap", "Material UI", "Chakra UI", "Redux", "Zustand", "MobX", "Webpack",
    "Vite", "TypeScript", "JavaScript", "ES6", "jQuery", "Three.js", "D3.js", "Framer Motion"
  ],
  backend: [
    "Node.js", "NodeJS", "Node", "Express", "Express.js", "ExpressJS", "Django", "Flask", "FastAPI", "Spring Boot",
    "Spring", "Laravel", "Ruby on Rails", "ASP.NET", ".NET", "Golang", "Go", "Rust",
    "PHP", "NestJS", "Fastify", "GraphQL", "REST API", "RESTful", "WebSocket", "gRPC",
    "Microservices", "Serverless", "AWS Lambda", "Kafka", "RabbitMQ", "Celery"
  ],
  databases: [
    "MongoDB", "PostgreSQL", "Postgres", "MySQL", "SQLite", "Redis", "Cassandra",
    "DynamoDB", "Firebase", "Firestore", "Supabase", "Oracle", "SQL Server", "MariaDB",
    "Elasticsearch", "Prisma", "Mongoose", "TypeORM", "Sequelize", "SQL", "NoSQL", "Snowflake"
  ],
  cloud_devops: [
    "AWS", "Azure", "GCP", "Google Cloud", "Heroku", "Vercel", "Netlify", "DigitalOcean",
    "Kubernetes", "Docker", "Terraform", "Ansible", "Jenkins", "CI/CD", "GitHub Actions",
    "GitLab CI", "Linux", "Ubuntu", "Bash", "Shell Scripting", "Nginx", "Apache",
    "Prometheus", "Grafana", "CloudWatch", "OAuth"
  ],
  ai_ml_data: [
    "Machine Learning", "Deep Learning", "TensorFlow", "PyTorch", "Keras", "Scikit-learn",
    "NLP", "Computer Vision", "OpenCV", "Pandas", "NumPy", "Matplotlib", "Seaborn",
    "Hugging Face", "LangChain", "LLM", "Data Science", "Data Analysis", "Data Engineering",
    "MLOps", "Generative AI", "RAG", "Vector DB", "Spark", "Apache Spark", "Airflow"
  ],
  languages: [
    "Python", "Java", "C++", "C", "C#", "Kotlin", "Swift", "iOS", "Xcode", "Ruby", "Go", "Rust",
    "Scala", "R", "Dart", "Flutter", "React Native"
  ],
  tools_methodologies: [
    "Git", "GitHub", "GitLab", "Bitbucket", "Jira", "Confluence", "Postman", "Swagger",
    "VS Code", "Agile", "Scrum", "Kanban", "TDD", "System Design", "Unit Testing",
    "Integration Testing", "Jest", "Cypress", "Selenium", "Playwright"
  ],
  soft_skills: [
    "Leadership", "Communication", "Team Collaboration", "Problem Solving",
    "Critical Thinking", "Project Management", "Mentoring", "Analytical Skills"
  ]
};

const ALL_SKILLS = Array.from(new Set(Object.values(SKILLS_DB).flat()));
const SOFT_SKILL_SET = new Set(SKILLS_DB.soft_skills.map(s => s.toLowerCase()));

// Canonical skill normalization (HTML5 == HTML, React.js == React, Node.js == Node, etc.)
const CANONICAL_ALIASES = {
  "html5": "html",
  "html": "html",
  "css3": "css",
  "css": "css",
  "react.js": "react",
  "reactjs": "react",
  "react": "react",
  "next.js": "nextjs",
  "nextjs": "nextjs",
  "vue.js": "vue",
  "vuejs": "vue",
  "vue": "vue",
  "nuxt.js": "nuxtjs",
  "nuxtjs": "nuxtjs",
  "node.js": "node",
  "nodejs": "node",
  "node": "node",
  "express.js": "express",
  "expressjs": "express",
  "express": "express",
  "postgres": "postgresql",
  "postgresql": "postgresql",
  "golang": "go",
  "go": "go",
  "tailwind css": "tailwind",
  "tailwindcss": "tailwind",
  "tailwind": "tailwind",
  "es6": "javascript",
  "js": "javascript",
  "javascript": "javascript",
  "ts": "typescript",
  "typescript": "typescript",
  "k8s": "kubernetes",
  "kubernetes": "kubernetes",
  "google cloud": "gcp",
  "gcp": "gcp",
  "amazon web services": "aws",
  "aws": "aws",
  "restful": "rest api",
  "rest": "rest api",
  "rest api": "rest api",
  "spring boot": "spring",
  "spring framework": "spring",
  "spring": "spring",
  "scikit-learn": "scikit-learn",
  "sklearn": "scikit-learn",
  "mongo": "mongodb",
  "mongodb": "mongodb",
  "asp.net": "dotnet",
  ".net": "dotnet",
  "c#": "csharp",
  "c++": "cpp",
  "ci/cd": "cicd",
  "sass": "sass",
  "scss": "sass",
  "py": "python",
  "python3": "python",
  "python": "python",
  "apache spark": "spark",
  "spark": "spark"
};

function normalizeSkill(skill) {
  if (!skill) return "";
  const key = String(skill).toLowerCase().trim().replace(/\s+/g, " ");
  return CANONICAL_ALIASES[key] || key;
}

// Regex patterns for section headers
const SECTION_PATTERNS = {
  contact: /(?:email|phone|tel|linkedin|github|portfolio|contact|mobile|address|\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b)/i,
  summary: /(?:summary|profile|about me|objective|professional overview)/i,
  experience: /(?:experience|employment|work history|career|professional background|internship)/i,
  education: /(?:education|academic|university|college|degree|bachelor|master|b\.tech|m\.tech|b\.e|m\.s|phd|bca|mca|diploma)/i,
  skills: /(?:skills|technologies|technical competencies|tech stack|tools|expertise)/i,
  projects: /(?:projects|portfolio|personal projects|key achievements)/i,
  certifications: /(?:certif|credential|license|training|course completion)/i,
  linkedin_github: /(?:linkedin\.com|github\.com|gitlab\.com|portfolio)/i,
};

const SECTION_HEADING_REGEX = {
  Summary: /^\s*(?:professional\s+)?(?:summary|profile|about\s+me|objective|overview)\b[:\- ]*$/i,
  Skills: /^\s*(?:technical\s+)?(?:skills|technologies|tech\s+stack|core\s+competencies|tools|expertise)\b[:\- ]*$/i,
  Experience: /^\s*(?:work\s+|professional\s+)?(?:experience|employment|work\s+history|internships?)\b[:\- ]*$/i,
  Projects: /^\s*(?:key\s+|personal\s+|academic\s+)?(?:projects|portfolio)\b[:\- ]*$/i,
  Education: /^\s*(?:education|academic\s+background|qualifications)\b[:\- ]*$/i,
  Certifications: /^\s*(?:certifications?|licenses?|credentials?|courses?)\b[:\- ]*$/i,
};

// Action verbs list
const ACTION_VERBS = [
  "architected", "built", "spearheaded", "engineered", "developed", "designed",
  "deployed", "implemented", "optimized", "orchestrated", "refactored", "scaled",
  "automated", "streamlined", "led", "mentored", "delivered", "created", "reduced",
  "accelerated", "integrated", "managed", "collaborated", "launched", "executed"
];

// Skill alias normalization for interview question & domain matching
const SKILL_ALIASES = {
  "react.js": "react",
  "react": "react",
  "next.js": "nextjs",
  "nextjs": "nextjs",
  "vue.js": "vue",
  "vue": "vue",
  "nuxt.js": "vue",
  "angular": "angular",
  "svelte": "frontend",
  "javascript": "javascript",
  "es6": "javascript",
  "typescript": "typescript",
  "html": "html_css",
  "html5": "html_css",
  "css": "html_css",
  "css3": "html_css",
  "sass": "html_css",
  "scss": "html_css",
  "tailwind": "tailwind",
  "tailwind css": "tailwind",
  "redux": "redux",
  "zustand": "redux",
  "node.js": "nodejs",
  "node": "nodejs",
  "express": "express",
  "express.js": "express",
  "nestjs": "nodejs",
  "fastify": "nodejs",
  "python": "python",
  "django": "django",
  "flask": "flask",
  "fastapi": "fastapi",
  "java": "java",
  "spring": "spring",
  "spring boot": "spring",
  "go": "go",
  "golang": "go",
  "rust": "rust",
  "c++": "cpp",
  "c#": "csharp",
  ".net": "csharp",
  "asp.net": "csharp",
  "php": "php",
  "laravel": "php",
  "sql": "sql",
  "postgresql": "postgresql",
  "postgres": "postgresql",
  "mysql": "mysql",
  "sql server": "sql",
  "oracle": "sql",
  "sqlite": "sql",
  "mongodb": "mongodb",
  "mongoose": "mongodb",
  "nosql": "mongodb",
  "redis": "redis",
  "elasticsearch": "elasticsearch",
  "graphql": "graphql",
  "rest api": "rest",
  "restful": "rest",
  "api": "rest",
  "websocket": "websocket",
  "microservices": "microservices",
  "kafka": "kafka",
  "rabbitmq": "kafka",
  "docker": "docker",
  "kubernetes": "kubernetes",
  "aws": "aws",
  "aws lambda": "aws",
  "azure": "azure",
  "gcp": "gcp",
  "google cloud": "gcp",
  "ci/cd": "cicd",
  "github actions": "cicd",
  "gitlab ci": "cicd",
  "jenkins": "cicd",
  "terraform": "terraform",
  "linux": "linux",
  "git": "git",
  "github": "git",
  "machine learning": "ml",
  "scikit-learn": "ml",
  "data science": "ml",
  "deep learning": "dl",
  "tensorflow": "dl",
  "pytorch": "dl",
  "keras": "dl",
  "nlp": "nlp",
  "llm": "llm",
  "langchain": "llm",
  "hugging face": "llm",
  "generative ai": "llm",
  "rag": "llm",
  "vector db": "llm",
  "pandas": "data",
  "numpy": "data",
  "data analysis": "data",
  "data engineering": "data",
  "flutter": "mobile",
  "dart": "mobile",
  "react native": "reactnative",
  "kotlin": "mobile",
  "swift": "mobile",
  "jest": "testing",
  "cypress": "testing",
  "selenium": "testing",
  "playwright": "testing",
  "unit testing": "testing",
  "integration testing": "testing",
  "tdd": "testing"
};

const TECH_QUESTION_BANK = {
  react: [
    "How does React's reconciliation algorithm and Virtual DOM diffing decide when to re-render components, and why are stable keys critical in lists?",
    "Explain common causes of stale closures and infinite loops inside React's useEffect, and how cleanup functions prevent memory leaks.",
    "When should you optimize React components with React.memo, useMemo, and useCallback--and when can premature memoization hurt performance?",
    "Compare React Server Components, Server-Side Rendering (SSR), and Client-Side Rendering (CSR) in terms of hydration, bundle size, and SEO."
  ],
  nextjs: [
    "Explain the difference between Next.js App Router Server Components and Client Components, and how data fetching and caching behave across both.",
    "How do SSR, SSG, and Incremental Static Regeneration (ISR) work in Next.js, and how do you decide which strategy fits a route?",
    "How do you handle authentication, middleware protection, and streaming suspense boundaries in Next.js applications?"
  ],
  javascript: [
    "Explain the JavaScript Event Loop, call stack, microtask queue (Promises), and macrotask queue (setTimeout) execution order.",
    "How do closures, lexical scoping, and the 'this' binding rules (call, apply, bind, arrow functions) work in JavaScript?",
    "Compare Promise.all, Promise.allSettled, Promise.race, and async/await error handling patterns in production codebases.",
    "How do you detect and fix memory leaks (detached DOM nodes, unremoved listeners, growing closures) in a long-running JS app?"
  ],
  typescript: [
    "What is the difference between 'type' aliases and 'interface' in TypeScript, and when do generics with constraints improve API safety?",
    "Explain discriminated unions, type guards (is / in / typeof), and utility types (Partial, Pick, Omit, Record) with real use cases.",
    "How does 'unknown' differ from 'any' and 'never' in TypeScript, and how do you type strict async API responses safely?"
  ],
  html_css: [
    "Explain the CSS Box Model, stacking contexts (z-index), and how Flexbox vs. CSS Grid solve different layout problems.",
    "What is the browser Critical Rendering Path, and how do CSS specificity, layout shifts (CLS), and semantic HTML/ARIA impact UX and accessibility?",
    "How do you build responsive, accessible UIs without layout overflow across mobile and desktop breakpoints?"
  ],
  tailwind: [
    "How does Tailwind CSS's JIT engine purge unused styles in production, and how do you structure reusable component variants cleanly?"
  ],
  redux: [
    "Compare Redux Toolkit (slices, createAsyncThunk, RTK Query) with React Context and Zustand for global vs. server state management.",
    "How do normalized state shapes and memoized selectors prevent unnecessary re-renders in large frontend applications?"
  ],
  vue: [
    "Explain Vue 3's Reactivity system (ref vs. reactive, Proxy-based tracking) and the Composition API lifecycle compared to Options API.",
    "How do computed properties differ from watchers in Vue, and how do you manage shared state with Pinia?"
  ],
  angular: [
    "Explain Angular's change detection strategies (Default vs. OnPush), Signals, and how RxJS operators like switchMap vs. mergeMap handle async streams.",
    "How does Angular's hierarchical Dependency Injection system resolve providers across modules and standalone components?"
  ],
  nodejs: [
    "How does Node.js handle thousands of concurrent I/O operations on a single thread using libuv, and when should you offload work to Worker Threads?",
    "Compare process.nextTick, setImmediate, and Promise microtasks in Node.js, and explain how backpressure works with Node Streams.",
    "How do you structure Express/Node.js error-handling middleware, graceful shutdowns (SIGTERM), and protection against event-loop blocking?"
  ],
  express: [
    "Explain how Express middleware execution order works, including error-handling middleware (4-argument signature) and async route error propagation.",
    "How do you secure an Express API against common threats (CORS misconfigurations, rate limiting, helmet headers, input validation, JWT expiry)?"
  ],
  python: [
    "Explain Python's Global Interpreter Lock (GIL) and when to choose asyncio, threading, or multiprocessing for I/O-bound vs. CPU-bound workloads.",
    "How do Python decorators, generators (yield), and context managers (with / __enter__ / __exit__) work under the hood?",
    "Explain mutable default arguments, shallow vs. deep copy, and Python memory management / reference counting + garbage collection.",
    "How do list/dict comprehensions, *args/**kwargs, and type hints improve Python code readability and performance?"
  ],
  django: [
    "How do you prevent N+1 query problems in Django ORM using select_related and prefetch_related?",
    "Explain Django's request-response lifecycle (Middleware, URLs, Views, Signals) and how transactions/migrations are safely managed in production."
  ],
  flask: [
    "Explain Flask's Application Context vs. Request Context, Blueprints architecture, and how you scale a Flask app behind Gunicorn workers."
  ],
  fastapi: [
    "How does FastAPI combine ASGI, async/await endpoints, and Pydantic models for automatic validation and high throughput?",
    "When should a FastAPI route be defined with 'async def' vs. 'def' (threadpool execution), and how does Dependency Injection work?"
  ],
  java: [
    "Explain the JVM memory model (Heap, Metaspace, Stack), garbage collection generations, and how to diagnose OutOfMemoryError.",
    "Compare HashMap, ConcurrentHashMap, and Synchronized collections, including how hash collisions and treeification work in Java 8+.",
    "Explain Java multithreading primitives (synchronized, volatile, ReentrantLock, ExecutorService, CompletableFuture) and deadlock prevention."
  ],
  spring: [
    "Explain Spring IoC container, bean scopes (singleton, prototype, request), and constructor vs. field dependency injection.",
    "How does Spring Boot's @Transactional proxy mechanism work, what are common pitfalls (self-invocation, checked exceptions), and how do you fix N+1 JPA queries?",
    "How do you design global exception handling (@ControllerAdvice), validation, and stateless JWT security filters in Spring Boot?"
  ],
  go: [
    "Explain Go's goroutines, M:N scheduler, and buffered vs. unbuffered channels--and how do you prevent goroutine leaks using context.Context?",
    "How do Go interfaces (implicit satisfaction), error wrapping, and slices (length vs. capacity) work internally?"
  ],
  rust: [
    "Explain Rust's ownership, borrowing, and lifetime rules--and how they guarantee memory safety without a garbage collector."
  ],
  cpp: [
    "Compare stack vs. heap allocation, RAII, and smart pointers (unique_ptr, shared_ptr, weak_ptr) in modern C++.",
    "Explain virtual functions, vtables, move semantics (rvalue references), and preventing memory leaks or dangling pointers."
  ],
  csharp: [
    "Explain async/await and Task scheduling in C#/.NET, middleware pipelines in ASP.NET Core, and Dependency Injection lifetimes (Transient, Scoped, Singleton)."
  ],
  php: [
    "Explain PHP-FPM request lifecycle, Laravel's Service Container and Eloquent eager loading to prevent N+1 queries."
  ],
  sql: [
    "Compare INNER, LEFT, and CROSS JOINs, and explain when to use window functions (ROW_NUMBER, RANK, LAG) instead of GROUP BY.",
    "How do B-Tree indexes speed up queries, when do indexes slow down writes, and how do you read an EXPLAIN execution plan?",
    "Explain ACID properties and transaction isolation levels (Read Committed, Repeatable Read, Serializable) and phantom reads."
  ],
  postgresql: [
    "How do you diagnose and optimize a slow PostgreSQL query using EXPLAIN ANALYZE, composite/partial indexes, and vacuuming (MVCC)?",
    "Compare JSONB indexing (GIN) vs. normalized relational tables in PostgreSQL, and explain connection pooling (PgBouncer)."
  ],
  mysql: [
    "Explain InnoDB's clustered primary index vs. secondary indexes, row-level locking, and deadlock resolution in MySQL.",
    "How do you optimize slow MySQL queries using EXPLAIN, covering indexes, and pagination without deep OFFSET scans?"
  ],
  mongodb: [
    "In MongoDB schema design, how do you decide between embedding documents vs. referencing collections, and avoid the 16MB document limit?",
    "Explain how MongoDB compound indexes (ESR rule: Equality, Sort, Range) and aggregation pipelines affect read latency."
  ],
  redis: [
    "Compare Redis caching patterns (Cache-Aside, Write-Through, Write-Behind) and how you prevent cache stampede, cache penetration, and stale data.",
    "Explain Redis data structures (Sorted Sets, Hashes, Streams), TTL eviction policies, and distributed locking considerations."
  ],
  elasticsearch: [
    "How do inverted indexes, analyzers/tokenizers, and sharding work in Elasticsearch to deliver fast full-text search?"
  ],
  graphql: [
    "How does GraphQL solve over-fetching/under-fetching compared to REST, and how do you prevent the N+1 problem using DataLoader and query depth limiting?"
  ],
  rest: [
    "What makes a REST API truly idempotent and resilient (HTTP status codes, pagination, rate limiting, versioning, and structured error contracts)?"
  ],
  websocket: [
    "Compare WebSockets, Server-Sent Events (SSE), and HTTP long-polling--and how do you scale WebSocket connections across multiple backend instances?"
  ],
  microservices: [
    "Compare monolithic vs. microservices architecture, and explain how to handle distributed transactions (Saga pattern / outbox) and circuit breakers.",
    "How do service discovery, API gateways, and distributed tracing (correlation IDs) work in a microservices ecosystem?"
  ],
  kafka: [
    "Explain Kafka topics, partitions, consumer groups, and offset commits--and how Kafka guarantees ordering and at-least-once delivery."
  ],
  docker: [
    "How do Docker multi-stage builds, layer caching, and non-root users reduce image size and improve container security?",
    "Explain the difference between Docker CMD vs. ENTRYPOINT, bind mounts vs. volumes, and bridge vs. host networking."
  ],
  kubernetes: [
    "Explain Kubernetes Pods, Deployments, Services (ClusterIP, NodePort, LoadBalancer), and how Horizontal Pod Autoscaler (HPA) scales workloads.",
    "How do liveness, readiness, and startup probes work in Kubernetes, and how do you perform zero-downtime rolling updates?"
  ],
  aws: [
    "Compare AWS EC2, ECS/Fargate, and AWS Lambda--how do you choose based on cold starts, execution duration, and traffic patterns?",
    "Explain how VPC subnets (public vs. private), Security Groups, IAM least-privilege roles, and S3 presigned URLs secure cloud architectures.",
    "How do you design high availability and cost optimization across AWS S3, CloudFront, RDS Multi-AZ, and SQS?"
  ],
  azure: [
    "How do Azure App Service, AKS, Azure Functions, and Managed Identities work together to run secure, scalable cloud workloads?"
  ],
  gcp: [
    "Compare Google Cloud Run, GKE, and Cloud Functions, and explain IAM service accounts and Cloud Storage lifecycle policies."
  ],
  cicd: [
    "How do you design a fast, reliable CI/CD pipeline (linting, unit/integration tests, build caching, artifact signing, canary/blue-green rollouts)?"
  ],
  terraform: [
    "Explain Terraform state locking, remote backends, modules, and how to safely review 'terraform plan' diffs before production applies."
  ],
  linux: [
    "How do you troubleshoot high CPU, memory pressure, disk I/O bottlenecks, or stuck ports on a Linux server using CLI tools?"
  ],
  git: [
    "Compare 'git merge' vs. 'git rebase', explain how you resolve complex merge conflicts safely, and describe your team's branching/release workflow."
  ],
  ml: [
    "Explain the bias-variance tradeoff, regularization (L1 vs. L2), and how you handle class imbalance using precision, recall, F1, and PR-AUC.",
    "How do you prevent data leakage during cross-validation, feature scaling, and train/validation/test splitting?"
  ],
  dl: [
    "Explain vanishing/exploding gradients, BatchNorm/LayerNorm, dropout, and how the Transformer self-attention mechanism scales with sequence length.",
    "Compare fine-tuning strategies (full fine-tuning vs. LoRA/PEFT) and how you optimize inference latency and GPU memory."
  ],
  nlp: [
    "Compare subword tokenization (BPE/WordPiece), dense vector embeddings, and cosine similarity vs. BM25 hybrid retrieval in NLP systems."
  ],
  llm: [
    "Explain how a Retrieval-Augmented Generation (RAG) pipeline works end-to-end (chunking, embedding models, vector DB indexing, reranking) and how you reduce hallucinations.",
    "How do you evaluate LLM/GenAI outputs in production, manage context window limits, and control latency and token costs?"
  ],
  data: [
    "How do you optimize large Pandas/ETL data pipelines (vectorization, chunking, Parquet partitioning) to avoid out-of-memory errors?"
  ],
  mobile: [
    "Explain mobile app lifecycle management, offline-first local caching/sync, and how you optimize list rendering and battery/network usage."
  ],
  reactnative: [
    "Compare React Native's old Bridge architecture vs. the New Architecture (JSI, Fabric, TurboModules) and how to keep animations at 60fps."
  ],
  testing: [
    "Explain the Testing Pyramid (unit, integration, E2E), how you mock external APIs without brittle tests, and how you eliminate flaky E2E suites."
  ]
};

// Stage 1: Clean extracted PDF / text documents while preserving line structure
function cleanDocumentText(text) {
  if (!text) return "";
  return String(text)
    .replace(/\r\n?/g, "\n")
    .replace(/\u00A0/g, " ")
    .replace(/([a-zA-Z])-\n([a-zA-Z])/g, "$1$2")
    .replace(/[•▪◦●►]/g, " ")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

// Stage 2: Detect document sections per line so every matched skill carries source evidence
function parseDocumentSections(cleanedText) {
  const lines = cleanedText.split("\n");
  let currentSection = "General";
  const annotatedLines = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    let switched = false;
    for (const [secName, regex] of Object.entries(SECTION_HEADING_REGEX)) {
      if (regex.test(line)) {
        currentSection = secName;
        switched = true;
        break;
      }
    }

    // Inline heading like "Skills: React, HTML5, MongoDB"
    if (!switched) {
      const inlineMatch = line.match(/^(Summary|Skills|Technical Skills|Experience|Projects|Education|Certifications)\s*[:-]\s*(.+)$/i);
      if (inlineMatch) {
        const heading = inlineMatch[1].toLowerCase();
        if (heading.includes("skill")) currentSection = "Skills";
        else if (heading.includes("project")) currentSection = "Projects";
        else if (heading.includes("experience")) currentSection = "Experience";
        else if (heading.includes("summary")) currentSection = "Summary";
        else if (heading.includes("education")) currentSection = "Education";
        else if (heading.includes("certif")) currentSection = "Certifications";
      }
    }

    annotatedLines.push({ section: currentSection, line });
  }

  return annotatedLines;
}

const PREFERRED_LINE_REGEX = /\b(?:preferred|nice[- ]to[- ]have|optional|bonus|good\s+to\s+have|plus|desirable|advantage(?:ous)?|not\s+mandatory)\b/i;

// Context-sensitive validation for short / ambiguous skills like R, C, Go, Express, Spring, Swift
function isAmbiguousSkillValidInLine(skill, line, section) {
  const trimmed = line.trim();

  if (skill === "R") {
    // Reject R&D, HR, initials (R. Sharma), or lowercase "r"
    if (/\b(?:R\s*&\s*D|R\.D\.|HR|PR|CR|OR|MR|DR|SR|A\/R|P\/R)\b/i.test(trimmed)) {
      // Only allow if explicit R language also appears outside R&D/HR
      const cleaned = trimmed.replace(/\b(?:R\s*&\s*D|R\.D\.|HR|PR|CR|OR|MR|DR|SR|A\/R|P\/R)\b/gi, " ");
      if (!/(?<![a-zA-Z0-9_.])R(?![a-zA-Z0-9_.])/.test(cleaned)) return false;
    }
    // Must be uppercase R
    if (!/(?<![a-zA-Z0-9_.])R(?![a-zA-Z0-9_.])/.test(trimmed)) return false;
    // Reject initials like "R. Goswami"
    if (/\bR\.\s*[A-Z][a-z]+/.test(trimmed)) return false;

    const hasTechContext =
      section === "Skills" ||
      /\b(?:R\s+(?:programming|language|studio|shiny)|RStudio|Python\s*[/,&]\s*R|R\s*[/,&]\s*Python|SQL\s*[/,&]\s*R|R\s*[/,&]\s*SQL|ggplot|dplyr|statistics|statistical|data\s+(?:science|analysis|analytics))\b/i.test(trimmed);
    return hasTechContext;
  }

  if (skill === "C") {
    if (!/(?<![a-zA-Z0-9_.])C(?![a-zA-Z0-9_.+#])/.test(trimmed)) return false;
    if (/\b(?:Vitamin\s+C|Option\s+C|Section\s+C|Grade\s+C|C-level|C-suite|C\.V\.|A\/C|N\/C)\b/i.test(trimmed)) {
      const cleaned = trimmed.replace(/\b(?:Vitamin\s+C|Option\s+C|Section\s+C|Grade\s+C|C-level|C-suite|C\.V\.|A\/C|N\/C)\b/gi, " ");
      if (!/(?<![a-zA-Z0-9_.])C(?![a-zA-Z0-9_.+#])/.test(cleaned)) return false;
    }
    return (
      section === "Skills" ||
      /\b(?:C\s*\/\s*C\+\+|C\s+(?:programming|language)|(?:Java|Python|C\+\+|Rust|Go|Embedded|Linux)[^.\n]{0,25}\bC\b|\bC\b[^.\n]{0,25}(?:Java|Python|C\+\+|Rust|Embedded|Linux|programming))\b/.test(trimmed)
    );
  }

  if (skill === "Go") {
    if (/\bGolang\b/i.test(trimmed)) return true;
    // Require uppercase Go (never English verb "go") + programming/skills context
    if (!/(?<![a-zA-Z0-9_])Go(?![a-zA-Z0-9_])/.test(trimmed)) return false;
    return (
      section === "Skills" ||
      /\b(?:Go\s+(?:developer|engineer|backend|microservices|programming|language|\(Golang\))|(?:using|with|in|Python|Java|Rust|Node\.js|Kubernetes|Docker)[^.\n]{0,25}\bGo\b|\bGo\s*[,/&]\s*(?:Python|Java|Rust|Node|Docker|Kubernetes))\b/.test(trimmed)
    );
  }

  if (skill === "Spring") {
    if (/\bSpring\s+(?:Boot|Framework|MVC|Data|Security|Cloud|Batch)\b/i.test(trimmed)) return true;
    if (/\bSpring\s+(?:20\d{2}|19\d{2}|semester|term|break|intern)\b/i.test(trimmed) && !/\b(?:Java|Hibernate|JPA|Microservices|Maven|Gradle)\b/i.test(trimmed)) {
      return false;
    }
    return /\bSpring\b/.test(trimmed);
  }

  if (skill === "Express") {
    if (/\bExpress(?:\.js|JS)\b/i.test(trimmed)) return true;
    if (!/\bExpress\b/.test(trimmed)) return false;
    return section === "Skills" || /\b(?:Node\.?js|MongoDB|React|MERN|REST|API|backend|server|middleware)\b/i.test(trimmed);
  }

  if (skill === "Swift") {
    if (!/\bSwift\b/.test(trimmed)) return false;
    return section === "Skills" || /\b(?:iOS|Xcode|SwiftUI|UIKit|Objective-C|Kotlin|mobile|Apple)\b/i.test(trimmed);
  }

  return true;
}

function isNegatedInLine(skill, line) {
  const escaped = skill.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
  const pattern = new RegExp(
    `(?:no|not|without|don't\\s+need|do\\s+not\\s+need|not\\s+required\\s*:?)\\s+(?:prior\\s+)?(?:experience\\s+(?:with|in)\\s+)?${escaped}\\b|\\b${escaped}\\s+(?:is\\s+)?not\\s+(?:required|needed|mandatory)`,
    "i"
  );
  return pattern.test(line);
}

// Compound overlap suppression (e.g., "Tailwind CSS" shouldn't separately trigger "CSS" unless "CSS" appears elsewhere)
const COMPOUND_PARENTS = {
  "CSS": [/Tailwind\s+CSS/i],
  "Tailwind": [/Tailwind\s+CSS/i],
  "React": [/React\s+Native/i],
  "Java": [/JavaScript/i],
  "SQL": [/\b(?:PostgreSQL|MySQL|SQLite|NoSQL|SQL\s+Server)\b/i],
  "API": [/\bREST\s+API\b/i],
  "AWS": [/\bAWS\s+Lambda\b/i],
  "Spring": [/\bSpring\s+Boot\b/i],
};

function hasStandaloneOccurrence(skill, line) {
  let stripped = line;
  const parents = COMPOUND_PARENTS[skill];
  if (parents) {
    for (const p of parents) {
      stripped = stripped.replace(new RegExp(p.source, "gi"), " ");
    }
  }
  const escaped = skill.toLowerCase().replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
  const regex = new RegExp(`(?<![a-zA-Z0-9_])(${escaped})(?![a-zA-Z0-9_])`, "i");
  return regex.test(stripped);
}

// Stage 3: Extract skills with section evidence & requirement priority (mandatory vs preferred)
function extractSkillRecords(text, { isJD = false } = {}) {
  const cleaned = cleanDocumentText(text);
  if (!cleaned) return [];

  const annotatedLines = parseDocumentSections(cleaned);
  const byCanonical = new Map();
  const ambiguousSet = new Set(["R", "C", "Go", "Spring", "Express", "Swift"]);

  for (const { section, line } of annotatedLines) {
    const isLinePreferred = isJD && PREFERRED_LINE_REGEX.test(line);

    // 1. Dictionary scan
    for (const skill of ALL_SKILLS) {
      if (ambiguousSet.has(skill)) {
        if (!isAmbiguousSkillValidInLine(skill, line, section)) continue;
      } else {
        if (!hasStandaloneOccurrence(skill, line)) continue;
      }

      if (isNegatedInLine(skill, line)) continue;

      const canonical = normalizeSkill(skill);
      const priority = isLinePreferred || (isJD && SOFT_SKILL_SET.has(skill.toLowerCase()) && /preferred|plus|bonus|optional/i.test(line))
        ? "preferred"
        : "mandatory";

      if (!byCanonical.has(canonical)) {
        byCanonical.set(canonical, {
          skill,
          canonical,
          section,
          snippet: line.length > 140 ? line.slice(0, 137) + "..." : line,
          priority,
          isSoft: SOFT_SKILL_SET.has(skill.toLowerCase()),
        });
      } else {
        const existing = byCanonical.get(canonical);
        // Prefer more specific display label (e.g., "React.js" or "Spring Boot") and mandatory if mentioned as mandatory anywhere
        if (existing.priority === "preferred" && priority === "mandatory") {
          existing.priority = "mandatory";
        }
        if (skill.length > existing.skill.length) {
          existing.skill = skill;
        }
      }
    }

    // 2. Dynamic uppercase technical acronyms (strictly case-sensitive)
    const strippedLine = line.replace(/\bREST\s+API\b/gi, " ");
    const acronymMatches = strippedLine.match(/\b[A-Z]{2,5}\b/g) || [];
    const validAcronyms = new Set(["API", "SDK", "CLI", "ETL", "CRM", "ERP", "SaaS", "PaaS", "IaaS", "RPC", "ORM", "UI", "UX", "SEO", "CDN", "WAF", "IAM", "JWT", "SSO"]);
    for (const acr of acronymMatches) {
      if (!validAcronyms.has(acr)) continue;
      if (isNegatedInLine(acr, line)) continue;
      const canonical = normalizeSkill(acr);
      if (!byCanonical.has(canonical)) {
        byCanonical.set(canonical, {
          skill: acr,
          canonical,
          section,
          snippet: line.length > 140 ? line.slice(0, 137) + "..." : line,
          priority: isLinePreferred ? "preferred" : "mandatory",
          isSoft: false,
        });
      }
    }
  }

  return Array.from(byCanonical.values());
}

// Public simple skill array extractor (preserving backward compatibility)
function extractSkills(text) {
  return extractSkillRecords(text).map((r) => r.skill);
}

// Check ATS Checklist items
function evaluateATSChecklist(text) {
  const cleaned = cleanDocumentText(text);
  const hasEmail = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/.test(cleaned);
  const hasPhone = /(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}|\b\d{10}\b/.test(cleaned);
  const hasContact = hasEmail || hasPhone;
  const hasSummary = SECTION_PATTERNS.summary.test(cleaned);
  const hasSkills = SECTION_PATTERNS.skills.test(cleaned);
  const hasExperience = SECTION_PATTERNS.experience.test(cleaned);
  const hasEducation = SECTION_PATTERNS.education.test(cleaned);
  const hasProjects = SECTION_PATTERNS.projects.test(cleaned);
  const hasCerts = SECTION_PATTERNS.certifications.test(cleaned);
  const hasLinks = SECTION_PATTERNS.linkedin_github.test(cleaned);

  const lower = cleaned.toLowerCase();
  const verbCount = ACTION_VERBS.filter(v => lower.includes(v)).length;
  const hasActionVerbs = verbCount >= 3;
  const actionVerbWarning = verbCount > 0 && verbCount < 3;

  const metricsMatches = cleaned.match(/(?:\d+%\s*|\$\d+[\d,]*|\b\d+\s*(?:k\+|k|million|x|ms|sec|hours|users)\b|\b\d+\+\b)/gi) || [];
  const hasMetrics = metricsMatches.length >= 2;

  const items = [
    { text: "Contact Information", ok: hasContact, warning: !hasContact },
    { text: "Professional Summary", ok: hasSummary, warning: !hasSummary },
    { text: "Skills Section", ok: hasSkills, warning: !hasSkills },
    { text: "Work Experience", ok: hasExperience, warning: !hasExperience },
    { text: "Education", ok: hasEducation, warning: !hasEducation },
    { text: "Projects", ok: hasProjects, warning: !hasProjects },
    { text: "Certifications", ok: hasCerts, warning: !hasCerts },
    { text: "Action Verbs", ok: hasActionVerbs, warning: actionVerbWarning },
    { text: "Quantifiable Metrics", ok: hasMetrics, warning: !hasMetrics },
    { text: "LinkedIn/GitHub", ok: hasLinks, warning: !hasLinks }
  ];

  const passedCount = items.filter(i => i.ok).length;
  const checklistScore = Math.round((passedCount / items.length) * 100);

  return { items, checklistScore, metricsMatches, verbCount, hasEmail, hasPhone, hasLinks };
}

// Generate tailored AI bullet rewrites based on actual missing technical skills & metrics
function generateAISuggestions(missingSkills, resumeText, metricsMatches) {
  const suggestions = [];
  const missingTech = missingSkills.filter(s => !SOFT_SKILL_SET.has(s.toLowerCase()));

  if (missingTech.length > 0) {
    const topMissing = missingTech.slice(0, 2);
    const skillList = topMissing.join(" and ");
    suggestions.push({
      issue: `Missing critical JD technical requirements: ${topMissing.join(", ")}.`,
      why: `The Job Description specifically highlights ${skillList}. Without these explicit keywords in your experience or projects, automated ATS scanners may rank your resume lower.`,
      optimized: `Designed and delivered production features using ${skillList}, improving system reliability to 99.9% and cutting release turnaround time by 35%.`
    });
  } else if (missingSkills.length > 0) {
    suggestions.push({
      issue: `Missing soft-skill / competency keywords from JD: ${missingSkills.slice(0, 2).join(", ")}.`,
      why: `Recruiters scan for ${missingSkills.slice(0, 2).join(" and ")} in leadership and collaboration bullets.`,
      optimized: `Partnered with cross-functional product and design stakeholders through structured ${missingSkills[0]} workflows, delivering 4 major milestones ahead of schedule.`
    });
  }

  if (metricsMatches.length < 3) {
    suggestions.push({
      issue: "Limited quantifiable business impact and metrics in project bullets.",
      why: "Hiring managers look for measurable results. Stating 'improved performance' is weak; stating 'reduced database latency by 45%' demonstrates exact commercial impact.",
      optimized: "Streamlined core application pipeline, reducing response latency by 42% and successfully supporting 15,000+ daily active users without downtime."
    });
  }

  suggestions.push({
    issue: "Need stronger technical ownership and modern delivery practices.",
    why: "Top engineering roles favor candidates who show ownership of architecture, automated testing, and cross-functional delivery.",
    optimized: "Spearheaded end-to-end refactoring of legacy modules into modular, test-covered components, cutting recurring bugs by 30% and accelerating team onboarding."
  });

  return suggestions;
}

// Generate intelligent skill replacement recommendations
function generateSkillReplacements(resumeSkills) {
  const replacementMap = {
    "React": "React.js / Next.js (Hooks, SSR & Performance Optimization)",
    "React.js": "React.js / Next.js (Hooks, SSR & Performance Optimization)",
    "Node.js": "Node.js (Async Event-Driven Architecture & REST/Streams)",
    "Python": "Python (Backend APIs, Automation & Data Processing)",
    "Java": "Core Java (Concurrency, JVM Tuning & Spring Boot)",
    "JavaScript": "Modern JavaScript (ES6+, Async Patterns & TypeScript)",
    "TypeScript": "TypeScript (Strict Type Safety, Generics & Schema Validation)",
    "HTML": "Semantic HTML5 & Web Accessibility (WCAG)",
    "HTML5": "Semantic HTML5 & Web Accessibility (WCAG)",
    "CSS": "Modern CSS3 (Flexbox, Grid & Responsive Design)",
    "CSS3": "Modern CSS3 (Flexbox, Grid & Responsive Design)",
    "Git": "Git Version Control & CI/CD Workflows",
    "SQL": "Relational Databases & SQL Query Optimization",
    "PostgreSQL": "PostgreSQL (Indexing, Query Plans & Schema Design)",
    "MySQL": "MySQL (Relational Modeling & Query Performance Tuning)",
    "MongoDB": "MongoDB (NoSQL Document Modeling & Aggregations)",
    "Docker": "Docker Containerization & Multi-stage Builds",
    "AWS": "AWS Cloud Services (EC2, S3, Lambda, IAM)"
  };

  const results = [];
  const seen = new Set();
  for (const s of resumeSkills) {
    if (replacementMap[s] && !seen.has(normalizeSkill(s))) {
      seen.add(normalizeSkill(s));
      results.push({ current: s, suggested: replacementMap[s] });
      if (results.length >= 6) break;
    }
  }

  if (results.length === 0) {
    results.push(
      { current: "Basic Git", suggested: "Git & Automated GitHub Actions" },
      { current: "REST API", suggested: "Secure RESTful APIs & Validation" },
      { current: "SQL Queries", suggested: "Indexed SQL & Query Performance Tuning" }
    );
  }

  return results;
}

// Calculate dynamic, evidence-based Resume Impact Scores
function calculateImpactScores(matchScore, atsScore, checklist, resumeText = "", jdText = "", resumeSkills = [], matchedSkills = [], effectiveJdSkills = []) {
  const lower = (resumeText || "").toLowerCase();
  const words = (resumeText || "").trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  const techResumeSkills = resumeSkills.filter(s => !SOFT_SKILL_SET.has(s.toLowerCase()));
  const techJdSkills = effectiveJdSkills.filter(s => !SOFT_SKILL_SET.has(s.toLowerCase()));
  const techMatched = matchedSkills.filter(s => !SOFT_SKILL_SET.has(s.toLowerCase()));

  let technicalPct;
  if (techJdSkills.length > 0) {
    const jdMatchRatio = Math.round((techMatched.length / techJdSkills.length) * 100);
    const breadthBonus = Math.min(12, Math.round(techResumeSkills.length * 1.2));
    technicalPct = Math.min(100, Math.max(8, Math.round(jdMatchRatio * 0.88 + breadthBonus)));
  } else {
    technicalPct = Math.min(100, Math.max(10, Math.round(matchScore * 0.85 + Math.min(15, techResumeSkills.length * 2))));
  }

  const hasProjects = Boolean(checklist.items.find(i => i.text === "Projects")?.ok);
  const hasLinks = Boolean(checklist.hasLinks || /github\.com|gitlab\.com|vercel\.app|netlify\.app|herokuapp\.com|portfolio/i.test(resumeText));
  const buildVerbs = ["built", "developed", "created", "designed", "deployed", "architected", "implemented", "launched", "engineered"];
  const buildVerbHits = buildVerbs.filter(v => lower.includes(v)).length;
  const projectEvidenceHits = (resumeText.match(/\b(project|repository|repo|live demo|deployed|tech stack|frontend|backend|full[- ]stack)\b/gi) || []).length;

  let projectsPct = 10;
  if (hasProjects) projectsPct += 28;
  if (hasLinks) projectsPct += 20;
  projectsPct += Math.min(24, buildVerbHits * 5);
  projectsPct += Math.min(18, projectEvidenceHits * 4);
  projectsPct = Math.min(100, Math.max(10, projectsPct));

  const hasExperience = Boolean(checklist.items.find(i => i.text === "Work Experience")?.ok);
  const durationHits = (resumeText.match(/\b(\d+\+?\s*(?:years?|yrs?|months?)|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|20\d{2}\s*[-–—]\s*(?:20\d{2}|present|current))\b/gi) || []).length;
  const roleSignals = (resumeText.match(/\b(intern|internship|developer|engineer|analyst|architect|consultant|freelance|associate|lead|manager)\b/gi) || []).length;
  const depthScore = wordCount >= 450 ? 22 : wordCount >= 280 ? 17 : wordCount >= 150 ? 12 : wordCount >= 60 ? 6 : 2;

  let experiencePct = 8;
  if (hasExperience) experiencePct += 26;
  experiencePct += Math.min(24, durationHits * 6);
  experiencePct += Math.min(16, roleSignals * 4);
  experiencePct += depthScore;
  experiencePct += Math.min(10, Math.round(checklist.verbCount * 1.5));
  experiencePct = Math.min(100, Math.max(8, experiencePct));

  const leadershipVerbs = ["led", "mentored", "spearheaded", "architected", "managed", "orchestrated", "collaborated", "owned", "founded", "coordinated", "directed", "trained", "reviewed"];
  const leadershipHits = leadershipVerbs.filter(v => lower.includes(v)).length;
  const initiativeSignals = (resumeText.match(/\b(leadership|mentor|mentoring|cross-functional|stakeholder|agile|scrum|open[- ]source|hackathon|volunteer|captain|president|coordinator|initiative|ownership)\b/gi) || []).length;
  const hasSummary = Boolean(checklist.items.find(i => i.text === "Professional Summary")?.ok);
  const hasCerts = Boolean(checklist.items.find(i => i.text === "Certifications")?.ok);

  let leadershipPct = 10;
  leadershipPct += Math.min(42, leadershipHits * 9);
  leadershipPct += Math.min(28, initiativeSignals * 7);
  if (hasSummary) leadershipPct += 10;
  if (hasCerts) leadershipPct += 10;
  leadershipPct = Math.min(100, Math.max(10, leadershipPct));

  const metricCount = checklist.metricsMatches.length;
  const impactVerbs = ["reduced", "increased", "improved", "accelerated", "saved", "boosted", "decreased", "grew", "cut", "achieved"];
  const impactVerbHits = impactVerbs.filter(v => lower.includes(v)).length;

  let metricsPct;
  if (metricCount === 0) {
    metricsPct = Math.min(26, 10 + impactVerbHits * 4);
  } else if (metricCount === 1) {
    metricsPct = 36 + Math.min(8, impactVerbHits * 2);
  } else if (metricCount === 2) {
    metricsPct = 56 + Math.min(8, impactVerbHits * 2);
  } else if (metricCount === 3) {
    metricsPct = 72 + Math.min(8, impactVerbHits * 2);
  } else if (metricCount === 4) {
    metricsPct = 84 + Math.min(6, impactVerbHits * 2);
  } else {
    metricsPct = Math.min(98, 88 + Math.min(10, (metricCount - 4) * 3));
  }

  let lengthBonus = 0;
  if (wordCount >= 200 && wordCount <= 1200) lengthBonus = 15;
  else if (wordCount >= 100) lengthBonus = 8;
  const contactBonus = (checklist.hasEmail ? 5 : 0) + (checklist.hasPhone ? 5 : 0);
  const formattingPct = Math.min(100, Math.max(15, Math.round(checklist.checklistScore * 0.75 + lengthBonus + contactBonus)));

  return [
    { label: "Technical Skills", pct: technicalPct, color: "#2563EB" },
    { label: "Projects & Portfolio", pct: projectsPct, color: "#7C3AED" },
    { label: "Experience & Depth", pct: experiencePct, color: "#059669" },
    { label: "Leadership & Initiative", pct: leadershipPct, color: "#F59E0B" },
    { label: "Quantifiable Results", pct: metricsPct, color: "#EF4444" },
    { label: "ATS Formatting", pct: formattingPct, color: "#0891B2" }
  ];
}

// Generate dynamic, JD-technology-specific interview questions
function generateInterviewQuestions(jdSkills = [], matchedSkills = [], missingSkills = [], jdText = "", resumeText = "") {
  const techJdSkills = jdSkills.filter(s => !SOFT_SKILL_SET.has(s.toLowerCase()));
  const techResumeSkills = extractSkills(resumeText).filter(s => !SOFT_SKILL_SET.has(s.toLowerCase()));

  const topicOrder = [];
  const topicLabels = new Map();

  for (const skill of techJdSkills) {
    const key = SKILL_ALIASES[skill.toLowerCase()];
    if (key && TECH_QUESTION_BANK[key]) {
      if (!topicOrder.includes(key)) {
        topicOrder.push(key);
        topicLabels.set(key, skill);
      }
    }
  }

  if (topicOrder.length === 0) {
    for (const skill of techResumeSkills) {
      const key = SKILL_ALIASES[skill.toLowerCase()];
      if (key && TECH_QUESTION_BANK[key] && !topicOrder.includes(key)) {
        topicOrder.push(key);
        topicLabels.set(key, skill);
      }
    }
  }

  const technical = [];
  const usedQuestions = new Set();
  const maxTechnical = 8;

  for (let round = 0; round < 4 && technical.length < maxTechnical; round++) {
    for (const topic of topicOrder) {
      if (technical.length >= maxTechnical) break;
      const bank = TECH_QUESTION_BANK[topic];
      if (bank && bank[round] && !usedQuestions.has(bank[round])) {
        technical.push(bank[round]);
        usedQuestions.add(bank[round]);
      }
    }
  }

  for (const skill of techJdSkills) {
    if (technical.length >= maxTechnical) break;
    const key = SKILL_ALIASES[skill.toLowerCase()];
    if (!key || !TECH_QUESTION_BANK[key]) {
      const customQ = `How have you used ${skill} in production, and what are the most common bottlenecks or pitfalls to avoid when scaling ${skill}?`;
      if (!usedQuestions.has(customQ)) {
        technical.push(customQ);
        usedQuestions.add(customQ);
      }
    }
  }

  if (technical.length < 5) {
    const genericTech = [
      "How do you structure clean, maintainable modules and handle edge-case error propagation in a growing codebase?",
      "What are the key factors you inspect first when diagnosing slow API responses or database bottlenecks?",
      "Explain how automated unit and integration tests fit into your development workflow before merging code.",
      "How do you design API authentication, input validation, and secret management safely in production?",
      "Describe a challenging debugging session where logs alone weren't enough--how did you isolate the root cause?"
    ];
    for (const q of genericTech) {
      if (technical.length >= 5) break;
      if (!usedQuestions.has(q)) {
        technical.push(q);
        usedQuestions.add(q);
      }
    }
  }

  const topicSet = new Set(topicOrder);
  const hasFrontend = ["react", "nextjs", "vue", "angular", "javascript", "typescript", "html_css", "tailwind", "redux"].some(t => topicSet.has(t));
  const hasBackend = ["nodejs", "express", "python", "django", "flask", "fastapi", "java", "spring", "go", "rust", "csharp", "php", "rest", "graphql", "microservices"].some(t => topicSet.has(t));
  const hasDataDb = ["sql", "postgresql", "mysql", "mongodb", "redis", "elasticsearch", "kafka"].some(t => topicSet.has(t));
  const hasCloud = ["aws", "azure", "gcp", "docker", "kubernetes", "cicd", "terraform", "linux"].some(t => topicSet.has(t));
  const hasAI = ["ml", "dl", "nlp", "llm", "data"].some(t => topicSet.has(t));
  const hasMobile = ["mobile", "reactnative"].some(t => topicSet.has(t));

  const primarySkill = techJdSkills[0] || matchedSkills[0] || "your core stack";
  const secondarySkill = techJdSkills[1] || techJdSkills[0] || "backend services";
  const missingTech = missingSkills.filter(s => !SOFT_SKILL_SET.has(s.toLowerCase()));
  const rampUpSkill = missingTech[0] || secondarySkill;

  const behavioral = [
    `Tell me about a challenging technical problem you solved while building with ${primarySkill}. What tradeoffs did you consider?`,
    `The job description emphasizes ${rampUpSkill}. Describe a time you had to quickly learn an unfamiliar technology under a tight deadline.`,
    `Describe a time you discovered a performance bottleneck or production bug in ${secondarySkill}--how did you communicate and resolve it?`,
    "Tell me about a disagreement with a teammate or product manager over technical architecture or code quality, and how you aligned on a solution.",
    "Share an example of when you took ownership beyond your assigned tickets to improve reliability, developer velocity, or user experience.",
    "How do you balance shipping features quickly against writing tests, documentation, and paying down technical debt?"
  ];

  const systemDesign = [];
  if (hasFrontend) {
    const feTech = topicLabels.get("nextjs") || topicLabels.get("react") || topicLabels.get("angular") || topicLabels.get("vue") || "React";
    systemDesign.push(
      `Design a high-performance, real-time analytics dashboard using ${feTech} supporting 10k+ live rows, client caching, and optimistic UI updates.`,
      `Architect a multi-tenant web frontend in ${feTech} with role-based access control, code splitting, and sub-second First Contentful Paint.`
    );
  }
  if (hasAI) {
    const aiTech = topicLabels.get("llm") || topicLabels.get("ml") || topicLabels.get("python") || "Python";
    systemDesign.push(
      `Design a scalable RAG-based document Q&A system using ${aiTech}, covering chunking, vector indexing, rate limiting, and hallucination guardrails.`,
      "Design an ML inference & evaluation pipeline that handles traffic spikes with batching, model versioning, and latency monitoring."
    );
  }
  if (hasBackend || hasDataDb) {
    const beTech = topicLabels.get("spring") || topicLabels.get("nodejs") || topicLabels.get("fastapi") || topicLabels.get("django") || topicLabels.get("go") || primarySkill;
    const dbTech = topicLabels.get("postgresql") || topicLabels.get("mysql") || topicLabels.get("mongodb") || topicLabels.get("sql") || "a relational database";
    systemDesign.push(
      `Design a scalable ${beTech} API and ${dbTech} schema for an e-commerce checkout service with idempotency, rate limiting, and Redis caching.`,
      `Design a real-time notification and job-queue system handling 100k events/min with retries, dead-letter queues, and zero duplicate deliveries.`
    );
  }
  if (hasCloud) {
    const cloudTech = topicLabels.get("kubernetes") || topicLabels.get("aws") || topicLabels.get("docker") || "cloud infrastructure";
    systemDesign.push(
      `Architect a multi-region, zero-downtime deployment pipeline on ${cloudTech} with autoscaling, observability, and automated rollback.`
    );
  }
  if (hasMobile) {
    const mobTech = topicLabels.get("reactnative") || topicLabels.get("mobile") || "mobile";
    systemDesign.push(
      `Design an offline-first ${mobTech} application with background sync, conflict resolution, and smooth 60fps feed scrolling.`
    );
  }

  const defaultSystemDesign = [
    "Design a URL shortener like bit.ly with custom aliases, analytics tracking, and high read availability.",
    "Design a distributed rate limiter and API gateway protecting downstream services from traffic spikes.",
    "Design a scalable file upload and background processing pipeline (e.g., PDF parsing/media conversion) with status webhooks.",
    "How would you design a multi-tenant SaaS application with strict tenant data isolation and per-tenant usage quotas?",
    "Design a distributed caching layer and cache-invalidation strategy for a read-heavy web platform."
  ];
  for (const q of defaultSystemDesign) {
    if (systemDesign.length >= 6) break;
    if (!systemDesign.includes(q)) systemDesign.push(q);
  }

  return {
    Technical: technical,
    Behavioral: behavioral,
    "System Design": systemDesign,
    detectedTechnologies: techJdSkills.slice(0, 8)
  };
}

// Generate step-by-step improvement roadmap
function generateRoadmap(missingSkills, atsScore, matchScore) {
  const steps = [];
  let currentGain = 0;

  if (missingSkills.length > 0) {
    steps.push({
      step: 1,
      action: `Add key missing skills: ${missingSkills.slice(0, 3).join(", ")}`,
      gain: "+6%"
    });
    currentGain += 6;
  }

  steps.push({
    step: steps.length + 1,
    action: "Incorporate metrics (percentages, speed, scale) into your experience bullets",
    gain: "+5%"
  });
  currentGain += 5;

  if (atsScore < 85) {
    steps.push({
      step: steps.length + 1,
      action: "Include LinkedIn, GitHub, and explicit Education/Skills section titles",
      gain: "+4%"
    });
    currentGain += 4;
  }

  steps.push({
    step: steps.length + 1,
    action: "Highlight cloud, automated testing, or production deployment workflows",
    gain: "+3%"
  });
  currentGain += 3;

  const expectedScore = Math.min(98, matchScore + currentGain);
  return { steps, totalGain: `+${currentGain}%`, expectedScore };
}

// Stage 6: Anti-Hallucination Validation Layer
// Verifies every matched/missing skill has verified evidence in JD & Resume and respects canonical aliases
function validateSkillComparison(jdRecords, resumeRecords) {
  const resumeByCanonical = new Map(resumeRecords.map((r) => [r.canonical, r]));
  const jdByCanonical = new Map(jdRecords.map((j) => [j.canonical, j]));

  const matchedRecords = [];
  const missingRecords = [];
  const preferredMissingRecords = [];

  for (const jdItem of jdByCanonical.values()) {
    const resumeHit = resumeByCanonical.get(jdItem.canonical);
    if (resumeHit) {
      matchedRecords.push({
        skill: jdItem.skill,
        canonical: jdItem.canonical,
        resumeMatchedAs: resumeHit.skill,
        priority: jdItem.priority,
        resumeSection: resumeHit.section,
        resumeSnippet: resumeHit.snippet,
        jdSection: jdItem.section,
        jdSnippet: jdItem.snippet,
      });
    } else if (jdItem.priority === "preferred") {
      preferredMissingRecords.push({
        skill: jdItem.skill,
        canonical: jdItem.canonical,
        priority: "preferred",
        jdSection: jdItem.section,
        jdSnippet: jdItem.snippet,
      });
    } else {
      missingRecords.push({
        skill: jdItem.skill,
        canonical: jdItem.canonical,
        priority: "mandatory",
        jdSection: jdItem.section,
        jdSnippet: jdItem.snippet,
      });
    }
  }

  return { matchedRecords, missingRecords, preferredMissingRecords };
}

// Main Hybrid Analyzer Pipeline
function analyzeResumeMatch(resumeText, jdText) {
  const cleanedResume = cleanDocumentText(resumeText);
  const cleanedJd = cleanDocumentText(jdText);

  const jdRecords = extractSkillRecords(cleanedJd, { isJD: true });
  const resumeRecords = extractSkillRecords(cleanedResume, { isJD: false });

  const { matchedRecords, missingRecords, preferredMissingRecords } = validateSkillComparison(jdRecords, resumeRecords);

  const matched = matchedRecords.map((m) => m.skill);
  const missing = missingRecords.map((m) => m.skill);
  const preferredMissing = preferredMissingRecords.map((m) => m.skill);
  const resumeSkills = resumeRecords.map((r) => r.skill);
  const allJdSkills = jdRecords.map((j) => j.skill);

  const checklist = evaluateATSChecklist(cleanedResume);

  // Weighted match score: mandatory requirements count 85% (or 100% if no preferred skills), preferred count 15%
  const mandatoryTotal = matchedRecords.filter((m) => m.priority === "mandatory").length + missingRecords.length;
  const mandatoryMatched = matchedRecords.filter((m) => m.priority === "mandatory").length;
  const preferredTotal = matchedRecords.filter((m) => m.priority === "preferred").length + preferredMissingRecords.length;
  const preferredMatched = matchedRecords.filter((m) => m.priority === "preferred").length;

  let matchScore;
  if (mandatoryTotal > 0 && preferredTotal > 0) {
    const mandRatio = mandatoryMatched / mandatoryTotal;
    const prefRatio = preferredMatched / preferredTotal;
    matchScore = Math.round((mandRatio * 0.85 + prefRatio * 0.15) * 100);
  } else if (mandatoryTotal > 0) {
    matchScore = Math.round((mandatoryMatched / mandatoryTotal) * 100);
  } else if (preferredTotal > 0) {
    matchScore = Math.round((preferredMatched / preferredTotal) * 100);
  } else {
    matchScore = Math.min(75, Math.max(20, resumeSkills.length * 7));
  }

  // ATS Score calculation based on checklist and verified match
  let atsScore = Math.round((checklist.checklistScore * 0.6) + (matchScore * 0.4));
  atsScore = Math.min(100, Math.max(30, atsScore));

  const hiringProbability = matchScore >= 70 ? "High" : matchScore >= 45 ? "Medium" : "Low";

  // Evidence-backed Strengths and Improvements
  const strengths = [];
  if (matchedRecords.length > 0) {
    const example = matchedRecords[0];
    strengths.push(
      `Matches ${matchedRecords.length} verified requirement${matchedRecords.length > 1 ? "s" : ""}: ${matched.slice(0, 4).join(", ")} (e.g., ${example.resumeMatchedAs} in ${example.resumeSection}).`
    );
  }
  if (checklist.items.find(i => i.text === "Projects")?.ok) {
    strengths.push("Hands-on Projects section clearly listed with practical demonstrations.");
  }
  if (checklist.items.find(i => i.text === "Contact Information")?.ok) {
    strengths.push("Complete and accessible contact credentials ready for HR screening.");
  }
  if (checklist.verbCount >= 3) {
    strengths.push("Strong action verbs utilized across professional experiences.");
  }

  const improvements = [];
  if (missing.length > 0) {
    improvements.push(`Target mandatory missing requirements: ${missing.slice(0, 5).join(", ")}.`);
  }
  if (preferredMissing.length > 0) {
    improvements.push(`Preferred / bonus skills to strengthen fit: ${preferredMissing.slice(0, 3).join(", ")}.`);
  }
  if (!checklist.items.find(i => i.text === "Quantifiable Metrics")?.ok) {
    improvements.push("Add quantifiable metrics (e.g. 40% faster, 10k users) to demonstrate impact.");
  }
  if (!checklist.items.find(i => i.text === "LinkedIn/GitHub")?.ok) {
    improvements.push("Add clickable links to your LinkedIn profile and GitHub repository.");
  }
  if (!checklist.items.find(i => i.text === "Certifications")?.ok) {
    improvements.push("Consider acquiring recognized cloud or technical certifications.");
  }

  const aiSuggestions = generateAISuggestions(missing, cleanedResume, checklist.metricsMatches);
  const skillReplacements = generateSkillReplacements(resumeSkills);
  const impactScores = calculateImpactScores(matchScore, atsScore, checklist, cleanedResume, cleanedJd, resumeSkills, matched, allJdSkills);
  const roadmap = generateRoadmap(missing, atsScore, matchScore);
  const interviewQuestions = generateInterviewQuestions(allJdSkills, matched, missing, cleanedJd, cleanedResume);

  return {
    matchScore,
    atsScore,
    hiringProbability,
    matchedSkills: matched,
    missingSkills: missing,
    preferredSkills: preferredMissing,
    evidence: {
      matched: matchedRecords,
      missing: missingRecords,
      preferredMissing: preferredMissingRecords,
    },
    resumeSkills,
    totalJdSkills: allJdSkills.length,
    checklist,
    strengths,
    improvements,
    aiSuggestions,
    skillReplacements,
    impactScores,
    roadmap,
    interviewQuestions,
    validated: true,
    engine: "SmartHire Hybrid Engine v5 (Evidence-Verified)"
  };
}

module.exports = {
  analyzeResumeMatch,
  extractSkills,
  extractSkillRecords,
  normalizeSkill,
  generateInterviewQuestions,
};
