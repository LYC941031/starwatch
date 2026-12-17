/**
 * MCP server (stdio). stdout carries JSON-RPC only — logging goes to stderr.
 * Read-only tools over the AI Unlock Hub daily star-snapshot feed.
 */
import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { z } from "zod";
import { sourceFromEnv } from "../data.js";
import {
  opCheckSuspicious, opCompareProjects, opGetProject,
  opGetScoring, opGetSurgeBoard, opProjectAfter30d,
} from "../service.js";

function ok(summary: string, structured: Record<string, unknown>) {
  return { content: [{ type: "text" as const, text: summary }], structuredContent: structured };
}
function fail(err: unknown) {
  const message = err instanceof Error ? err.message : String(err);
  return {
    content: [{ type: "text" as const, text: `Error: ${message}` }],
    structuredContent: { error: message },
    isError: true,
  };
}

export function createStarwatchServer(): McpServer {
  const server = new McpServer(
    { name: "starwatch", version: "0.1.0" },
    { capabilities: { tools: {} } },
  );
  const src = sourceFromEnv();
  const repo = z.string().describe("Repository as owner/name, e.g. stablyai/orca");

  server.registerTool("get_surge_board", {
    description: "Today's GitHub star surge board from daily snapshots. board=velocity ranks by stars gained in the last 7 days; board=new ranks brand-new repos by stars/day. Returns data date and basis.",
    inputSchema: z.object({
      board: z.enum(["velocity", "new"]).optional(),
      limit: z.number().int().min(1).max(15).optional(),
    }),
  }, async (args) => {
    try { const r = await opGetSurgeBoard(src, args.board ?? "velocity", args.limit ?? 15); return ok(r.summary, r.data); }
    catch (err) { return fail(err); }
  });

  server.registerTool("get_project", {
    description: "One project's stars, velocity, trend series, monetization score/tier, license and Chinese note. Honestly reports not-tracked when absent from today's boards.",
    inputSchema: z.object({ repo }),
  }, async (args) => {
    try { const r = await opGetProject(src, args.repo); return ok(r.summary, r.data); }
    catch (err) { return fail(err); }
  });

  server.registerTool("check_suspicious", {
    description: "Check the suspicious-star flag with its stated basis (age, stars/day, fork rate). A flag is an experience-threshold signal, never a verdict of fake stars.",
    inputSchema: z.object({ repo }),
  }, async (args) => {
    try { const r = await opCheckSuspicious(src, args.repo); return ok(r.summary, r.data); }
    catch (err) { return fail(err); }
  });

  server.registerTool("compare_projects", {
    description: "Compare 2-5 projects on the same basis: stars, 7-day gain, stars/day, fork rate, score/tier, suspicious flag.",
    inputSchema: z.object({ repos: z.array(z.string()).min(2).max(5) }),
  }, async (args) => {
    try { const r = await opCompareProjects(src, args.repos); return ok(r.summary, r.data); }
    catch (err) { return fail(err); }
  });

  server.registerTool("project_after_30d", {
    description: "What happened 30 days after a project first appeared in snapshots, and since. If the series is shorter than 30 days, says so with the actual span instead of extrapolating.",
    inputSchema: z.object({ repo }),
  }, async (args) => {
    try { const r = await opProjectAfter30d(src, args.repo); return ok(r.summary, r.data); }
    catch (err) { return fail(err); }
  });

  server.registerTool("get_scoring", {
    description: "Monetization scoring (30-point scale: >=22 deep-dive, 17-21 asset, <=16 traffic) for scored projects on today's boards. Optional tier filter: 深耕 / 资产型 / 流量型 / 观察.",
    inputSchema: z.object({ tier: z.string().optional() }),
  }, async (args) => {
    try { const r = await opGetScoring(src, args.tier); return ok(r.summary, r.data); }
    catch (err) { return fail(err); }
  });

  return server;
}

export async function startMcpServer(): Promise<void> {
  await serveStdio(() => createStarwatchServer());
}
