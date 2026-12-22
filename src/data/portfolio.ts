/**
 * ─────────────────────────────────────────────────────────────
 *  SINGLE SOURCE OF TRUTH – edit this file to update the site.
 * ─────────────────────────────────────────────────────────────
 *  Everything on the page (hero, skills, education, experience,
 *  projects + deep-dive pages, achievements, contact, the AI
 *  assistant and the terminal) is generated from this data.
 *
 *  Images live in /public/images and are referenced as "/images/<file>".
 */

/* ───────────────────────── Types ───────────────────────── */

export interface Link {
  label: string;
  url: string;
}

export interface SkillItem {
  name: string;
  /** Iconify icon id – browse at https://icon-sets.iconify.design */
  icon: string;
  /** Optional icon for dark mode, for logos that are too dark on a dark background */
  iconDark?: string;
}

export interface SkillGroup {
  title: string;
  subtitle: string;
  items: SkillItem[];
}

export interface EducationItem {
  school: string;
  logo: string;
  degree: string;
  period?: string;
  score?: string;
}

export interface ExperienceItem {
  role: string;
  company: string;
  logo: string;
  /** e.g. "Gurugram, Haryana, India" – optional, shown next to the company */
  location?: string;
  /** "Mon YYYY – Present" or "Mon YYYY – Mon YYYY"; duration is computed from it */
  period: string;
  summary: string;
  highlightsTitle: string;
  highlights: string[];
  stack: string[];
}

export type ProjectCategory = "Production" | "Personal";

export interface ProjectItem {
  /** URL slug → /projects/<id> */
  id: string;
  title: string;
  category: ProjectCategory;
  badge: string;
  /** Logo or screenshot, shown whole on a dark plate */
  image?: string;
  /** One-line summary shown on the card */
  tagline: string;
  /** Data / request flow, rendered as an animated pipeline */
  architecture: string[];
  problem?: string;
  impact?: string;
  /** Short, verifiable numbers shown as chips */
  metrics?: string[];
  stack: string[];
  links?: Link[];
  deepDive: {
    /** Longer description shown at the top of the deep-dive page */
    overview: string;
    /** e.g. "Ownership: design → build → production" */
    scope?: string;
    highlightsTitle?: string;
    highlights: string[];
    /** Optional – add design decisions / trade-offs when you have them */
    decisions?: { title: string; detail: string }[];
    /** Optional – challenges you hit and how you solved them */
    challenges?: { title: string; detail: string }[];
    /** Optional – what you learned */
    learnings?: string[];
  };
}

export interface AchievementItem {
  title: string;
  description: string;
  image: string;
  kind: "Achievement" | "Certification";
  links: Link[];
}

/* ───────────────────────── Profile ───────────────────────── */

export const PROFILE = {
  name: "Vishal Nishad",
  firstName: "Vishal",
  role: "Backend Engineer",
  company: "Quicket Solutions",
  location: "India",
  openToWork: true,
  email: "vishalnishadnv@gmail.com",
  phone: "+91-8076143667",
  github: "https://github.com/Vishal-Nishad",
  linkedin: "https://www.linkedin.com/in/vishalnishad80/",
  resumeUrl:
    "https://drive.google.com/file/d/1ofFdKF_mqscH8WvXkSObnVvC9kK7Ldlu/view?usp=sharing",
  siteUrl: "https://vishal-nishad.vercel.app",
  greeting: "Hi, I'm Vishal",
  rotatingRoles: [
    "Backend Engineer",
    "Cloud-Native Builder",
    "Distributed Systems",
    "AWS Serverless",
    "Event-Driven Microservices",
  ],
  summary:
    "A passionate Backend Engineer currently working at Quicket Solutions, contributing to the digitization of US government ecosystems including law enforcement, judiciary systems, court workflows, and citation payment platforms by building scalable cloud-native solutions using Python, JavaScript, AWS serverless technologies, and distributed event-driven microservices architectures.",
};

/** Headline numbers – every value comes straight from the experience section. */
export const IMPACT_STATS = [
  { value: "~99.9%", label: "fewer processing errors", detail: "Crash Reporting offloaded to AWS Lambda" },
  { value: "~95%", label: "less manual data entry", detail: "IDOT crash certification automation" },
  { value: "350+", label: "fields auto-populated", detail: "Across 15+ real-world accident scenarios" },
  { value: "0", label: "manual effort on rollover", detail: "Range-batch ticket leasing system" },
];

/* ───────────────────────── Skills ───────────────────────── */

export const SKILLS: { title: string; subtitle: string; groups: SkillGroup[] } = {
  title: "Skills",
  subtitle:
    "Backend Engineer focused on scalable cloud-native platforms, distributed systems, and event-driven microservices.",
  groups: [
    {
      title: "Programming Languages",
      subtitle: "What I write production code in",
      items: [
        { name: "Python", icon: "logos:python" },
        { name: "TypeScript", icon: "logos:typescript-icon" },
        { name: "Rust", icon: "logos:rust", iconDark: "simple-icons:rust" },
        { name: "SQL", icon: "vscode-icons:file-type-sql" },
        { name: "JavaScript", icon: "logos:javascript" },
        { name: "Java", icon: "logos:java" },
        { name: "HTML", icon: "vscode-icons:file-type-html" },
        { name: "CSS", icon: "vscode-icons:file-type-css" },
      ],
    },
    {
      title: "Frameworks",
      subtitle: "APIs, testing & data tooling",
      items: [
        { name: "FastAPI", icon: "logos:fastapi-icon" },
        { name: "Web2Py", icon: "devicon:web2py", iconDark: "devicon-plain:web2py" },
        { name: "Django", icon: "logos:django-icon" },
        { name: "React.js", icon: "logos:react" },
        { name: "Pytest", icon: "devicon:pytest" },
        { name: "Unittest", icon: "mdi:test-tube" },
        { name: "Pandas", icon: "logos:pandas-icon", iconDark: "simple-icons:pandas" },
        { name: "NumPy", icon: "logos:numpy" },
      ],
    },
    {
      title: "Databases",
      subtitle: "Relational & document stores",
      items: [
        { name: "MySQL", icon: "logos:mysql-icon", iconDark: "devicon-plain:mysql" },
        { name: "PostgreSQL", icon: "logos:postgresql" },
        { name: "MongoDB", icon: "logos:mongodb-icon" },
      ],
    },
    {
      title: "Tools & Technologies",
      subtitle: "AWS serverless, containers & observability",
      items: [
        { name: "AWS", icon: "logos:aws", iconDark: "simple-icons:amazonwebservices" },
        { name: "Git", icon: "logos:git-icon" },
        { name: "Docker", icon: "logos:docker-icon" },
        { name: "CloudWatch", icon: "logos:aws-cloudwatch" },
        { name: "Lambda", icon: "logos:aws-lambda" },
        { name: "S3", icon: "logos:aws-s3" },
        { name: "SNS", icon: "logos:aws-sns" },
        { name: "SQS", icon: "logos:aws-sqs" },
        { name: "EC2", icon: "logos:aws-ec2" },
        { name: "ECS", icon: "logos:aws-ecs" },
      ],
    },
    {
      title: "Core Skills",
      subtitle: "Engineering principles I build with",
      items: [
        { name: "REST APIs", icon: "mdi:api" },
        { name: "OOP", icon: "mdi:cube-outline" },
        { name: "SOLID Principles", icon: "mdi:shape-outline" },
        { name: "Design Patterns", icon: "mdi:vector-arrange-above" },
        { name: "Agile Development", icon: "mdi:lightning-bolt-outline" },
      ],
    },
  ],
};

/* ───────────────────────── Education ───────────────────────── */

export const EDUCATION: EducationItem[] = [
  {
    school: "Gurugram University",
    logo: "/images/gurugram_university.jpg",
    degree:
      "B.Tech in Computer Science and Engineering (Specialization: Artificial Intelligence)",
    period: "July 2020 – June 2024",
    score: "CGPA: 7.8",
  },
  {
    school: "Jiwan Jyoti Public School",
    logo: "/images/jiwan_jyoti.jpg",
    degree: "Senior Secondary Education",
    score: "CGPA: 8.6",
  },
];

/* ───────────────────────── Experience ───────────────────────── */

export const EXPERIENCE: ExperienceItem[] = [
  {
    role: "Associate Software Engineer",
    company: "Quicket Solutions",
    logo: "/images/quicket_solutions.jpg",
    period: "May 2025 – Present",
    summary:
      "Working as a Backend Engineer, contributing to the digitization of U.S. government ecosystems – including law enforcement, judiciary systems, court workflows, and citation payment platforms – by building scalable cloud-native solutions using Python, JavaScript, AWS serverless technologies, and distributed event-driven microservices architectures.",
    highlightsTitle: "Below are some contributions I have made:",
    highlights: [
      "Resolved critical 502 gateway failures and Web2Py throughput bottlenecks in the Crash Reporting module by offloading crash image processing, XML/PDF generation, and JSON schema validation to AWS Lambda, and migrating file workflows to AWS S3 using signed and pre-signed POST URLs – improving response reliability and reducing processing errors by ~99.9%.",
      "Built a centralized composite-based JSON validation framework inspired by Pydantic, replacing large if-else validation chains and cutting validation-related bugs while improving scalability and long-term maintainability.",
      "Architected and developed a new range-batch based ticket leasing system, eliminating duplicate ticket allocation, resolving race conditions, and fully automating yearly ticket rollover workflows with zero manual operational effort.",
      "Stabilized the legacy ticket leasing platform by implementing idempotency for ticket reconciliation in offline/mobile sync scenarios to prevent stale ticket reuse and duplicate allocations across distributed devices; introduced retry mechanisms, MySQL GET_LOCK concurrency controls, and proactive monitoring via CloudWatch and Slack integrations to detect ticket pool exhaustion.",
      "Designed and implemented a configurable rule-engine platform using contract-driven JSON schemas to standardize citation and court-hearing workflows across .NET and Android applications for multi-county clients; also built TDD-based rule validation, automated test suites, and internal QA/dev tools for managing rules, metadata, and testing new builds safely and efficiently.",
      "Worked on a FastAPI-based US courts ticket payment platform and external service integrations including LEADER Tracker and Spillman, using event-driven AWS microservices built with SNS, SQS, DLQ, and Lambda.",
      "Automated population of 350+ crash-report fields across 15+ real-world accident scenarios for Crash client IDOT certification, cutting manual data entry time by ~95% and significantly reducing manual effort for support and onboarding teams.",
    ],
    stack: [
      "Python",
      "JavaScript",
      "FastAPI",
      "Web2Py",
      "AWS Lambda",
      "S3",
      "SNS",
      "SQS",
      "CloudWatch",
      "MySQL",
    ],
  },
];

/* ───────────────────────── Projects ─────────────────────────
 *  "Production" case studies are written only from the
 *  experience bullets above – no invented numbers.
 *  "Personal" projects are kept as they were on the old site.
 *  Add decisions / challenges / learnings to any deepDive and the
 *  deep-dive page will show them automatically.
 */

export const PROJECTS: ProjectItem[] = [
  {
    id: "serverless-crash-reporting",
    title: "Serverless Crash Reporting Pipeline",
    category: "Production",
    badge: "Production · Quicket Solutions",
    tagline:
      "Moved heavy crash-report processing out of the Web2Py request path into AWS Lambda + S3 – ending 502 gateway failures.",
    problem:
      "The Crash Reporting module was hitting critical 502 gateway failures and Web2Py throughput bottlenecks because crash image processing, XML/PDF generation, and JSON schema validation all ran inside the web application.",
    architecture: [
      "Crash Report Client",
      "Web2Py App",
      "S3 Pre-signed POST",
      "AWS Lambda Workers",
      "XML / PDF + Validation",
      "S3 Storage",
    ],
    impact:
      "Improved response reliability and reduced processing errors by ~99.9%.",
    metrics: ["~99.9% fewer processing errors", "502 failures resolved", "Serverless offload"],
    stack: ["Python", "Web2Py", "AWS Lambda", "AWS S3", "Pre-signed URLs", "JSON Schema"],
    deepDive: {
      scope: "Backend · Serverless architecture · Production fix",
      overview:
        "Crash reports in a law-enforcement platform carry images, structured XML and generated PDFs. Doing all of that work synchronously inside Web2Py tied up the application and surfaced as 502 gateway errors. The fix was architectural: keep the web tier thin, upload files straight to S3, and push the heavy processing to AWS Lambda.",
      highlightsTitle: "What I built",
      highlights: [
        "Offloaded crash image processing, XML/PDF generation, and JSON schema validation from Web2Py to AWS Lambda.",
        "Migrated file workflows to AWS S3 using signed and pre-signed POST URLs, so file bytes no longer pass through the application server.",
        "Resolved the critical 502 gateway failures and Web2Py throughput bottlenecks in the Crash Reporting module.",
        "Result: improved response reliability and ~99.9% reduction in processing errors.",
        "In the same crash-reporting domain: automated population of 350+ crash-report fields across 15+ real-world accident scenarios for Crash client IDOT certification, cutting manual data entry time by ~95%.",
      ],
    },
  },
  {
    id: "range-batch-ticket-leasing",
    title: "Range-Batch Ticket Leasing System",
    category: "Production",
    badge: "Production · Distributed Systems",
    tagline:
      "A new ticket allocation system that removed duplicate allocation and race conditions across distributed, offline-capable devices.",
    problem:
      "The legacy ticket leasing platform suffered duplicate ticket allocation and race conditions, offline/mobile sync could reuse stale tickets across distributed devices, and yearly ticket rollover was a manual operation.",
    architecture: [
      "Mobile / Offline Devices",
      "Leasing API",
      "Range-Batch Allocator",
      "MySQL GET_LOCK",
      "CloudWatch + Slack Alerts",
    ],
    impact:
      "Eliminated duplicate ticket allocation, resolved race conditions, and fully automated yearly ticket rollover with zero manual operational effort.",
    metrics: ["Duplicate allocation eliminated", "Zero-touch yearly rollover", "Idempotent sync"],
    stack: ["Python", "MySQL", "GET_LOCK", "Idempotency", "Retries", "AWS CloudWatch", "Slack"],
    deepDive: {
      scope: "Architecture → Implementation → Production stabilization",
      overview:
        "Citation tickets are leased to field devices that may work offline and sync later. Two problems had to be solved: stabilize the legacy platform that was already in production, and design a new range-batch based leasing system that makes duplicates structurally impossible.",
      highlightsTitle: "What I built",
      highlights: [
        "Architected and developed a new range-batch based ticket leasing system, eliminating duplicate ticket allocation and resolving race conditions.",
        "Fully automated yearly ticket rollover workflows with zero manual operational effort.",
        "Stabilized the legacy platform by implementing idempotency for ticket reconciliation in offline/mobile sync scenarios, preventing stale ticket reuse and duplicate allocations across distributed devices.",
        "Introduced retry mechanisms and MySQL GET_LOCK concurrency controls.",
        "Added proactive monitoring via CloudWatch and Slack integrations to detect ticket pool exhaustion before it impacts users.",
      ],
    },
  },
  {
    id: "contract-driven-rule-engine",
    title: "Contract-Driven Rule Engine Platform",
    category: "Production",
    badge: "Production · Platform Design",
    tagline:
      "A configurable rule engine using JSON schema contracts to standardize citation and court-hearing workflows across .NET and Android apps.",
    problem:
      "Citation and court-hearing workflows had to be standardized across .NET and Android applications for multiple county clients.",
    architecture: [
      "Internal Rule Tools",
      "JSON Schema Contracts",
      "TDD Rule Validation",
      ".NET + Android Apps",
      "Multi-County Workflows",
    ],
    impact:
      "Standardized citation and court-hearing workflows across .NET and Android applications for multi-county clients, with tooling to manage rules and test new builds safely.",
    metrics: ["Multi-county", "Cross-platform contracts", "TDD"],
    stack: ["Python", "JSON Schema", "TDD", "Automated Testing", ".NET", "Android"],
    deepDive: {
      scope: "Design → Implementation → Internal tooling",
      overview:
        "Instead of hard-coding county-specific behaviour into each client application, rules are described as contract-driven JSON schemas that every client consumes – so one definition drives the same workflow on .NET and Android.",
      highlightsTitle: "What I built",
      highlights: [
        "Designed and implemented a configurable rule-engine platform using contract-driven JSON schemas.",
        "Standardized citation and court-hearing workflows across .NET and Android applications for multi-county clients.",
        "Built TDD-based rule validation and automated test suites.",
        "Built internal QA/dev tools for managing rules and metadata, and for testing new builds safely and efficiently.",
      ],
    },
  },
  {
    id: "court-ticket-payments",
    title: "US Courts Ticket Payment Platform",
    category: "Production",
    badge: "Production · Event-Driven",
    tagline:
      "FastAPI payment platform and external justice-system integrations built on event-driven AWS microservices.",
    problem:
      "Court ticket payments and external service integrations (LEADER Tracker, Spillman) needed to run reliably across independent services.",
    architecture: [
      "Payment Request",
      "FastAPI Service",
      "SNS Topics",
      "SQS + DLQ",
      "Lambda Consumers",
      "LEADER Tracker / Spillman",
    ],
    impact:
      "Services communicate through SNS/SQS, and dead-letter queues keep failed messages for retry instead of losing them.",
    stack: ["Python", "FastAPI", "AWS SNS", "AWS SQS", "DLQ", "AWS Lambda"],
    deepDive: {
      scope: "Backend services · Integrations",
      overview:
        "A FastAPI-based platform for paying US court tickets, plus integrations with external services such as LEADER Tracker and Spillman, built as event-driven AWS microservices.",
      highlightsTitle: "What I worked on",
      highlights: [
        "Worked on the FastAPI-based US courts ticket payment platform.",
        "Built external service integrations including LEADER Tracker and Spillman.",
        "Used event-driven AWS microservices built with SNS, SQS, DLQ, and Lambda.",
      ],
    },
  },
  {
    id: "composite-json-validation",
    title: "Composite JSON Validation Framework",
    category: "Production",
    badge: "Production · Internal Framework",
    tagline:
      "A centralized, composite-based validation framework inspired by Pydantic that replaced large if-else validation chains.",
    problem:
      "Validation logic was spread across large if-else chains, which made it bug-prone and hard to scale or maintain.",
    architecture: [
      "Incoming JSON",
      "Composite Validators",
      "Reusable Rules",
      "Structured Errors",
    ],
    impact:
      "Cut validation-related bugs while improving scalability and long-term maintainability.",
    stack: ["Python", "Composite Pattern", "OOP", "JSON"],
    deepDive: {
      scope: "Framework design",
      overview:
        "Validation rules are composed from small reusable pieces (the Composite design pattern) instead of being written as long conditional blocks, giving one central place to define and evolve validation.",
      highlightsTitle: "What I built",
      highlights: [
        "Built a centralized composite-based JSON validation framework inspired by Pydantic.",
        "Replaced large if-else validation chains.",
        "Cut validation-related bugs while improving scalability and long-term maintainability.",
      ],
    },
  },
  {
    id: "tech-arena",
    title: "Tech Arena",
    category: "Personal",
    badge: "Personal · Full Stack",
    image: "/images/tech_arena_logo.webp",
    tagline:
      "A live tech interview prep platform built with FastAPI, PostgreSQL and React + TypeScript, featuring sandboxed code judging and an LLM coach.",
    architecture: [
      "React + TypeScript",
      "Cloudflare Worker (/api proxy)",
      "FastAPI on Render",
      "Service → Repository",
      "PostgreSQL (Neon)",
      "Groq LLM · Code sandbox",
    ],
    metrics: ["JWT rotation + RBAC", "LLM + sandboxed code judging", "Deployed end to end with PostgreSQL"],
    stack: [
      "FastAPI",
      "PostgreSQL",
      "SQLAlchemy",
      "React",
      "Alembic",
      "Pydantic v2",
      "JWT",
      "Pytest",
      "TypeScript",
      "TanStack Query",
      "Cloudflare Workers",
      "Docker",
    ],
    links: [
      { label: "Live Link", url: "https://app.techarena.workers.dev/" },
      { label: "GitHub", url: "https://github.com/Vishal-Nishad/tech-arena-api" },
    ],
    deepDive: {
      overview:
        "Tech Arena is a full-stack DSA interview-prep platform: curated problem sets (Blind 75, Top Interview 150, NeetCode 150), persistent mock interviews, code Run/Submit against hidden test cases, progress analytics and an AI coach. I designed and built the FastAPI backend, the PostgreSQL data model, authentication, the React frontend and the deployment.",
      scope: "Solo build: API design → data model → auth → frontend → deployment",
      highlightsTitle: "Key engineering work",
      highlights: [
        "Layered FastAPI backend (router → service → repository) across 10 domain modules, with Pydantic v2 contracts, SQLAlchemy 2.0 and versioned Alembic migrations on PostgreSQL.",
        "Authentication from scratch: short-lived JWT access tokens, hashed refresh tokens in HttpOnly cookies rotated on every refresh, with reuse detection that revokes the whole token family; Argon2 password hashing, email verification with HMAC-hashed one-time codes, and resource-action RBAC checked on every endpoint.",
        "Concurrency-safe mock interviews: a session and its questions are written in one transaction; submissions lock the session row (SELECT … FOR UPDATE) and a unique constraint blocks duplicate submits from racing requests.",
        "Code judging without running user code on the API server: Run/Submit go to a sandboxed compiler API (Python, JavaScript, Java, C++), a LeetCode-style harness builds ListNode/TreeNode inputs, and hidden test cases never reach the client.",
        "LLM features on Groq: hints, code reviews, debriefs, a tutor chat and quizzes whose answers are verified by a second blind LLM pass; per-user 24-hour quotas, a guest mode with a shared daily limit, and plain-text fallbacks when the LLM is down.",
        "178 Pytest tests plus a PostgreSQL integration suite for locking behaviour; deployed on Neon, Render and Cloudflare Workers, with the Worker proxying /api so the SameSite refresh cookie stays same-site.",
      ],
    },
  },
  {
    id: "stayfinder",
    title: "StayFinder",
    category: "Personal",
    badge: "Personal · Backend System",
    image: "/images/styfinder_logo.png",
    tagline:
      "A production-oriented Airbnb-like booking platform built with a scalable monolith-first architecture using FastAPI and Docker.",
    architecture: [
      "Client",
      "FastAPI (Docker)",
      "RS256 JWT · Argon2id",
      "Redis Cache",
      "PostgreSQL + PostGIS",
      "MinIO (S3-style)",
    ],
    metrics: ["6+ LLD patterns", "Geospatial search", "Microservice-ready"],
    stack: [
      "FastAPI",
      "Docker",
      "PostgreSQL",
      "PostGIS",
      "SQLAlchemy",
      "Redis",
      "MinIO",
      "Pydantic",
      "Alembic",
    ],
    links: [
      {
        label: "Github Repo",
        url: "https://drive.google.com/file/d/139CGZ842wtGDyWA5P6PSLOdsTwibN2YI/view?usp=drivesdk/",
      },
    ],
    deepDive: {
      overview:
        "StayFinder is a production-oriented Airbnb-like booking platform built with a scalable monolith-first architecture using FastAPI and Docker, designed for future microservice extraction. The project focuses on real-world backend engineering concepts including secure authentication, geospatial search, async processing, caching, and distributed-system-ready architecture.",
      highlightsTitle: "Key engineering concepts and implementations",
      highlights: [
        "Designed a monolith-first booking platform using FastAPI and Docker, applying 6+ LLD design patterns (Observer, Strategy, Factory) across modular services with Pydantic schemas and Alembic migrations, designed for microservice extraction.",
        "Implemented production-grade auth with RS256 JWT rotation, Argon2id hashing, and Redis-backed caching for rate limiting and session management; integrated MinIO-based file storage with pre-signed URLs mirroring AWS S3 behavior.",
        "Built geospatial property search using PostgreSQL + PostGIS with ST_DWithin radius queries via SQLAlchemy, enabling users to discover nearby listings within configurable distances.",
      ],
    },
  },
  {
    id: "movie-recommendation-system",
    title: "Movie Recommendation System",
    category: "Personal",
    badge: "Personal · Machine Learning",
    image: "/images/movie_recommendation.webp",
    tagline:
      "A hybrid recommender combining collaborative and content-based filtering with cosine similarity scoring.",
    architecture: [
      "Movies + Ratings",
      "Preprocessing (Pandas · NumPy)",
      "Feature Engineering",
      "Hybrid Filtering",
      "Cosine Similarity",
      "Web Frontend",
    ],
    metrics: ["10,000+ movies", "50,000+ ratings", "Hybrid model"],
    stack: ["Python", "Scikit-learn", "Pandas", "NumPy", "HTML", "CSS"],
    links: [
      {
        label: "Report Link",
        url: "https://drive.google.com/file/d/139CGZ842wtGDyWA5P6PSLOdsTwibN2YI/view?usp=drivesdk/",
      },
    ],
    deepDive: {
      overview:
        "Built a hybrid Movie Recommendation System using collaborative and content-based filtering techniques with cosine similarity scoring, trained on 10,000+ movies and 50,000+ user ratings using Scikit-learn, Pandas, and NumPy. Designed an end-to-end recommendation pipeline from data preprocessing and feature engineering to frontend integration, delivering personalized movie suggestions based on user preferences and content similarity.",
      highlightsTitle: "Key engineering concepts and implementations",
      highlights: [
        "Built a hybrid movie recommendation engine using collaborative and content-based filtering with cosine similarity scoring, trained on 10,000 movies and 50,000 user ratings using Scikit-learn, Pandas, and NumPy.",
        "Designed end-to-end pipeline from data preprocessing to an HTML/CSS frontend, delivering personalized movie suggestions based on user viewing patterns and content similarity.",
      ],
    },
  },
  {
    id: "expense-management-system",
    title: "Expense Management System",
    category: "Personal",
    badge: "Personal · Full Stack",
    image: "/images/Expense_tracker.png",
    tagline:
      "A 3-tier expense manager integrating FastAPI, React.js and MySQL, with analytics dashboards for monthly and custom date-range insights.",
    architecture: ["React.js UI", "REST API", "FastAPI Backend", "MySQL", "Analytics Dashboard"],
    metrics: ["3-tier architecture", "Analytics dashboard"],
    stack: ["FastAPI", "React.js", "MySQL", "REST APIs", "OOP"],
    links: [
      {
        label: "Github Repo",
        url: "https://github.com/Vishal-Nishad/Project--Expense_Management_System",
      },
    ],
    deepDive: {
      overview:
        "Built a scalable 3-tier Expense Management System integrating FastAPI, React.js, and MySQL with RESTful APIs, implementing end-to-end full-stack workflows, authentication, CRUD operations, and modular backend architecture following OOP principles. Designed interactive analytics dashboards with graphical monthly and custom date-range expense insights for financial tracking and reporting.",
      highlightsTitle: "Key engineering concepts and implementations",
      highlights: [
        "Built a 3-tier Expense Management System integrating FastAPI, React.js, and MySQL with REST API communication – demonstrating end-to-end full-stack development, CRUD operations and OOP practice.",
        "Designed an analytics dashboard to visualize monthly and custom date-wise trends using graphs and charts.",
      ],
    },
  },
];

/* ───────────────── Achievements & Certifications ───────────────── */

export const ACHIEVEMENTS: { title: string; subtitle: string; items: AchievementItem[] } = {
  title: "Achievements & Certifications",
  subtitle:
    "Achievements, certifications, award letters and some cool stuff that I have done!",
  items: [
    {
      title: "Runner-up at TechRace",
      description:
        "Secured 2nd place in the Tech Race Coding Competition organized by Gurugram University, competing against 24 participating college teams.",
      image: "/images/gurugram_university.jpg",
      kind: "Achievement",
      links: [
        {
          label: "Award Letter",
          url: "https://drive.google.com/file/d/1GalvwbwnESoKh4gwokYXUwVlu37WEm4Z/view?pli=1",
        },
      ],
    },
    {
      title: "Python: Beginner to Advanced",
      description:
        "Completed the “Python: Beginner to Advanced” course by CodeBasics, covering core Python programming, OOP concepts, data structures, and advanced problem-solving techniques.",
      image: "/images/code_basics.png",
      kind: "Certification",
      links: [{ label: "Certification", url: "https://codebasics.io/certificate/CB-48-518044" }],
    },
    {
      title: "DBMS & SQL Course",
      description:
        "Completed Scaler’s DBMS & SQL course, gaining hands-on experience in advanced SQL, relational database design, query optimization, indexing, and backend database engineering concepts.",
      image: "/images/scaler.png",
      kind: "Certification",
      links: [{ label: "Certification", url: "https://moonshot.scaler.com/s/sl/aFyxPvQUId" }],
    },
  ],
};

export const CONTACT = {
  title: "Contact Me",
  subtitle:
    "Discuss an opportunity, collaborate on a project, or just say Hi – my inbox is always open.",
};

export const NAV_LINKS = [
  { id: "skills", label: "Skills" },
  { id: "education", label: "Education" },
  { id: "experience", label: "Experience" },
  { id: "projects", label: "Projects" },
  { id: "achievements", label: "Achievements" },
  { id: "contact", label: "Contact" },
];

export function getProject(id: string) {
  return PROJECTS.find((p) => p.id === id);
}
