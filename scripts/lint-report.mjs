import { ESLint } from "eslint";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const workspaces = [
  { name: "Client", directory: "apps/client", target: "." },
  { name: "Server", directory: "apps/server", target: "src" },
];

const reports = [];

for (const workspace of workspaces) {
  const eslint = new ESLint({
    cwd: path.join(rootDir, workspace.directory),
  });
  const results = await eslint.lintFiles([workspace.target]);

  reports.push({
    name: workspace.name,
    files: results.length,
    errors: results.reduce((total, result) => total + result.errorCount, 0),
    warnings: results.reduce((total, result) => total + result.warningCount, 0),
  });
}

const totals = reports.reduce(
  (total, report) => ({
    files: total.files + report.files,
    errors: total.errors + report.errors,
    warnings: total.warnings + report.warnings,
  }),
  { files: 0, errors: 0, warnings: 0 },
);

function status(report) {
  return report.errors === 0 && report.warnings === 0 ? "PASSED" : "FAILED";
}

console.log("ESLint Full Report");
console.log("==================");

for (const report of reports) {
  console.log(`\n${report.name}`);
  console.log("-".repeat(report.name.length));
  console.log(`Files checked: ${report.files}`);
  console.log(`Errors: ${report.errors}`);
  console.log(`Warnings: ${report.warnings}`);
  console.log(`Status: ${status(report)}`);
}

console.log("\nOverall");
console.log("-------");
console.log(`Files checked: ${totals.files}`);
console.log(`Errors: ${totals.errors}`);
console.log(`Warnings: ${totals.warnings}`);
console.log(`Status: ${status(totals)}`);
console.log(
  totals.errors === 0 && totals.warnings === 0
    ? "\nNo lint issues were found in either workspace."
    : "\nLint issues were found; see the counts above.",
);

if (totals.errors > 0 || totals.warnings > 0) {
  process.exitCode = 1;
}
