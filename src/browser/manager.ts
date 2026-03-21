/**
 * Browser Manager - Handles Playwright browser instances
 */

import { chromium, firefox, webkit, Browser, BrowserContext, Page } from "playwright";
import type { SessionInfo } from "../types/index.js";

export type BrowserType = "chromium" | "firefox" | "webkit";

interface BrowserSession {
  browser: Browser;
  context: BrowserContext;
  pages: Map<string, Page>;
  info: SessionInfo;
}

export class BrowserManager {
  private sessions: Map<string, BrowserSession> = new Map();
  private currentSessionId: string | null = null;

  /**
   * Create a new browser session
   */
  async createSession(options: {
    browserType?: BrowserType;
    headless?: boolean;
    viewport?: { width: number; height: number };
    userAgent?: string;
  } = {}): Promise<SessionInfo> {
    const {
      browserType = "chromium",
      headless = true,
      viewport = { width: 1280, height: 720 },
      userAgent,
    } = options;

    const browserLauncher = {
      chromium,
      firefox,
      webkit,
    }[browserType];

    const browser = await browserLauncher.launch({ headless });
    const context = await browser.newContext({
      viewport,
      userAgent,
    });

    const sessionId = `session-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const info: SessionInfo = {
      id: sessionId,
      browserType,
      headless,
      viewport,
      userAgent,
      pages: [],
    };

    this.sessions.set(sessionId, {
      browser,
      context,
      pages: new Map(),
      info,
    });

    this.currentSessionId = sessionId;
    return info;
  }

  /**
   * Get current session
   */
  getCurrentSession(): BrowserSession | null {
    if (!this.currentSessionId) return null;
    return this.sessions.get(this.currentSessionId) || null;
  }

  /**
   * Get session by ID
   */
  getSession(sessionId: string): BrowserSession | null {
    return this.sessions.get(sessionId) || null;
  }

  /**
   * Create a new page in the current session
   */
  async newPage(sessionId?: string): Promise<{ pageId: string; page: Page }> {
    const session = sessionId
      ? this.sessions.get(sessionId)
      : this.getCurrentSession();

    if (!session) {
      throw new Error("No active session. Create a session first.");
    }

    const page = await session.context.newPage();
    const pageId = `page-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    session.pages.set(pageId, page);
    session.info.pages.push(pageId);

    return { pageId, page };
  }

  /**
   * Get page by ID
   */
  getPage(pageId: string, sessionId?: string): Page | null {
    const session = sessionId
      ? this.sessions.get(sessionId)
      : this.getCurrentSession();

    if (!session) return null;
    return session.pages.get(pageId) || null;
  }

  /**
   * Get the first/active page
   */
  getActivePage(sessionId?: string): Page | null {
    const session = sessionId
      ? this.sessions.get(sessionId)
      : this.getCurrentSession();

    if (!session || session.pages.size === 0) return null;
    return session.pages.values().next().value ?? null;
  }

  /**
   * Close a page
   */
  async closePage(pageId: string, sessionId?: string): Promise<void> {
    const session = sessionId
      ? this.sessions.get(sessionId)
      : this.getCurrentSession();

    if (!session) return;

    const page = session.pages.get(pageId);
    if (page) {
      await page.close();
      session.pages.delete(pageId);
      session.info.pages = session.info.pages.filter(id => id !== pageId);
    }
  }

  /**
   * Close a session
   */
  async closeSession(sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    await session.browser.close();
    this.sessions.delete(sessionId);

    if (this.currentSessionId === sessionId) {
      this.currentSessionId = this.sessions.keys().next().value || null;
    }
  }

  /**
   * Close all sessions
   */
  async closeAll(): Promise<void> {
    for (const [sessionId] of this.sessions) {
      await this.closeSession(sessionId);
    }
  }

  /**
   * List all sessions
   */
  listSessions(): SessionInfo[] {
    return Array.from(this.sessions.values()).map(s => s.info);
  }
}
