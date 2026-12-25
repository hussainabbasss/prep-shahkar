-- Subjects, topics and default rules. Topics follow IBA's syllabus for the Fall 2027 admission tests. Price, payment accounts and cut-offs are left out on purpose:
-- the app only has made-up values for those, so an admin must enter the real ones.
insert into public.subjects (key, name, "order") values ('maths', 'Maths', 1), ('english', 'English', 2);

insert into public.topics (subject_id, slug, area, name, description, "order")
select s.id, t.slug, t.area, t.name, t.description, t.ord from (values
  ('maths', 'area', 'Geometry and Trigonometry', 'Area and volume formulas', 'Areas of flat shapes, volumes and surface areas of solids.', 1),
  ('maths', 'lines', 'Geometry and Trigonometry', 'Lines, angles, and triangles', 'Parallel lines, angle facts, congruent and similar triangles.', 2),
  ('maths', 'trig', 'Geometry and Trigonometry', 'Right triangles and trigonometry', 'Pythagoras, special right triangles, sine, cosine and tangent.', 3),
  ('maths', 'circ', 'Geometry and Trigonometry', 'Circles', 'Circumference, area, arcs, sectors and circle equations.', 4),
  ('maths', 'ratio', 'Problem Solving & Data Analysis', 'Ratios, rates, proportional relationships, and units', 'Sharing in a ratio, unit rates, proportion and unit conversion.', 5),
  ('maths', 'pct', 'Problem Solving & Data Analysis', 'Percentages', 'Increase, decrease, successive change, profit and loss.', 6),
  ('maths', 'data1', 'Problem Solving & Data Analysis', 'One-variable data', 'Distributions and measures of center and spread.', 7),
  ('maths', 'data2', 'Problem Solving & Data Analysis', 'Two-variable data', 'Models and scatterplots.', 8),
  ('maths', 'inference', 'Problem Solving & Data Analysis', 'Inference from sample statistics and margin of error', 'What a sample can tell you about a whole population.', 9),
  ('maths', 'claims', 'Problem Solving & Data Analysis', 'Evaluating statistical claims', 'Observational studies and experiments.', 10),
  ('maths', 'prob', 'Problem Solving & Data Analysis', 'Probability', 'Simple and combined events.', 11),
  ('maths', 'condprob', 'Problem Solving & Data Analysis', 'Conditional probability', 'Probability when you already know something about the outcome.', 12),
  ('maths', 'lin1', 'Algebra', 'Linear equations in 1 variable', 'Solving for one unknown, including word problems.', 13),
  ('maths', 'lin2', 'Algebra', 'Linear equations in 2 variables', 'Solutions, intercepts and rearranging.', 14),
  ('maths', 'linfunc', 'Algebra', 'Linear functions', 'Slope, rate of change and building a rule.', 15),
  ('maths', 'syslin', 'Algebra', 'Systems of 2 linear equations in 2 variables', 'Substitution, elimination and where lines meet.', 16),
  ('maths', 'ineq', 'Algebra', 'Linear inequalities in 1 or 2 variables', 'Solving, combining and reading ranges.', 17),
  ('maths', 'equiv', 'Advanced Math', 'Equivalent expressions', 'Factorising, expanding, exponents and roots.', 18),
  ('maths', 'nonlineq', 'Advanced Math', 'Nonlinear equations in 1 variable', 'Quadratic, radical, rational and absolute-value equations.', 19),
  ('maths', 'sysnonlin', 'Advanced Math', 'Systems of equations in 2 variables', 'Where a line meets a curve.', 20),
  ('maths', 'nonlinfunc', 'Advanced Math', 'Nonlinear functions', 'Quadratic, exponential and other functions, and their graphs.', 21),
  ('english', 'rc', 'Reading', 'Reading comprehension', 'Main idea, inference, tone, vocabulary in context.', 22),
  ('english', 'fill', 'Vocabulary', 'Fill in the blanks', 'Choosing the word that fits the sentence.', 23),
  ('english', 'syn', 'Vocabulary', 'Synonyms', 'Words with the closest meaning.', 24),
  ('english', 'ant', 'Vocabulary', 'Antonyms', 'Words with the opposite meaning.', 25)
) as t (subject, slug, area, name, description, ord)
join public.subjects s on s.key = t.subject;

insert into public.settings (key, value, is_public) values
  ('access_months', '6', true),
  ('max_devices', '2', true),
  ('predictor_band', '30', false),
  ('refund_text', '"Refunds are not applicable once your payment has been approved."', true);
