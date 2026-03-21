/**
 * DOM Extractor - Extracts structured DOM information for LLM consumption
 */

import type { Page, ElementHandle } from "playwright";
import type {
  LLMElement,
  PageState,
  FormInfo,
  FormFieldInfo,
  LinkInfo,
  QueryOptions,
} from "../types/index.js";

export class DOMExtractor {
  constructor(private page: Page) {}

  /**
   * Get complete page state
   */
  async getPageState(): Promise<PageState> {
    const [url, title, viewport, interactiveElements, forms, links] =
      await Promise.all([
        this.page.url(),
        this.page.title(),
        this.page.viewportSize() || { width: 1280, height: 720 },
        this.getInteractiveElements(),
        this.getForms(),
        this.getLinks(),
      ]);

    const loadState = await this.page.evaluate(() => {
      if (document.readyState === "complete") return "networkidle";
      if (document.readyState === "interactive") return "domcontentloaded";
      return "loading";
    });

    return {
      url,
      title,
      viewport,
      interactiveElements,
      forms,
      links,
      loadState: loadState as PageState["loadState"],
    };
  }

  /**
   * Get interactive elements (buttons, inputs, links, etc.)
   */
  async getInteractiveElements(options: QueryOptions = {}): Promise<LLMElement[]> {
    const { includeHidden = false, limit = 100 } = options;

    const elements = await this.page.evaluate(
      ({ includeHidden, limit }) => {
        const interactiveSelectors = [
          "button",
          "a[href]",
          "input",
          "select",
          "textarea",
          "[role='button']",
          "[role='link']",
          "[role='checkbox']",
          "[role='radio']",
          "[role='tab']",
          "[role='menuitem']",
          "[onclick]",
          "[tabindex]:not([tabindex='-1'])",
        ].join(", ");

        const allElements = document.querySelectorAll(interactiveSelectors);
        const results: any[] = [];

        for (const el of allElements) {
          if (results.length >= limit) break;

          const htmlEl = el as HTMLElement;
          const rect = htmlEl.getBoundingClientRect();
          const style = window.getComputedStyle(htmlEl);

          const isVisible =
            rect.width > 0 &&
            rect.height > 0 &&
            style.visibility !== "hidden" &&
            style.display !== "none" &&
            style.opacity !== "0";

          if (!isVisible && !includeHidden) continue;

          // Generate a unique selector
          let selector = "";
          if (htmlEl.id) {
            selector = `#${htmlEl.id}`;
          } else {
            const tag = htmlEl.tagName.toLowerCase();
            const classes = Array.from(htmlEl.classList).slice(0, 2).join(".");
            const nth = Array.from(
              htmlEl.parentElement?.children || []
            ).indexOf(htmlEl);
            selector = classes
              ? `${tag}.${classes}`
              : `${tag}:nth-child(${nth + 1})`;

            // Add parent context for uniqueness
            if (htmlEl.parentElement && htmlEl.parentElement !== document.body) {
              const parent = htmlEl.parentElement;
              if (parent.id) {
                selector = `#${parent.id} > ${selector}`;
              } else if (parent.className) {
                const parentClass = parent.className.split(" ")[0];
                selector = `.${parentClass} > ${selector}`;
              }
            }
          }

          const attributes: Record<string, string> = {};
          for (const attr of htmlEl.attributes) {
            if (["id", "class", "style"].includes(attr.name)) continue;
            attributes[attr.name] = attr.value;
          }

          results.push({
            selector,
            tag: htmlEl.tagName.toLowerCase(),
            role: htmlEl.getAttribute("role") || undefined,
            name:
              htmlEl.getAttribute("aria-label") ||
              htmlEl.getAttribute("name") ||
              undefined,
            text: htmlEl.textContent?.trim().slice(0, 100) || undefined,
            attributes,
            bounds: {
              x: Math.round(rect.x),
              y: Math.round(rect.y),
              width: Math.round(rect.width),
              height: Math.round(rect.height),
            },
            visible: isVisible,
            interactable: !htmlEl.hasAttribute("disabled"),
          });
        }

        return results;
      },
      { includeHidden, limit }
    );

    return elements;
  }

  /**
   * Get all forms on the page
   */
  async getForms(): Promise<FormInfo[]> {
    return await this.page.evaluate(() => {
      const forms = document.querySelectorAll("form");
      const results: FormInfo[] = [];

      forms.forEach((form, formIndex) => {
        const fields: FormFieldInfo[] = [];
        const inputs = form.querySelectorAll(
          "input, select, textarea"
        ) as NodeListOf<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>;

        inputs.forEach((input, inputIndex) => {
          const label =
            input.labels?.[0]?.textContent?.trim() ||
            input.getAttribute("aria-label") ||
            input.getAttribute("placeholder") ||
            undefined;

          let selector = "";
          if (input.id) {
            selector = `#${input.id}`;
          } else if (input.name) {
            selector = `form:nth-of-type(${formIndex + 1}) [name="${input.name}"]`;
          } else {
            selector = `form:nth-of-type(${formIndex + 1}) ${input.tagName.toLowerCase()}:nth-of-type(${inputIndex + 1})`;
          }

          const field: FormFieldInfo = {
            selector,
            type: input.type || input.tagName.toLowerCase(),
            name: input.name || undefined,
            label,
            value: input.value || undefined,
            placeholder: input.getAttribute("placeholder") || undefined,
            required: input.required,
          };

          if (input.tagName === "SELECT") {
            const select = input as HTMLSelectElement;
            field.options = Array.from(select.options).map(
              (opt) => opt.textContent?.trim() || opt.value
            );
          }

          fields.push(field);
        });

        let formSelector = "";
        if (form.id) {
          formSelector = `#${form.id}`;
        } else if (form.name) {
          formSelector = `form[name="${form.name}"]`;
        } else {
          formSelector = `form:nth-of-type(${formIndex + 1})`;
        }

        results.push({
          selector: formSelector,
          action: form.action || undefined,
          method: form.method || undefined,
          fields,
        });
      });

      return results;
    });
  }

  /**
   * Get all links on the page
   */
  async getLinks(options: { limit?: number } = {}): Promise<LinkInfo[]> {
    const { limit = 50 } = options;

    return await this.page.evaluate(
      ({ limit }) => {
        const links = document.querySelectorAll("a[href]");
        const currentHost = window.location.host;
        const results: LinkInfo[] = [];

        for (const link of links) {
          if (results.length >= limit) break;

          const anchor = link as HTMLAnchorElement;
          const rect = anchor.getBoundingClientRect();
          const style = window.getComputedStyle(anchor);

          // Skip hidden links
          if (
            rect.width === 0 ||
            rect.height === 0 ||
            style.display === "none"
          ) {
            continue;
          }

          let selector = "";
          if (anchor.id) {
            selector = `#${anchor.id}`;
          } else {
            const text = anchor.textContent?.trim().slice(0, 20) || "";
            if (text) {
              selector = `a:has-text("${text}")`;
            } else {
              selector = `a[href="${anchor.getAttribute("href")}"]`;
            }
          }

          try {
            const url = new URL(anchor.href);
            results.push({
              selector,
              href: anchor.href,
              text: anchor.textContent?.trim().slice(0, 100) || "",
              isExternal: url.host !== currentHost,
            });
          } catch {
            // Invalid URL, skip
          }
        }

        return results;
      },
      { limit }
    );
  }

  /**
   * Query elements by selector
   */
  async queryElements(
    selector: string,
    options: QueryOptions = {}
  ): Promise<LLMElement[]> {
    const { includeHidden = false, limit = 50 } = options;

    return await this.page.evaluate(
      ({ selector, includeHidden, limit }) => {
        const elements = document.querySelectorAll(selector);
        const results: any[] = [];

        for (const el of elements) {
          if (results.length >= limit) break;

          const htmlEl = el as HTMLElement;
          const rect = htmlEl.getBoundingClientRect();
          const style = window.getComputedStyle(htmlEl);

          const isVisible =
            rect.width > 0 &&
            rect.height > 0 &&
            style.visibility !== "hidden" &&
            style.display !== "none";

          if (!isVisible && !includeHidden) continue;

          const attributes: Record<string, string> = {};
          for (const attr of htmlEl.attributes) {
            if (["id", "class", "style"].includes(attr.name)) continue;
            attributes[attr.name] = attr.value;
          }

          results.push({
            selector: htmlEl.id ? `#${htmlEl.id}` : selector,
            tag: htmlEl.tagName.toLowerCase(),
            role: htmlEl.getAttribute("role") || undefined,
            name: htmlEl.getAttribute("aria-label") || undefined,
            text: htmlEl.textContent?.trim().slice(0, 200) || undefined,
            attributes,
            bounds: {
              x: Math.round(rect.x),
              y: Math.round(rect.y),
              width: Math.round(rect.width),
              height: Math.round(rect.height),
            },
            visible: isVisible,
            interactable:
              !htmlEl.hasAttribute("disabled") &&
              ["BUTTON", "A", "INPUT", "SELECT", "TEXTAREA"].includes(
                htmlEl.tagName
              ),
          });
        }

        return results;
      },
      { selector, includeHidden, limit }
    );
  }

  /**
   * Get accessibility tree (simplified)
   */
  async getAccessibilityTree(options: { maxDepth?: number } = {}): Promise<any> {
    // Use ARIA snapshot for accessibility information
    const snapshot = await this.page.locator("body").ariaSnapshot();
    return snapshot;
  }

  /**
   * Find element by text content
   */
  async findByText(
    text: string,
    options: { exact?: boolean; tag?: string } = {}
  ): Promise<LLMElement[]> {
    const { exact = false, tag } = options;

    return await this.page.evaluate(
      ({ text, exact, tag }) => {
        const selector = tag || "*";
        const elements = document.querySelectorAll(selector);
        const results: any[] = [];

        for (const el of elements) {
          const htmlEl = el as HTMLElement;
          const elText = htmlEl.textContent?.trim() || "";

          const matches = exact
            ? elText === text
            : elText.toLowerCase().includes(text.toLowerCase());

          if (!matches) continue;

          const rect = htmlEl.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) continue;

          results.push({
            selector: htmlEl.id
              ? `#${htmlEl.id}`
              : `${htmlEl.tagName.toLowerCase()}:has-text("${text.slice(0, 20)}")`,
            tag: htmlEl.tagName.toLowerCase(),
            text: elText.slice(0, 200),
            bounds: {
              x: Math.round(rect.x),
              y: Math.round(rect.y),
              width: Math.round(rect.width),
              height: Math.round(rect.height),
            },
            visible: true,
            interactable:
              ["BUTTON", "A", "INPUT", "SELECT", "TEXTAREA"].includes(
                htmlEl.tagName
              ),
          });

          if (results.length >= 10) break;
        }

        return results;
      },
      { text, exact, tag }
    );
  }
}
