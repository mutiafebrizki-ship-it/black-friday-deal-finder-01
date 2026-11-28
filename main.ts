// DealHound hand-in: check the deal board, copy the static site and its
// screenshots into the grading output directory, and write the dossier the
// make.fun library builds from those copied files.
//
// Run with no arguments, from the repository root:
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Outside the grader MAKEFUN_OUTPUT_DIR stands in for /output; inside the
// grader it is unset and everything lands in /output. The dossier is
// whatever buildDossier writes — canonical JSON, byte deterministic — so two
// runs over the same files write identical bytes. The deal audit below only
// gates the run; it never edits the dossier.

import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

// One row of the board in app/data.js. Only the fields the audit touches
// are typed; extra fields (blurb, low) ride along untouched.
type DealRow = {
  id: string;
  title: string;
  store: string;
  category: string;
  price: number;
  was: number;
  url: string;
  checked: string;
  source: string;
};

type BoardSummary = {
  total: number;
  storeCounts: Array<[string, number]>;
  categoryCounts: Array<[string, number]>;
  savedTotal: number;
  deepestCutId: string;
  deepestCutTitle: string;
  deepestCutPct: number;
  deepestCutSaved: number;
};

// The folder this file lives in is the repository root.
function repoRoot(): string {
  return dirname(fileURLToPath(import.meta.url));
}

// Where the hand-in goes: the environment's directory, else /output.
// Refuse to wipe the repository itself or the filesystem root.
function pickOutputDir(root: string): string {
  const picked = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const out = resolve(picked);
  if (out === root || out === resolve("/")) {
    throw new Error(`refusing to use ${out} as the output directory`);
  }
  return out;
}

// Empty the output directory (or create it) so a stale earlier run can
// never leak files into this hand-in. The directory itself is never
// removed: in the grader it is a bind mount, and deleting a mount point
// fails, so only the entries inside it are cleared.
function resetDir(dir: string): void {
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
    return;
  }
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

// Copy a tree, entries in sorted order so the copy is deterministic.
function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from).sort()) {
    const src = join(from, name);
    const dst = join(to, name);
    if (statSync(src).isDirectory()) {
      copyTree(src, dst);
    } else {
      copyFileSync(src, dst);
    }
  }
}

// Load the board straight from the site's own data module.
async function loadBoard(root: string): Promise<unknown> {
  const dataUrl = pathToFileURL(join(root, "app", "data.js"));
  const board = (await import(dataUrl.href)) as { deals?: unknown };
  if (!Array.isArray(board.deals)) {
    throw new Error("app/data.js does not export a deals array");
  }
  return board.deals;
}

// One deal's problems, if any: every required field present, prices sane,
// and the sale price actually below the usual price.
function auditDeal(row: unknown, position: number): string[] {
  const where = `deal #${position}`;
  const faults: string[] = [];
  if (typeof row !== "object" || row === null) {
    return [`${where} is not an object`];
  }
  const deal = row as Partial<DealRow>;
  for (const field of ["id", "title", "store", "category", "url", "checked", "source"] as const) {
    if (typeof deal[field] !== "string" || deal[field].trim() === "") {
      faults.push(`${where} is missing ${field}`);
    }
  }
  for (const field of ["price", "was"] as const) {
    if (typeof deal[field] !== "number" || !Number.isFinite(deal[field]) || deal[field] <= 0) {
      faults.push(`${where} has no usable ${field}`);
    }
  }
  if (
    typeof deal.price === "number" &&
    typeof deal.was === "number" &&
    deal.price >= deal.was
  ) {
    faults.push(`${where} (${deal.id}) is not discounted: ${deal.price} >= ${deal.was}`);
  }
  if (typeof deal.url === "string" && !deal.url.startsWith("https://")) {
    faults.push(`${where} (${deal.id}) has a non-https link`);
  }
  return faults;
}

// Roll the board up: counts per store and category (alphabetical), total
// money saved across the board, and the deepest percentage cut.
function summariseBoard(deals: DealRow[]): BoardSummary {
  const perStore = new Map<string, number>();
  const perCategory = new Map<string, number>();
  let savedTotal = 0;
  let deepest: DealRow | null = null;
  let deepestPct = -1;
  for (const deal of deals) {
    perStore.set(deal.store, (perStore.get(deal.store) ?? 0) + 1);
    perCategory.set(deal.category, (perCategory.get(deal.category) ?? 0) + 1);
    const saved = deal.was - deal.price;
    savedTotal += saved;
    const pct = (saved / deal.was) * 100;
    if (pct > deepestPct) {
      deepestPct = pct;
      deepest = deal;
    }
  }
  const sorted = (m: Map<string, number>): Array<[string, number]> =>
    [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  return {
    total: deals.length,
    storeCounts: sorted(perStore),
    categoryCounts: sorted(perCategory),
    savedTotal,
    deepestCutId: deepest?.id ?? "",
    deepestCutTitle: deepest?.title ?? "",
    deepestCutPct: deepestPct,
    deepestCutSaved: deepest ? deepest.was - deepest.price : 0,
  };
}

function dollars(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

function printSummary(summary: BoardSummary): void {
  const stores = summary.storeCounts.map(([name, n]) => `${name} ${n}`).join(", ");
  const categories = summary.categoryCounts
    .map(([name, n]) => `${name} ${n}`)
    .join(", ");
  console.log(`deal board: ${summary.total} deals`);
  console.log(`stores: ${stores}`);
  console.log(`categories: ${categories}`);
  console.log(`total saving: ${dollars(summary.savedTotal)}`);
  console.log(
    `deepest cut: ${summary.deepestCutTitle} (${summary.deepestCutId}) — ` +
      `${summary.deepestCutPct.toFixed(1)}% off, save ${dollars(summary.deepestCutSaved)}`,
  );
}

async function main(): Promise<void> {
  const root = repoRoot();

  const rawDeals = (await loadBoard(root)) as DealRow[];
  const faults = rawDeals.flatMap((deal, i) => auditDeal(deal, i));
  if (faults.length > 0) {
    throw new Error(`deal board failed audit:\n${faults.join("\n")}`);
  }
  const seenIds = new Set<string>();
  const dupes = rawDeals
    .map((deal) => deal.id)
    .filter((id) => {
      if (seenIds.has(id)) return true;
      seenIds.add(id);
      return false;
    });
  if (dupes.length > 0) {
    throw new Error(`duplicate deal ids on the board: ${dupes.join(", ")}`);
  }
  const summary = summariseBoard(rawDeals);
  printSummary(summary);

  const out = pickOutputDir(root);
  resetDir(out);
  copyTree(join(root, "app"), join(out, "app"));
  copyTree(join(root, "screenshots"), join(out, "screenshots"));

  // The dossier is the library's own canonical JSON from the copied files.
  const dossier = buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
    app_path_max_bytes: 1000,
  });
  writeFileSync(join(out, "dossier.json"), dossier);
  console.log(`wrote ${join(out, "dossier.json")}`);
}

try {
  await main();
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
}
