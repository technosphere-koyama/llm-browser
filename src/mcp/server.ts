/**
 * MCP Server - Exposes browser control via Model Context Protocol
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { BrowserManager } from "../browser/manager.js";
import { DOMExtractor } from "../browser/dom-extractor.js";
import { BrowserActions } from "../browser/actions.js";

export class BrowserMCPServer {
  private server: Server;
  private browserManager: BrowserManager;

  constructor() {
    this.browserManager = new BrowserManager();

    this.server = new Server(
      {
        name: "llm-browser",
        version: "0.1.0",
      },
      {
        capabilities: {
          tools: {},
          resources: {},
        },
      }
    );

    this.setupHandlers();
  }

  private setupHandlers(): void {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        // Session management
        {
          name: "browser_create_session",
          description:
            "Create a new browser session. Returns session ID and page ID.",
          inputSchema: {
            type: "object",
            properties: {
              browserType: {
                type: "string",
                enum: ["chromium", "firefox", "webkit"],
                description: "Browser type to use",
                default: "chromium",
              },
              headless: {
                type: "boolean",
                description: "Run browser in headless mode",
                default: true,
              },
              viewport: {
                type: "object",
                properties: {
                  width: { type: "number", default: 1280 },
                  height: { type: "number", default: 720 },
                },
              },
            },
          },
        },
        {
          name: "browser_close_session",
          description: "Close a browser session",
          inputSchema: {
            type: "object",
            properties: {
              sessionId: {
                type: "string",
                description: "Session ID to close (optional, closes current if not specified)",
              },
            },
          },
        },

        // Navigation
        {
          name: "browser_navigate",
          description: "Navigate to a URL. Returns page state after navigation.",
          inputSchema: {
            type: "object",
            properties: {
              url: {
                type: "string",
                description: "URL to navigate to",
              },
              waitUntil: {
                type: "string",
                enum: ["load", "domcontentloaded", "networkidle"],
                default: "domcontentloaded",
              },
            },
            required: ["url"],
          },
        },
        {
          name: "browser_back",
          description: "Go back in browser history",
          inputSchema: { type: "object", properties: {} },
        },
        {
          name: "browser_forward",
          description: "Go forward in browser history",
          inputSchema: { type: "object", properties: {} },
        },
        {
          name: "browser_reload",
          description: "Reload the current page",
          inputSchema: { type: "object", properties: {} },
        },

        // DOM inspection
        {
          name: "browser_get_state",
          description:
            "Get current page state including URL, title, forms, links, and interactive elements. Use this to understand the page structure.",
          inputSchema: { type: "object", properties: {} },
        },
        {
          name: "browser_query",
          description:
            "Query elements by CSS selector. Returns structured element information.",
          inputSchema: {
            type: "object",
            properties: {
              selector: {
                type: "string",
                description: "CSS selector to query",
              },
              limit: {
                type: "number",
                description: "Maximum number of elements to return",
                default: 20,
              },
            },
            required: ["selector"],
          },
        },
        {
          name: "browser_find_text",
          description: "Find elements containing specific text",
          inputSchema: {
            type: "object",
            properties: {
              text: {
                type: "string",
                description: "Text to search for",
              },
              exact: {
                type: "boolean",
                description: "Require exact match",
                default: false,
              },
              tag: {
                type: "string",
                description: "Limit search to specific tag (e.g., 'button', 'a')",
              },
            },
            required: ["text"],
          },
        },
        {
          name: "browser_accessibility_tree",
          description:
            "Get the accessibility tree of the page. Useful for understanding semantic structure.",
          inputSchema: { type: "object", properties: {} },
        },

        // Actions
        {
          name: "browser_click",
          description: "Click an element by selector",
          inputSchema: {
            type: "object",
            properties: {
              selector: {
                type: "string",
                description: "CSS selector of element to click",
              },
              button: {
                type: "string",
                enum: ["left", "right", "middle"],
                default: "left",
              },
              clickCount: {
                type: "number",
                description: "Number of clicks (2 for double-click)",
                default: 1,
              },
            },
            required: ["selector"],
          },
        },
        {
          name: "browser_type",
          description: "Type text into an input element",
          inputSchema: {
            type: "object",
            properties: {
              selector: {
                type: "string",
                description: "CSS selector of input element",
              },
              text: {
                type: "string",
                description: "Text to type",
              },
              clear: {
                type: "boolean",
                description: "Clear existing content first",
                default: false,
              },
            },
            required: ["selector", "text"],
          },
        },
        {
          name: "browser_fill",
          description: "Fill an input element (replaces existing content)",
          inputSchema: {
            type: "object",
            properties: {
              selector: {
                type: "string",
                description: "CSS selector of input element",
              },
              value: {
                type: "string",
                description: "Value to fill",
              },
            },
            required: ["selector", "value"],
          },
        },
        {
          name: "browser_select",
          description: "Select an option from a dropdown",
          inputSchema: {
            type: "object",
            properties: {
              selector: {
                type: "string",
                description: "CSS selector of select element",
              },
              value: {
                type: "string",
                description: "Value or label to select",
              },
            },
            required: ["selector", "value"],
          },
        },
        {
          name: "browser_check",
          description: "Check or uncheck a checkbox",
          inputSchema: {
            type: "object",
            properties: {
              selector: {
                type: "string",
                description: "CSS selector of checkbox",
              },
              checked: {
                type: "boolean",
                description: "Whether to check (true) or uncheck (false)",
                default: true,
              },
            },
            required: ["selector"],
          },
        },
        {
          name: "browser_scroll",
          description: "Scroll the page or to an element",
          inputSchema: {
            type: "object",
            properties: {
              selector: {
                type: "string",
                description: "Scroll to this element (optional)",
              },
              direction: {
                type: "string",
                enum: ["up", "down", "left", "right"],
                default: "down",
              },
              amount: {
                type: "number",
                description: "Pixels to scroll",
                default: 500,
              },
              toTop: {
                type: "boolean",
                description: "Scroll to top of page",
              },
              toBottom: {
                type: "boolean",
                description: "Scroll to bottom of page",
              },
            },
          },
        },
        {
          name: "browser_hover",
          description: "Hover over an element",
          inputSchema: {
            type: "object",
            properties: {
              selector: {
                type: "string",
                description: "CSS selector of element to hover",
              },
            },
            required: ["selector"],
          },
        },
        {
          name: "browser_press",
          description: "Press a keyboard key",
          inputSchema: {
            type: "object",
            properties: {
              key: {
                type: "string",
                description:
                  "Key to press (e.g., 'Enter', 'Tab', 'Escape', 'ArrowDown')",
              },
            },
            required: ["key"],
          },
        },
        {
          name: "browser_wait",
          description: "Wait for an element to appear",
          inputSchema: {
            type: "object",
            properties: {
              selector: {
                type: "string",
                description: "CSS selector to wait for",
              },
              timeout: {
                type: "number",
                description: "Maximum time to wait in ms",
                default: 10000,
              },
              state: {
                type: "string",
                enum: ["attached", "visible"],
                default: "visible",
              },
            },
            required: ["selector"],
          },
        },

        // Screenshot (optional, for verification)
        {
          name: "browser_screenshot",
          description:
            "Take a screenshot (use sparingly, prefer DOM inspection)",
          inputSchema: {
            type: "object",
            properties: {
              selector: {
                type: "string",
                description: "Screenshot specific element (optional)",
              },
              fullPage: {
                type: "boolean",
                description: "Capture full page",
                default: false,
              },
            },
          },
        },

        // Advanced
        {
          name: "browser_evaluate",
          description: "Execute JavaScript in the page context",
          inputSchema: {
            type: "object",
            properties: {
              script: {
                type: "string",
                description: "JavaScript code to execute",
              },
            },
            required: ["script"],
          },
        },
      ],
    }));

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        const result = await this.handleToolCall(name, args || {});
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      } catch (error) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                success: false,
                error: error instanceof Error ? error.message : String(error),
              }),
            },
          ],
          isError: true,
        };
      }
    });

    // List resources (page states)
    this.server.setRequestHandler(ListResourcesRequestSchema, async () => {
      const sessions = this.browserManager.listSessions();
      return {
        resources: sessions.map((session) => ({
          uri: `browser://session/${session.id}`,
          name: `Browser Session: ${session.id}`,
          description: `${session.browserType} - ${session.pages.length} pages`,
          mimeType: "application/json",
        })),
      };
    });

    // Read resource
    this.server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
      const uri = request.params.uri;

      if (uri.startsWith("browser://session/")) {
        const sessionId = uri.replace("browser://session/", "");
        const session = this.browserManager.getSession(sessionId);

        if (!session) {
          throw new Error(`Session not found: ${sessionId}`);
        }

        return {
          contents: [
            {
              uri,
              mimeType: "application/json",
              text: JSON.stringify(session, null, 2),
            },
          ],
        };
      }

      throw new Error(`Unknown resource: ${uri}`);
    });
  }

  private async handleToolCall(
    name: string,
    args: Record<string, unknown>
  ): Promise<unknown> {
    // Session management
    if (name === "browser_create_session") {
      const session = await this.browserManager.createSession({
        browserType: args.browserType as any,
        headless: args.headless as boolean,
        viewport: args.viewport as any,
      });

      const { pageId } = await this.browserManager.newPage();

      return {
        success: true,
        sessionId: session.id,
        pageId,
        message: "Browser session created",
      };
    }

    if (name === "browser_close_session") {
      const sessionId = args.sessionId as string;
      if (sessionId) {
        await this.browserManager.closeSession(sessionId);
      } else {
        await this.browserManager.closeAll();
      }
      return { success: true, message: "Session closed" };
    }

    // Get active page for other operations
    const page = this.browserManager.getActivePage();
    if (!page) {
      throw new Error(
        "No active browser session. Use browser_create_session first."
      );
    }

    const extractor = new DOMExtractor(page);
    const actions = new BrowserActions(page);

    // Navigation
    if (name === "browser_navigate") {
      return await actions.navigate(args.url as string, {
        waitUntil: args.waitUntil as any,
      });
    }

    if (name === "browser_back") {
      return await actions.goBack();
    }

    if (name === "browser_forward") {
      return await actions.goForward();
    }

    if (name === "browser_reload") {
      return await actions.reload();
    }

    // DOM inspection
    if (name === "browser_get_state") {
      return await extractor.getPageState();
    }

    if (name === "browser_query") {
      return await extractor.queryElements(args.selector as string, {
        limit: args.limit as number,
      });
    }

    if (name === "browser_find_text") {
      return await extractor.findByText(args.text as string, {
        exact: args.exact as boolean,
        tag: args.tag as string,
      });
    }

    if (name === "browser_accessibility_tree") {
      return await extractor.getAccessibilityTree();
    }

    // Actions
    if (name === "browser_click") {
      return await actions.click(args.selector as string, {
        button: args.button as any,
        clickCount: args.clickCount as number,
      });
    }

    if (name === "browser_type") {
      return await actions.type(args.selector as string, args.text as string, {
        clear: args.clear as boolean,
      });
    }

    if (name === "browser_fill") {
      return await actions.fill(args.selector as string, args.value as string);
    }

    if (name === "browser_select") {
      return await actions.select(
        args.selector as string,
        args.value as string
      );
    }

    if (name === "browser_check") {
      return await actions.check(
        args.selector as string,
        args.checked as boolean
      );
    }

    if (name === "browser_scroll") {
      return await actions.scroll({
        selector: args.selector as string,
        direction: args.direction as any,
        amount: args.amount as number,
        toTop: args.toTop as boolean,
        toBottom: args.toBottom as boolean,
      });
    }

    if (name === "browser_hover") {
      return await actions.hover(args.selector as string);
    }

    if (name === "browser_press") {
      return await actions.press(args.key as string);
    }

    if (name === "browser_wait") {
      return await actions.waitForElement(args.selector as string, {
        timeout: args.timeout as number,
        state: args.state as any,
      });
    }

    if (name === "browser_screenshot") {
      return await actions.screenshot({
        selector: args.selector as string,
        fullPage: args.fullPage as boolean,
      });
    }

    if (name === "browser_evaluate") {
      return await actions.evaluate(args.script as string);
    }

    throw new Error(`Unknown tool: ${name}`);
  }

  async start(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error("LLM Browser MCP server started");
  }

  async stop(): Promise<void> {
    await this.browserManager.closeAll();
    await this.server.close();
  }
}
