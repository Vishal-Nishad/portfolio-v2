import {
  ACHIEVEMENTS,
  EDUCATION,
  EXPERIENCE,
  PROFILE,
  PROJECTS,
  SKILLS,
} from "@/data/portfolio";

/** Plain-text profile handed to the model as its only source of facts. */
export function buildKnowledge(): string {
  const lines: string[] = [];
  lines.push(`# ${PROFILE.name}`);
  lines.push(`Role: ${PROFILE.role} at ${PROFILE.company}. Open to new opportunities: ${PROFILE.openToWork ? "yes" : "no"}.`);
  lines.push(`Summary: ${PROFILE.summary}`);
  lines.push(
    `Contact: email ${PROFILE.email}, phone ${PROFILE.phone}, LinkedIn ${PROFILE.linkedin}, GitHub ${PROFILE.github}, resume ${PROFILE.resumeUrl}`,
  );

  lines.push(`\n## Skills`);
  for (const g of SKILLS.groups) lines.push(`- ${g.title}: ${g.items.map((i) => i.name).join(", ")}`);

  lines.push(`\n## Experience`);
  for (const e of EXPERIENCE) {
    lines.push(`### ${e.role} – ${e.company} (${e.period})`);
    lines.push(e.summary);
    for (const h of e.highlights) lines.push(`- ${h}`);
  }

  lines.push(`\n## Projects`);
  for (const p of PROJECTS) {
    lines.push(`### ${p.title} [${p.category}] – page: /projects/${p.id}`);
    lines.push(p.deepDive.overview);
    if (p.problem) lines.push(`Problem: ${p.problem}`);
    if (p.impact) lines.push(`Impact: ${p.impact}`);
    lines.push(`Architecture: ${p.architecture.join(" → ")}`);
    lines.push(`Stack: ${p.stack.join(", ")}`);
    for (const h of p.deepDive.highlights) lines.push(`- ${h}`);
    for (const l of p.links ?? []) if (l.url) lines.push(`${l.label}: ${l.url}`);
  }

  lines.push(`\n## Education`);
  for (const e of EDUCATION)
    lines.push(`- ${e.school}: ${e.degree}${e.period ? `, ${e.period}` : ""}${e.score ? `, ${e.score}` : ""}`);

  lines.push(`\n## Achievements & certifications`);
  for (const a of ACHIEVEMENTS.items) lines.push(`- [${a.kind}] ${a.title}: ${a.description}`);

  return lines.join("\n");
}

export const SUGGESTED_QUESTIONS = [
  "What's Vishal's strongest backend project?",
  "How did he fix the 502 errors in Crash Reporting?",
  "What AWS services has he used in production?",
  "Is he open to new roles? How do I reach him?",
];

/* ─────────── Offline answers (no API key configured) ─────────── */

const norm = (s: string) => s.toLowerCase();
const GENERIC = new Set(["system", "platform", "pipeline", "framework", "management", "engine"]);

export function offlineAnswer(question: string): string {
  const q = norm(question);

  const project = PROJECTS.find((p) =>
    [
      p.title,
      p.id.replace(/-/g, " "),
      ...p.title.split(" ").filter((w) => w.length > 5 && !GENERIC.has(norm(w))),
    ].some((k) => q.includes(norm(k))),
  );
  if (project) {
    return `**${project.title}** (${project.category}) – ${project.tagline}\n\n${
      project.problem ? `**Problem:** ${project.problem}\n\n` : ""
    }${project.impact ? `**Impact:** ${project.impact}\n\n` : ""}**Flow:** ${project.architecture.join(
      " → ",
    )}\n\n**Stack:** ${project.stack.join(", ")}\n\nFull deep-dive: /projects/${project.id}`;
  }

  if (/(502|crash|lambda offload|pdf)/.test(q)) return offlineAnswer("serverless crash reporting");
  if (/(race|duplicate|lease|leasing|ticket pool|idempot|get_lock)/.test(q)) return offlineAnswer("range-batch ticket leasing");
  if (/(rule|county|contract)/.test(q)) return offlineAnswer("contract-driven rule engine");
  if (/(payment|sns|sqs|dlq|event)/.test(q)) return offlineAnswer("US Courts Ticket Payment Platform");

  if (/(contact|email|reach|hire|phone|linkedin|open to|available|opportunit)/.test(q)) {
    return `${PROFILE.name} is ${PROFILE.openToWork ? "open to new opportunities" : "currently focused on his role"}.\n\n- Email: ${PROFILE.email}\n- Phone: ${PROFILE.phone}\n- LinkedIn: ${PROFILE.linkedin}\n- GitHub: ${PROFILE.github}`;
  }
  if (/(skill|stack|tech|language|framework|database|aws|cloud|tool)/.test(q)) {
    return SKILLS.groups.map((g) => `**${g.title}:** ${g.items.map((i) => i.name).join(", ")}`).join("\n");
  }
  if (/(educat|degree|college|university|cgpa|study|school)/.test(q)) {
    return EDUCATION.map((e) => `**${e.school}** – ${e.degree}${e.period ? ` (${e.period})` : ""}${e.score ? `, ${e.score}` : ""}`).join("\n");
  }
  if (/(certif|achiev|award|course|competition)/.test(q)) {
    return ACHIEVEMENTS.items.map((a) => `**${a.title}** (${a.kind}) – ${a.description}`).join("\n\n");
  }
  if (/(experience|work|job|quicket|company|role|impact|strongest|best)/.test(q)) {
    const e = EXPERIENCE[0];
    return `**${e.role} @ ${e.company}** (${e.period})\n\n${e.summary}\n\nHighlights:\n${e.highlights
      .slice(0, 4)
      .map((h) => `- ${h}`)
      .join("\n")}`;
  }
  if (/(project)/.test(q)) {
    return PROJECTS.map((p) => `- **${p.title}** (${p.category}) – ${p.tagline}`).join("\n");
  }
  return `${PROFILE.name} is a ${PROFILE.role} at ${PROFILE.company}. ${PROFILE.summary}\n\nAsk me about his projects, AWS experience, skills, education or how to contact him.`;
}
