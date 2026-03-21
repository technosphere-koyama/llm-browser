/**
 * Browser Actions - Perform actions on pages
 */

import type { Page } from "playwright";
import type {
  ActionResult,
  NavigationOptions,
  ClickOptions,
  TypeOptions,
  ScreenshotOptions,
} from "../types/index.js";
import { DOMExtractor } from "./dom-extractor.js";

export class BrowserActions {
  private extractor: DOMExtractor;

  constructor(private page: Page) {
    this.extractor = new DOMExtractor(page);
  }

  /**
   * Navigate to a URL
   */
  async navigate(
    url: string,
    options: NavigationOptions = {}
  ): Promise<ActionResult> {
    try {
      const { waitUntil = "domcontentloaded", timeout = 30000 } = options;

      await this.page.goto(url, { waitUntil, timeout });

      const newState = await this.extractor.getPageState();

      return {
        success: true,
        message: `Navigated to ${url}`,
        newState,
      };
    } catch (error) {
      return {
        success: false,
        message: `Navigation failed: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }

  /**
   * Click an element
   */
  async click(
    selector: string,
    options: ClickOptions = {}
  ): Promise<ActionResult> {
    try {
      const { button = "left", clickCount = 1, delay, force = false } = options;

      await this.page.click(selector, {
        button,
        clickCount,
        delay,
        force,
      });

      // Wait for potential navigation or DOM changes
      await this.page.waitForTimeout(100);

      const changes = await this.extractor.queryElements(selector);

      return {
        success: true,
        message: `Clicked element: ${selector}`,
        changes,
      };
    } catch (error) {
      return {
        success: false,
        message: `Click failed: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }

  /**
   * Type text into an element
   */
  async type(
    selector: string,
    text: string,
    options: TypeOptions = {}
  ): Promise<ActionResult> {
    try {
      const { delay = 0, clear = false } = options;

      if (clear) {
        await this.page.fill(selector, "");
      }

      await this.page.type(selector, text, { delay });

      const changes = await this.extractor.queryElements(selector);

      return {
        success: true,
        message: `Typed "${text.slice(0, 20)}${text.length > 20 ? "..." : ""}" into ${selector}`,
        changes,
      };
    } catch (error) {
      return {
        success: false,
        message: `Type failed: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }

  /**
   * Fill an input (replaces content)
   */
  async fill(selector: string, value: string): Promise<ActionResult> {
    try {
      await this.page.fill(selector, value);

      const changes = await this.extractor.queryElements(selector);

      return {
        success: true,
        message: `Filled ${selector} with "${value.slice(0, 20)}${value.length > 20 ? "..." : ""}"`,
        changes,
      };
    } catch (error) {
      return {
        success: false,
        message: `Fill failed: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }

  /**
   * Select an option from a dropdown
   */
  async select(
    selector: string,
    value: string | string[]
  ): Promise<ActionResult> {
    try {
      await this.page.selectOption(selector, value);

      const changes = await this.extractor.queryElements(selector);

      return {
        success: true,
        message: `Selected "${Array.isArray(value) ? value.join(", ") : value}" in ${selector}`,
        changes,
      };
    } catch (error) {
      return {
        success: false,
        message: `Select failed: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }

  /**
   * Check or uncheck a checkbox
   */
  async check(selector: string, checked = true): Promise<ActionResult> {
    try {
      if (checked) {
        await this.page.check(selector);
      } else {
        await this.page.uncheck(selector);
      }

      const changes = await this.extractor.queryElements(selector);

      return {
        success: true,
        message: `${checked ? "Checked" : "Unchecked"} ${selector}`,
        changes,
      };
    } catch (error) {
      return {
        success: false,
        message: `Check failed: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }

  /**
   * Scroll the page or element
   */
  async scroll(options: {
    selector?: string;
    direction?: "up" | "down" | "left" | "right";
    amount?: number;
    toTop?: boolean;
    toBottom?: boolean;
  }): Promise<ActionResult> {
    try {
      const {
        selector,
        direction = "down",
        amount = 500,
        toTop = false,
        toBottom = false,
      } = options;

      if (selector) {
        await this.page.locator(selector).scrollIntoViewIfNeeded();
      } else if (toTop) {
        await this.page.evaluate(() => window.scrollTo(0, 0));
      } else if (toBottom) {
        await this.page.evaluate(() =>
          window.scrollTo(0, document.body.scrollHeight)
        );
      } else {
        const deltaX =
          direction === "left" ? -amount : direction === "right" ? amount : 0;
        const deltaY =
          direction === "up" ? -amount : direction === "down" ? amount : 0;

        await this.page.evaluate(
          ({ deltaX, deltaY }) => window.scrollBy(deltaX, deltaY),
          { deltaX, deltaY }
        );
      }

      return {
        success: true,
        message: selector
          ? `Scrolled to ${selector}`
          : `Scrolled ${direction} by ${amount}px`,
      };
    } catch (error) {
      return {
        success: false,
        message: `Scroll failed: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }

  /**
   * Press a keyboard key
   */
  async press(key: string): Promise<ActionResult> {
    try {
      await this.page.keyboard.press(key);

      return {
        success: true,
        message: `Pressed key: ${key}`,
      };
    } catch (error) {
      return {
        success: false,
        message: `Press failed: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }

  /**
   * Hover over an element
   */
  async hover(selector: string): Promise<ActionResult> {
    try {
      await this.page.hover(selector);

      const changes = await this.extractor.queryElements(selector);

      return {
        success: true,
        message: `Hovered over ${selector}`,
        changes,
      };
    } catch (error) {
      return {
        success: false,
        message: `Hover failed: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }

  /**
   * Wait for an element to appear
   */
  async waitForElement(
    selector: string,
    options: { timeout?: number; state?: "attached" | "visible" } = {}
  ): Promise<ActionResult> {
    try {
      const { timeout = 10000, state = "visible" } = options;

      await this.page.waitForSelector(selector, { timeout, state });

      const elements = await this.extractor.queryElements(selector);

      return {
        success: true,
        message: `Element found: ${selector}`,
        changes: elements,
      };
    } catch (error) {
      return {
        success: false,
        message: `Wait failed: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }

  /**
   * Take a screenshot
   */
  async screenshot(options: ScreenshotOptions = {}): Promise<ActionResult> {
    try {
      const {
        fullPage = false,
        selector,
        quality = 80,
        type = "png",
      } = options;

      let buffer: Buffer;

      if (selector) {
        buffer = await this.page.locator(selector).screenshot({
          type,
          quality: type === "jpeg" ? quality : undefined,
        });
      } else {
        buffer = await this.page.screenshot({
          fullPage,
          type,
          quality: type === "jpeg" ? quality : undefined,
        });
      }

      return {
        success: true,
        message: `Screenshot taken${selector ? ` of ${selector}` : ""}`,
        screenshot: buffer.toString("base64"),
      };
    } catch (error) {
      return {
        success: false,
        message: `Screenshot failed: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }

  /**
   * Go back in browser history
   */
  async goBack(): Promise<ActionResult> {
    try {
      await this.page.goBack();
      const newState = await this.extractor.getPageState();

      return {
        success: true,
        message: "Navigated back",
        newState,
      };
    } catch (error) {
      return {
        success: false,
        message: `Go back failed: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }

  /**
   * Go forward in browser history
   */
  async goForward(): Promise<ActionResult> {
    try {
      await this.page.goForward();
      const newState = await this.extractor.getPageState();

      return {
        success: true,
        message: "Navigated forward",
        newState,
      };
    } catch (error) {
      return {
        success: false,
        message: `Go forward failed: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }

  /**
   * Reload the page
   */
  async reload(): Promise<ActionResult> {
    try {
      await this.page.reload();
      const newState = await this.extractor.getPageState();

      return {
        success: true,
        message: "Page reloaded",
        newState,
      };
    } catch (error) {
      return {
        success: false,
        message: `Reload failed: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }

  /**
   * Execute JavaScript in the page context
   */
  async evaluate<T>(script: string): Promise<ActionResult & { result?: T }> {
    try {
      const result = await this.page.evaluate(script);

      return {
        success: true,
        message: "Script executed",
        result: result as T,
      };
    } catch (error) {
      return {
        success: false,
        message: `Evaluate failed: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }
}
