/**
 * SAMPLE question bank for Step 1 (UI on sample data). Original questions written for this prototype.
 * Replaced by Supabase in Step 2; real launch content is Step 5.
 */
import type { Difficulty, OptionKey, Passage, Question, QuestionOption, SubjectKey, Topic } from "@/lib/types";

/** IBA's published aptitude test syllabus, applicable from the Fall 2027 admission tests. Keep in step with supabase/migrations. */
export const topics: Topic[] = [
  { id: "t-area", subject: "maths", area: "Geometry and Trigonometry", name: "Area and volume formulas", description: "Areas of flat shapes, volumes and surface areas of solids.", order: 1 },
  { id: "t-lines", subject: "maths", area: "Geometry and Trigonometry", name: "Lines, angles, and triangles", description: "Parallel lines, angle facts, congruent and similar triangles.", order: 2 },
  { id: "t-trig", subject: "maths", area: "Geometry and Trigonometry", name: "Right triangles and trigonometry", description: "Pythagoras, special right triangles, sine, cosine and tangent.", order: 3 },
  { id: "t-circ", subject: "maths", area: "Geometry and Trigonometry", name: "Circles", description: "Circumference, area, arcs, sectors and circle equations.", order: 4 },
  { id: "t-ratio", subject: "maths", area: "Problem Solving & Data Analysis", name: "Ratios, rates, proportional relationships, and units", description: "Sharing in a ratio, unit rates, proportion and unit conversion.", order: 5 },
  { id: "t-pct", subject: "maths", area: "Problem Solving & Data Analysis", name: "Percentages", description: "Increase, decrease, successive change, profit and loss.", order: 6 },
  { id: "t-data1", subject: "maths", area: "Problem Solving & Data Analysis", name: "One-variable data", description: "Distributions and measures of center and spread.", order: 7 },
  { id: "t-data2", subject: "maths", area: "Problem Solving & Data Analysis", name: "Two-variable data", description: "Models and scatterplots.", order: 8 },
  { id: "t-inference", subject: "maths", area: "Problem Solving & Data Analysis", name: "Inference from sample statistics and margin of error", description: "What a sample can tell you about a whole population.", order: 9 },
  { id: "t-claims", subject: "maths", area: "Problem Solving & Data Analysis", name: "Evaluating statistical claims", description: "Observational studies and experiments.", order: 10 },
  { id: "t-prob", subject: "maths", area: "Problem Solving & Data Analysis", name: "Probability", description: "Simple and combined events.", order: 11 },
  { id: "t-condprob", subject: "maths", area: "Problem Solving & Data Analysis", name: "Conditional probability", description: "Probability when you already know something about the outcome.", order: 12 },
  { id: "t-lin1", subject: "maths", area: "Algebra", name: "Linear equations in 1 variable", description: "Solving for one unknown, including word problems.", order: 13 },
  { id: "t-lin2", subject: "maths", area: "Algebra", name: "Linear equations in 2 variables", description: "Solutions, intercepts and rearranging.", order: 14 },
  { id: "t-linfunc", subject: "maths", area: "Algebra", name: "Linear functions", description: "Slope, rate of change and building a rule.", order: 15 },
  { id: "t-syslin", subject: "maths", area: "Algebra", name: "Systems of 2 linear equations in 2 variables", description: "Substitution, elimination and where lines meet.", order: 16 },
  { id: "t-ineq", subject: "maths", area: "Algebra", name: "Linear inequalities in 1 or 2 variables", description: "Solving, combining and reading ranges.", order: 17 },
  { id: "t-equiv", subject: "maths", area: "Advanced Math", name: "Equivalent expressions", description: "Factorising, expanding, exponents and roots.", order: 18 },
  { id: "t-nonlineq", subject: "maths", area: "Advanced Math", name: "Nonlinear equations in 1 variable", description: "Quadratic, radical, rational and absolute-value equations.", order: 19 },
  { id: "t-sysnonlin", subject: "maths", area: "Advanced Math", name: "Systems of equations in 2 variables", description: "Where a line meets a curve.", order: 20 },
  { id: "t-nonlinfunc", subject: "maths", area: "Advanced Math", name: "Nonlinear functions", description: "Quadratic, exponential and other functions, and their graphs.", order: 21 },
  { id: "t-rc", subject: "english", area: "Reading", name: "Reading comprehension", description: "Main idea, inference, tone, vocabulary in context.", order: 22 },
  { id: "t-fill", subject: "english", area: "Vocabulary", name: "Fill in the blanks", description: "Choosing the word that fits the sentence.", order: 23 },
  { id: "t-syn", subject: "english", area: "Vocabulary", name: "Synonyms", description: "Words with the closest meaning.", order: 24 },
  { id: "t-ant", subject: "english", area: "Vocabulary", name: "Antonyms", description: "Words with the opposite meaning.", order: 25 },
];

export const passages: Passage[] = [
  {
    id: "p-1",
    title: "The bazaar and the app",
    text: `For three generations, the cloth merchants of Karachi's Jodia Bazaar sold almost entirely to people who could touch the fabric before they paid for it. Prices were never printed; they were negotiated, and a good merchant could read in a customer's hesitation exactly how far a price could move.

When online marketplaces arrived, many merchants assumed their trade would be the last to change. Fabric, they argued, is bought with the fingers, not the eyes. Yet within a decade, a growing share of their sales came from customers they never met. Photographs, carefully lit, replaced the touch of cloth, and fixed prices replaced the slow theatre of bargaining.

What surprised the merchants most was not the loss of bargaining but what replaced it. Customers who could not haggle instead compared, and a shop's reputation now travelled faster than its owner could. A single careless review could undo years of goodwill, while a reputation for honest descriptions could bring buyers from cities the merchant had never visited.`,
  },
  {
    id: "p-2",
    title: "Why we forget",
    text: `It is tempting to think of forgetting as a failure of memory, a leak in an otherwise sound container. Psychologists increasingly argue the opposite: forgetting is part of how memory works well. A mind that kept every detail with equal force would struggle to find what mattered, much as a desk buried in papers makes the important letter harder to find.

Experiments on spaced practice support this view. Students who review material after a delay, when they have begun to forget it, remember it longer than students who review it immediately. The effort of retrieving a half-forgotten fact appears to strengthen it in a way that easy repetition does not.

The lesson for learners is uncomfortable but useful. Practice that feels smooth is often less effective than practice that feels difficult, and the moment of struggling to recall an answer is not a sign that studying has failed but evidence that it is working.`,
  },
];

const L: OptionKey[] = ["A", "B", "C", "D"];
const opts = (...texts: string[]): QuestionOption[] => texts.map((text, i) => ({ key: L[i], text }));

let seq = 0;
function q(
  subject: SubjectKey,
  topicId: string,
  difficulty: Difficulty,
  stem: string,
  options: string[],
  correct: OptionKey,
  explanation: string,
  extra: Partial<Question> = {},
): Question {
  seq += 1;
  const prefix = subject === "maths" ? "M" : "E";
  return {
    id: `q-${seq}`,
    code: `${prefix}-${String(seq).padStart(4, "0")}`,
    subject,
    topicId,
    passageId: null,
    difficulty,
    stem,
    options: opts(...options),
    correctOption: correct,
    explanation,
    methodTag: null,
    estTimeSeconds: subject === "maths" ? 90 : 60,
    status: "published",
    version: 1,
    timesAnswered: 0,
    percentCorrect: 0,
    openFlags: 0,
    updatedAt: "2026-11-20T10:00:00Z",
    ...extra,
  };
}

/* ---------------- Maths: hand-written ---------------- */
const mathsHand: Question[] = [
  q("maths", "t-lin1", "easy", "If $3x + 2 = 11$, what is the value of $6x - 1$?", ["$15$", "$17$", "$18$", "$20$"], "B",
    "Don't solve for $x$ first. Double the equation: $6x + 4 = 22$, so $6x = 18$ and $6x - 1 = 17$.", { methodTag: "work-with-expressions" }),
  q("maths", "t-pct", "medium", "A price rises by $20\\%$ and then falls by $20\\%$. What is the overall change?", ["No change", "$4\\%$ decrease", "$4\\%$ increase", "$2\\%$ decrease"], "B",
    "Multiply the factors: $1.2 \\times 0.8 = 0.96$. The final price is $96\\%$ of the original, a $4\\%$ decrease.", { methodTag: "multipliers" }),
  q("maths", "t-nonlineq", "medium", "What are the roots of $x^2 - 5x + 6 = 0$?", ["$2$ and $3$", "$-2$ and $-3$", "$1$ and $6$", "$-1$ and $6$"], "A",
    "Find two numbers that multiply to $6$ and add to $5$: $2$ and $3$. So $(x-2)(x-3) = 0$.", { methodTag: "factorise-first" }),
  q("maths", "t-nonlinfunc", "hard", "What is the vertex of the parabola $y = x^2 - 6x + 13$?", ["$(3, 4)$", "$(-3, 4)$", "$(3, 13)$", "$(6, 13)$"], "A",
    "The $x$-coordinate of the vertex is $-\\frac{b}{2a} = \\frac{6}{2} = 3$. Then $y = 9 - 18 + 13 = 4$.", { methodTag: "vertex-shortcut" }),
  q("maths", "t-syslin", "hard", "At what point do the lines $y = 2x + 1$ and $y = -x + 7$ intersect?", ["$(2, 5)$", "$(3, 4)$", "$(1, 3)$", "$(2, 3)$"], "A",
    "Set them equal: $2x + 1 = -x + 7$, so $3x = 6$ and $x = 2$. Then $y = 2(2) + 1 = 5$. Check: $-2 + 7 = 5$.", { methodTag: "intersections-without-graphing" }),
  q("maths", "t-equiv", "easy", "Simplify $\\dfrac{2^5 \\times 2^3}{2^6}$.", ["$2$", "$4$", "$8$", "$16$"], "B",
    "Add the powers on top and subtract the power below: $2^{5+3-6} = 2^2 = 4$."),
  q("maths", "t-equiv", "medium", "What is $\\sqrt{50} + \\sqrt{18}$?", ["$\\sqrt{68}$", "$8\\sqrt{2}$", "$7\\sqrt{2}$", "$10\\sqrt{2}$"], "B",
    "$\\sqrt{50} = 5\\sqrt{2}$ and $\\sqrt{18} = 3\\sqrt{2}$, so the sum is $8\\sqrt{2}$."),
  q("maths", "t-ratio", "easy", "Rs $1{,}200$ is shared between Ali and Sara in the ratio $3 : 5$. How much does Sara get?", ["Rs $450$", "Rs $600$", "Rs $750$", "Rs $800$"], "C",
    "There are $3 + 5 = 8$ parts, so one part is $1200 \\div 8 = 150$. Sara gets $5 \\times 150 = 750$."),
  q("maths", "t-linfunc", "easy", "A taxi charges Rs $120$ plus Rs $50$ per kilometre. What does an $8$ km ride cost?", ["Rs $400$", "Rs $480$", "Rs $520$", "Rs $960$"], "C",
    "The rule is $f(x) = 120 + 50x$, so $f(8) = 120 + 400 = 520$."),
  q("maths", "t-ineq", "medium", "Which values of $x$ satisfy $5 - 2x > 1$?", ["$x > 2$", "$x < 2$", "$x > -2$", "$x < -2$"], "B",
    "Subtract 5: $-2x > -4$. Dividing by $-2$ flips the sign: $x < 2$."),
  q("maths", "t-nonlinfunc", "medium", "If $f(x) = 2x - 3$ and $g(x) = x^2$, what is $f(g(3))$?", ["$3$", "$9$", "$15$", "$18$"], "C",
    "Work inside out: $g(3) = 9$, then $f(9) = 18 - 3 = 15$."),
  q("maths", "t-lines", "easy", "Two angles of a triangle are $48^\\circ$ and $67^\\circ$. What is the third angle?", ["$55^\\circ$", "$65^\\circ$", "$75^\\circ$", "$85^\\circ$"], "B",
    "Angles in a triangle add to $180^\\circ$: $180 - 48 - 67 = 65$."),
  q("maths", "t-trig", "medium", "A right triangle has legs $9$ and $12$. What is the hypotenuse?", ["$13$", "$15$", "$17$", "$21$"], "B",
    "$9 : 12$ is $3 : 4$ scaled by $3$, so the hypotenuse is $5 \\times 3 = 15$. No squaring needed.", { methodTag: "pythagorean-triples" }),
  q("maths", "t-circ", "medium", "A circle has circumference $10\\pi$. What is its area?", ["$10\\pi$", "$20\\pi$", "$25\\pi$", "$100\\pi$"], "C",
    "$2\\pi r = 10\\pi$ gives $r = 5$, so the area is $\\pi r^2 = 25\\pi$."),
  q("maths", "t-circ", "hard", "A sector has radius $6$ and angle $60^\\circ$. What is its arc length?", ["$\\pi$", "$2\\pi$", "$3\\pi$", "$6\\pi$"], "B",
    "$60^\\circ$ is $\\frac{1}{6}$ of the circle. The circumference is $12\\pi$, so the arc is $2\\pi$."),
  q("maths", "t-linfunc", "easy", "What is the slope of the line through $(1, 2)$ and $(4, 11)$?", ["$2$", "$3$", "$4$", "$9$"], "B",
    "Slope $= \\frac{11 - 2}{4 - 1} = \\frac{9}{3} = 3$."),
  q("maths", "t-linfunc", "medium", "For a linear function $f$, $f(2) = 7$ and $f(5) = 16$. What is $f(0)$?", ["$1$", "$2$", "$3$", "$4$"], "A",
    "The slope is $\\frac{16 - 7}{5 - 2} = 3$. Step back $2$ from $x = 2$: $7 - 2(3) = 1$."),
  q("maths", "t-prob", "medium", "Two fair coins are tossed. What is the probability of getting at least one head?", ["$\\frac{1}{4}$", "$\\frac{1}{2}$", "$\\frac{3}{4}$", "$1$"], "C",
    "Only TT has no head, probability $\\frac{1}{4}$. So at least one head is $1 - \\frac{1}{4} = \\frac{3}{4}$.", { methodTag: "complement" }),
  q("maths", "t-prob", "hard", "A bag has $3$ red and $5$ blue balls. Two are drawn without replacement. What is the probability both are red?", ["$\\frac{3}{28}$", "$\\frac{9}{64}$", "$\\frac{3}{32}$", "$\\frac{1}{8}$"], "A",
    "$\\frac{3}{8} \\times \\frac{2}{7} = \\frac{6}{56} = \\frac{3}{28}$."),
  q("maths", "t-data1", "medium", "The mean of five numbers is $14$. Four of them are $10, 12, 15$ and $18$. What is the fifth?", ["$13$", "$14$", "$15$", "$16$"], "C",
    "Total $= 5 \\times 14 = 70$. The four add to $55$, so the fifth is $15$."),
  q("maths", "t-syslin", "hard", "A shop sells pens at Rs $30$ and notebooks at Rs $80$. Hamza buys $9$ items for Rs $470$. How many notebooks did he buy?", ["$3$", "$4$", "$5$", "$6$"], "B",
    "If all 9 were pens: Rs $270$. Each swap to a notebook adds Rs $50$. $470 - 270 = 200 = 4 \\times 50$, so $4$ notebooks.", { methodTag: "work-backwards" }),
  q("maths", "t-area", "easy", "A cylinder has radius $3$ and height $10$. What is its volume?", ["$30\\pi$", "$60\\pi$", "$90\\pi$", "$180\\pi$"], "C",
    "$V = \\pi r^2 h = \\pi \\times 9 \\times 10 = 90\\pi$."),
  q("maths", "t-trig", "medium", "In a right triangle, $\\sin\\theta = \\frac{3}{5}$. What is $\\cos\\theta$?", ["$\\frac{3}{4}$", "$\\frac{4}{5}$", "$\\frac{5}{4}$", "$\\frac{5}{3}$"], "B",
    "Opposite $3$ and hypotenuse $5$ make a $3$-$4$-$5$ triangle, so the adjacent side is $4$ and $\\cos\\theta = \\frac{4}{5}$."),
  q("maths", "t-data2", "medium", "A line of best fit predicts a test score as $y = 5x + 40$, where $x$ is hours studied. Sana studied $6$ hours and scored $74$. How far above the prediction was her score?", ["$4$", "$6$", "$10$", "$34$"], "A",
    "The model predicts $5(6) + 40 = 70$. Her score is $74 - 70 = 4$ above it."),
  q("maths", "t-inference", "medium", "In a random sample of students at a university, $62\\%$ prefer morning classes, with a margin of error of $4$ percentage points. Which statement is best supported?", ["Exactly $62\\%$ of all its students prefer mornings.", "Between $58\\%$ and $66\\%$ of all its students plausibly prefer mornings.", "At least $66\\%$ of all its students prefer mornings.", "$4\\%$ of its students did not answer."], "B",
    "Add and subtract the margin: $62 - 4 = 58$ and $62 + 4 = 66$. The true value for the whole university plausibly lies in that range."),
  q("maths", "t-claims", "medium", "Which study could best show that a revision app causes higher scores?", ["Asking app users if they feel more confident", "Comparing students who chose the app with those who didn't", "Randomly assigning students to use the app or not, then comparing scores", "Recording the scores of the app's top users"], "C",
    "Only random assignment makes the two groups alike in other ways, so a difference can be put down to the app. The others show at most an association."),
  q("maths", "t-condprob", "medium", "In a class of $30$ students, $20$ take maths, and $8$ of those also take physics. If a maths student is picked at random, what is the probability that they take physics?", ["$\\frac{4}{15}$", "$\\frac{2}{5}$", "$\\frac{1}{2}$", "$\\frac{2}{3}$"], "B",
    "We already know the student takes maths, so divide by $20$, not $30$: $\\frac{8}{20} = \\frac{2}{5}$."),
  q("maths", "t-lin2", "easy", "Which point lies on the line $2x + 3y = 12$?", ["$(2, 3)$", "$(3, 2)$", "$(4, 1)$", "$(1, 4)$"], "B",
    "Test each point: $2(3) + 3(2) = 12$. The others give $13$, $11$ and $14$."),
  q("maths", "t-syslin", "easy", "If $x + y = 10$ and $x - y = 4$, what is $x$?", ["$3$", "$6$", "$7$", "$14$"], "C",
    "Add the equations: $2x = 14$, so $x = 7$."),
  q("maths", "t-sysnonlin", "medium", "The graphs of $y = x^2$ and $y = x + 6$ meet at two points. What is the positive $x$-value?", ["$2$", "$3$", "$6$", "$9$"], "B",
    "Set them equal: $x^2 - x - 6 = 0$, so $(x - 3)(x + 2) = 0$. The positive solution is $3$."),
];

/* ---------------- Maths: generated variants ---------------- */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(7);
const ri = (a: number, b: number) => a + Math.floor(rand() * (b - a + 1));
function shuffleOptions(correct: string, wrong: string[]): { options: string[]; key: OptionKey } {
  const all = [correct, ...wrong.slice(0, 3)];
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return { options: all, key: L[all.indexOf(correct)] };
}
const diff = (): Difficulty => (["easy", "medium", "medium", "hard"] as Difficulty[])[ri(0, 3)];

const mathsGen: Question[] = [];
for (let i = 0; i < 9; i++) {
  const a = ri(2, 9), x = ri(2, 12), b = ri(1, 20), c = a * x + b;
  const { options, key } = shuffleOptions(`$${x}$`, [`$${x + 1}$`, `$${x - 1}$`, `$${x + 2}$`]);
  mathsGen.push(q("maths", "t-lin1", diff(), `Solve for $x$: $${a}x + ${b} = ${c}$.`, options, key,
    `Subtract $${b}$: $${a}x = ${c - b}$. Divide by $${a}$: $x = ${x}$.`));
}
for (let i = 0; i < 8; i++) {
  const p = [5, 10, 12, 15, 20, 25, 30, 40][i], base = ri(4, 30) * 20, ans = (base * p) / 100;
  const { options, key } = shuffleOptions(`$${ans}$`, [`$${ans + 10}$`, `$${ans * 2}$`, `$${Math.max(1, ans - 6)}$`]);
  mathsGen.push(q("maths", "t-pct", diff(), `What is $${p}\\%$ of $${base}$?`, options, key,
    `$${p}\\%$ is $\\frac{${p}}{100}$. Split it: $10\\%$ of $${base}$ is $${base / 10}$, so $${p}\\%$ is $${ans}$.`, { methodTag: "mental-percentages" }));
}
for (let i = 0; i < 5; i++) {
  const base = [2, 3, 5, 4, 9][i], m = ri(2, 4), n = ri(2, 4), ans = m * n;
  const { options, key } = shuffleOptions(`$${base}^{${ans}}$`, [`$${base}^{${m + n}}$`, `$${base * m}^{${n}}$`, `$${base}^{${ans + 1}}$`]);
  mathsGen.push(q("maths", "t-equiv", diff(), `Simplify $(${base}^{${m}})^{${n}}$.`, options, key,
    `A power of a power multiplies: $${base}^{${m} \\times ${n}} = ${base}^{${ans}}$.`));
}
for (let i = 0; i < 4; i++) {
  const nums = [ri(5, 20), ri(5, 20), ri(5, 20), ri(5, 20)];
  const sum = nums.reduce((s, v) => s + v, 0);
  const extra = 4 - (sum % 4 === 0 ? 4 : sum % 4);
  nums[0] += extra;
  const mean = (sum + extra) / 4;
  const { options, key } = shuffleOptions(`$${mean}$`, [`$${mean + 1}$`, `$${mean - 1}$`, `$${mean + 2}$`]);
  mathsGen.push(q("maths", "t-data1", diff(), `What is the mean of $${nums.join(", ")}$?`, options, key,
    `Add them: $${sum + extra}$. Divide by $4$: $${mean}$.`));
}

/* ---------------- English: passages ---------------- */
const englishPassage: Question[] = [
  q("english", "t-rc", "medium", "What is the main idea of the passage?", [
    "Online shopping has destroyed traditional bazaars.",
    "Moving online changed how merchants won customers, replacing bargaining with reputation.",
    "Fabric cannot be sold successfully on the internet.",
    "Karachi's merchants refused to use online marketplaces.",
  ], "B", "The passage describes the shift online and ends on what replaced bargaining: reputation. A is too extreme; C and D contradict the passage.", { passageId: "p-1" }),
  q("english", "t-rc", "easy", "According to the passage, why did merchants expect their trade to be the last to change?", [
    "They believed customers need to touch fabric before buying.",
    "They did not have internet access.",
    "Online prices were higher than bazaar prices.",
    "The government protected the bazaar.",
  ], "A", "Paragraph 2: \"Fabric, they argued, is bought with the fingers, not the eyes.\"", { passageId: "p-1" }),
  q("english", "t-rc", "medium", "In paragraph 2, \"the slow theatre of bargaining\" suggests that bargaining was", [
    "dishonest", "a performance with its own rituals", "boring for customers", "illegal",
  ], "B", "\"Theatre\" implies a performance with roles and rituals, not dishonesty or boredom.", { passageId: "p-1" }),
  q("english", "t-rc", "hard", "Which statement would the author most likely agree with?", [
    "Reputation matters less online than in person.",
    "Honest product descriptions can widen a merchant's market.",
    "Bargaining was the merchants' greatest strength.",
    "Online reviews are usually unfair.",
  ], "B", "The final sentence: honest descriptions \"could bring buyers from cities the merchant had never visited.\"", { passageId: "p-1" }),
  q("english", "t-rc", "medium", "The author compares a mind that keeps every detail to", [
    "a leaking container", "a desk buried in papers", "a student reviewing notes", "a well-organised library",
  ], "B", "Paragraph 1: \"much as a desk buried in papers makes the important letter harder to find.\"", { passageId: "p-2" }),
  q("english", "t-rc", "easy", "According to the experiments, students remember material longer when they", [
    "review it immediately", "review it after a delay", "never review it", "review it in a group",
  ], "B", "Paragraph 2 says delayed review beats immediate review.", { passageId: "p-2" }),
  q("english", "t-rc", "hard", "The tone of the final paragraph is best described as", [
    "despairing", "sarcastic", "frank and encouraging", "indifferent",
  ], "C", "It admits the lesson is \"uncomfortable\" (frank) but says struggle is \"evidence that it is working\" (encouraging).", { passageId: "p-2" }),
  q("english", "t-rc", "medium", "As used in the passage, \"sound\" most nearly means", [
    "noisy", "healthy and reliable", "asleep", "musical",
  ], "B", "\"An otherwise sound container\" means one that is intact and reliable.", { passageId: "p-2" }),
];

/* ---------------- English: fill in the blanks ---------------- */
const englishHand: Question[] = [
  q("english", "t-fill", "medium", "The evidence was so ______ that the jury reached its verdict within minutes.", ["ambiguous", "compelling", "flimsy", "irrelevant"], "B",
    "A quick verdict needs convincing evidence: compelling."),
  q("english", "t-fill", "medium", "Although the first trial failed, the team remained ______ and began planning the second.", ["despondent", "indifferent", "resolute", "reckless"], "C",
    "\"Although\" signals contrast with failing, so they stayed determined: resolute."),
  q("english", "t-fill", "easy", "Because the instructions were ______, every student interpreted them differently.", ["ambiguous", "precise", "brief", "helpful"], "A",
    "Different interpretations mean the instructions could be read in more than one way: ambiguous."),
  q("english", "t-fill", "easy", "The once-______ market is now nearly empty, with only two shops still open.", ["deserted", "bustling", "modest", "remote"], "B",
    "\"Once\" contrasts with nearly empty, so it used to be busy: bustling."),
  q("english", "t-fill", "easy", "Her speech was ______: in three minutes she covered everything that mattered.", ["rambling", "concise", "hostile", "tedious"], "B",
    "Covering everything in few words is being concise."),
  q("english", "t-fill", "hard", "The minister tried to ______ public fears by publishing the full safety report.", ["provoke", "allay", "ignore", "inflate"], "B",
    "Publishing a safety report is meant to calm fears: allay."),
  q("english", "t-fill", "medium", "Despite his ______ manner in class, Bilal was surprisingly talkative at home.", ["garrulous", "reticent", "boisterous", "jovial"], "B",
    "\"Despite\" signals contrast with talkative, so we need a word meaning quiet: reticent."),
  q("english", "t-fill", "hard", "The committee's report was so ______ that even experts struggled to follow it.", ["lucid", "convoluted", "concise", "trivial"], "B",
    "Experts struggling to follow it implies it was complicated: convoluted."),
];

/* ---------------- English: vocabulary (generated from word lists) ---------------- */
const vocab: [string, string, string[], "synonym" | "antonym"][] = [
  ["ABUNDANT", "plentiful", ["scarce", "hidden", "ancient"], "synonym"],
  ["CANDID", "frank", ["secretive", "careful", "bright"], "synonym"],
  ["DILIGENT", "hard-working", ["lazy", "clever", "polite"], "synonym"],
  ["FRUGAL", "thrifty", ["wasteful", "generous", "hungry"], "synonym"],
  ["LUCID", "clear", ["confusing", "bright", "lazy"], "synonym"],
  ["METICULOUS", "careful", ["careless", "quick", "proud"], "synonym"],
  ["OBSOLETE", "outdated", ["modern", "useful", "rare"], "synonym"],
  ["PRUDENT", "sensible", ["reckless", "wealthy", "shy"], "synonym"],
  ["TENACIOUS", "persistent", ["weak", "forgetful", "kind"], "synonym"],
  ["VERBOSE", "wordy", ["brief", "loud", "rude"], "synonym"],
  ["AMIABLE", "friendly", ["hostile", "quiet", "tired"], "synonym"],
  ["BENEVOLENT", "kind", ["cruel", "rich", "strict"], "synonym"],
  ["EPHEMERAL", "short-lived", ["permanent", "beautiful", "strange"], "synonym"],
  ["MITIGATE", "lessen", ["worsen", "ignore", "measure"], "synonym"],
  ["ANTAGONISE", "befriend", ["provoke", "annoy", "upset"], "antonym"],
  ["ARDENT", "indifferent", ["passionate", "eager", "keen"], "antonym"],
  ["COMPLACENT", "anxious", ["smug", "content", "satisfied"], "antonym"],
  ["CONCEAL", "reveal", ["hide", "cover", "mask"], "antonym"],
  ["DEARTH", "abundance", ["shortage", "lack", "scarcity"], "antonym"],
  ["ELATED", "dejected", ["joyful", "thrilled", "delighted"], "antonym"],
  ["HOSTILE", "friendly", ["aggressive", "unkind", "angry"], "antonym"],
  ["MUNDANE", "extraordinary", ["ordinary", "routine", "dull"], "antonym"],
  ["NOVICE", "expert", ["beginner", "learner", "trainee"], "antonym"],
  ["OPAQUE", "transparent", ["cloudy", "dark", "solid"], "antonym"],
  ["PRAISE", "criticise", ["admire", "applaud", "honour"], "antonym"],
  ["SCARCE", "plentiful", ["rare", "few", "limited"], "antonym"],
  ["TIMID", "bold", ["shy", "nervous", "fearful"], "antonym"],
  ["VAGUE", "precise", ["unclear", "hazy", "loose"], "antonym"],
  ["ZEALOUS", "apathetic", ["eager", "fervent", "keen"], "antonym"],
];
const englishVocab: Question[] = vocab.map(([word, correct, wrong, kind]) => {
  const { options, key } = shuffleOptions(correct, wrong);
  return q("english", kind === "synonym" ? "t-syn" : "t-ant", diff(), `Choose the word closest in ${kind === "synonym" ? "meaning" : "opposite meaning"} to ${word}.`
    .replace("closest in opposite meaning", "most nearly opposite in meaning"), options, key,
    `${word.charAt(0)}${word.slice(1).toLowerCase()} ${kind === "synonym" ? "means" : "is the opposite of"} ${correct}.`);
});

export const questions: Question[] = [...mathsHand, ...mathsGen, ...englishPassage, ...englishHand, ...englishVocab];

// Plausible usage stats for the admin bank (deterministic)
questions.forEach((qq, i) => {
  qq.timesAnswered = 40 + ((i * 37) % 260);
  const base = qq.difficulty === "easy" ? 82 : qq.difficulty === "medium" ? 63 : 41;
  qq.percentCorrect = Math.max(12, Math.min(96, base + ((i * 13) % 21) - 10));
});
// A few admin-facing quirks
questions[3].openFlags = 2;
questions[14].openFlags = 1;
questions[14].percentCorrect = 18; // "suspicious": a wrong option is more popular

questions[47].status = "draft";

export const mathsQuestions = questions.filter((x) => x.subject === "maths");
export const englishQuestions = questions.filter((x) => x.subject === "english");
