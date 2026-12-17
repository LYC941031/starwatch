#!/usr/bin/env node
/**
 * starwatch CLI.
 *   starwatch board [--limit 15]   print both surge boards
 *   starwatch project <owner/name>
 *   starwatch mcp                  start the MCP server on stdio
 * Env: STARWATCH_FEED_URL / STARWATCH_HISTORY_URL (URL or local file path)
 */
import { sourceFromEnv } from "./data.js";
import { opGetProject, opGetSurgeBoard } from "./service.js";
import { startMcpServer } from "./mcp/server.js";

const HELP = `starwatch — watch which open-source projects are taking off

Commands:
  board [--limit 15]        print velocity + new-project boards
  project <owner/name>      one project's velocity, trend and score
  mcp                       start the MCP server on stdio

Data: AI Unlock Hub daily star snapshots (no API key needed).
Env overrides: STARWATCH_FEED_URL, STARWATCH_HISTORY_URL`;

async function main(): Promise<void> {
  const [command = "help", ...rest] = process.argv.slice(2);
  const src = sourceFromEnv();
  if (command === "mcp") { await startMcpServer(); return; }
  if (command === "board") {
    const i = rest.indexOf("--limit");
    const limit = i >= 0 ? Number(rest[i + 1]) || 15 : 15;
    for (const board of ["velocity", "new"] as const) {
      const r = await opGetSurgeBoard(src, board, limit);
      console.log(`\n${r.summary}`);
      for (const [idx, x] of r.data.items.entries()) {
        console.log(`${String(idx + 1).padStart(2)}. ${x.name}  ★${x.stars}  ${board === "velocity" ? `7日+${x.gain7d}` : `日均${x.perDay}`}${x.suspicious ? "  [疑似刷星标注]" : ""}${x.tier ? `  ${x.tier}${x.score}分` : ""}`);
      }
    }
    return;
  }
  if (command === "project") {
    if (!rest[0]) { console.error("Usage: starwatch project <owner/name>"); process.exitCode = 1; return; }
    const r = await opGetProject(src, rest[0]);
    console.log(r.summary);
    console.log(JSON.stringify(r.data, null, 2));
    return;
  }
  console.log(HELP);
}

main().catch((err) => { console.error(err instanceof Error ? err.message : err); process.exitCode = 1; });
