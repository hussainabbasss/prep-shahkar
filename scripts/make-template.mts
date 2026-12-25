/** Builds public/templates/shahkar-questions-template.xlsx. Run: node scripts/make-template.mts */
import writeExcelFile from "write-excel-file/node";

import { COLUMNS, EXAMPLE, EXAMPLE_PASSAGE, PASSAGE_COLUMNS } from "../lib/import/columns.ts";

const head = (names: readonly string[]) => names.map((value) => ({ value, fontWeight: "bold" as const }));
const row = (values: string[]) => values.map((value) => ({ value, type: String, wrap: true }));
await writeExcelFile([
  { sheet: "Questions", data: [head(COLUMNS), ...EXAMPLE.map(row)], columns: COLUMNS.map((c) => ({ width: /stem|explanation$/.test(c) ? 50 : 20 })) },
  { sheet: "Passages", data: [head(PASSAGE_COLUMNS), row(EXAMPLE_PASSAGE)], columns: [{ width: 14 }, { width: 28 }, { width: 80 }] },
] as never).toFile("public/templates/shahkar-questions-template.xlsx");
