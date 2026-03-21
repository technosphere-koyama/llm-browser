#!/usr/bin/env node
/**
 * LLM Browser - MCP Server Entry Point
 *
 * A browser automation tool designed for LLM consumption.
 * Provides structured DOM access and efficient browser control via MCP.
 */

import { BrowserMCPServer } from "./mcp/server.js";

async function main() {
  const server = new BrowserMCPServer();

  // Handle graceful shutdown
  process.on("SIGINT", async () => {
    console.error("Shutting down...");
    await server.stop();
    process.exit(0);
  });

  process.on("SIGTERM", async () => {
    console.error("Shutting down...");
    await server.stop();
    process.exit(0);
  });

  await server.start();
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
