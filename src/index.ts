#!/usr/bin/env node
import { readFileSync, existsSync, writeFileSync } from "fs";
import { resolve } from "path";
import { Command } from "commander";
import chalk from "chalk";
import { globbySync } from "globby";

const program = new Command();

program
  .name("dotenvx")
  .description("Validate, document, and manage .env files.")
  .version("1.0.0")
  .argument("[env-file]", "Path to .env file (default: .env)")
  .option("-e, --example", "Generate .env.example from .env", false)
  .option("-c, --check", "Check for missing vars compared to .env.example", false)
  .option("-s, --sort", "Sort variables alphabetically", false)
  .option("-d, --diff <file>", "Compare two env files")
  .option("-m, --missing <file>", "Show vars in <file> that are missing from the main env file")
  .option("--json", "Output as JSON")
  .action(async (envFile, options) => {
    try {
      const file = resolve(envFile || ".env");

      if (!existsSync(file)) {
        throw new Error(`File not found: ${file}`);
      }

      const content = readFileSync(file, "utf-8");
      const vars = parseEnv(content);
      const keyCount = Object.keys(vars).length;

      if (options.sort) {
        const sorted = Object.entries(vars)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([k, v]) => `${k}=${v}`)
          .join("\n") + "\n";
        writeFileSync(file, sorted, "utf-8");
        console.log(chalk.green(`  ✓ Sorted ${Object.keys(vars).length} variables in ${file}`));
        return;
      }

      if (options.example) {
        const example = Object.entries(vars)
          .map(([k]) => `# ${k}=`)
          .join("\n") + "\n";
        const exampleFile = resolve(".env.example");
        writeFileSync(exampleFile, example, "utf-8");
        console.log(chalk.green(`  ✓ Generated ${exampleFile} with ${keyCount} variables`));
        return;
      }

      if (options.check) {
        const exampleContent = readFileSync(resolve(".env.example"), "utf-8");
        const exampleVars = parseEnv(exampleContent);
        const missing = Object.keys(exampleVars).filter(k => !(k in vars));
        const extra = Object.keys(vars).filter(k => !(k in exampleVars));

        if (missing.length === 0 && extra.length === 0) {
          console.log(chalk.green("  ✓ .env matches .env.example"));
          return;
        }

        if (missing.length > 0) {
          console.log(chalk.yellow(`  Missing in .env (${missing.length}):`));
          missing.forEach(k => console.log(chalk.dim(`    - ${k}`)));
        }
        if (extra.length > 0) {
          console.log(chalk.dim(`  Extra in .env (${extra.length}):`));
          extra.forEach(k => console.log(chalk.dim(`    + ${k}`)));
        }
        return;
      }

      if (options.missing) {
        const refContent = readFileSync(resolve(options.missing), "utf-8");
        const refVars = parseEnv(refContent);
        const missing = Object.keys(refVars).filter(k => !(k in vars));

        if (missing.length === 0) {
          console.log(chalk.green(`  ✓ No missing variables from ${options.missing}`));
          return;
        }

        console.log(chalk.yellow(`  Missing ${missing.length} variables from ${options.missing}:\n`));
        for (const key of missing) {
          console.log(`    ${key}=${refVars[key] || ""}`);
        }
        return;
      }

      if (options.diff) {
        const otherContent = readFileSync(resolve(options.diff), "utf-8");
        const otherVars = parseEnv(otherContent);
        const onlyA = Object.keys(vars).filter(k => !(k in otherVars));
        const onlyB = Object.keys(otherVars).filter(k => !(k in vars));
        const different = Object.keys(vars).filter(k => k in otherVars && vars[k] !== otherVars[k]);

        if (onlyA.length === 0 && onlyB.length === 0 && different.length === 0) {
          console.log(chalk.green("  ✓ Files are identical"));
          return;
        }

        if (onlyA.length > 0) {
          console.log(chalk.yellow(`  Only in ${envFile || ".env"} (${onlyA.length}):`));
          onlyA.forEach(k => console.log(`    ${k}=${vars[k]}`));
        }
        if (onlyB.length > 0) {
          console.log(chalk.cyan(`  Only in ${options.diff} (${onlyB.length}):`));
          onlyB.forEach(k => console.log(`    ${k}=${otherVars[k]}`));
        }
        if (different.length > 0) {
          console.log(chalk.magenta(`  Different values (${different.length}):`));
          different.forEach(k => console.log(`    ${k}: ${vars[k]} → ${otherVars[k]}`));
        }
        return;
      }

      const emptyVars = Object.entries(vars).filter(([, v]) => !v);
      const quotedVars = Object.entries(vars).filter(([, v]) => /^["'].*["']$/.test(v));

      console.log(chalk.cyan(`\n  ${file} — ${keyCount} variables\n`));

      for (const [key, val] of Object.entries(vars)) {
        const display = val ? (val.length > 50 ? val.slice(0, 50) + "..." : val) : chalk.dim("(empty)");
        console.log(`  ${key}=${display}`);
      }

      if (emptyVars.length > 0) {
        console.log(chalk.yellow(`\n  ⚠ ${emptyVars.length} empty variables`));
        emptyVars.forEach(([k]) => console.log(chalk.dim(`    ${k}`)));
      }

      if (quotedVars.length > 0) {
        console.log(chalk.yellow(`\n  ⚠ ${quotedVars.length} values have quotes (they may be literal)`));
        quotedVars.forEach(([k]) => console.log(chalk.dim(`    ${k}`)));
      }

    } catch (e: any) {
      console.error(chalk.red(`  Error: ${e.message}`));
      process.exit(1);
    }
  });

program.parse();

function parseEnv(content: string): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key) vars[key] = val;
  }
  return vars;
}
