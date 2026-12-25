/** The bulk upload's columns, shared by the checker, the CSV template and scripts/make-template.mts. */
export const COLUMNS = [
  "subject", "topic", "difficulty", "passage_ref", "stem", "option_a", "option_b", "option_c", "option_d", "correct_option", "explanation",
  "image_filename", "explanation_image_filename", "method_tag", "est_time_seconds", "tags",
] as const;
export const REQUIRED = ["topic", "stem", "option_a", "option_b", "option_c", "option_d", "correct_option", "explanation"] as const;
export const PASSAGE_COLUMNS = ["passage_ref", "title", "text"] as const;
export const MAX_ROWS = 2000;

export const EXAMPLE = [
  ["maths", "Linear functions", "easy", "", "What is the slope of the line $y = 3x - 5$?", "$-5$", "$3$", "$5$", "$\\frac{3}{5}$", "B", "In $y = mx + c$, the slope is $m$, so it is $3$.", "", "", "", "45", "slope"],
  ["english", "Reading comprehension", "medium", "P1", "What is the main idea of the passage?", "Trees are tall.", "City trees lower temperatures.", "Shade is free.", "Summers are long.", "B", "Both paragraphs explain how trees cool a city.", "", "", "", "75", ""],
];
export const EXAMPLE_PASSAGE = ["P1", "Trees in the city", "Streets lined with trees are cooler than bare ones.\n\nShade is part of the reason. The rest comes from water leaving the leaves."];
