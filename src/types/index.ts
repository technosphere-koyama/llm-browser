/**
 * Type definitions for LLM Browser
 */

/** Simplified DOM element representation for LLM consumption */
export interface LLMElement {
  /** Unique selector for this element */
  selector: string;
  /** Tag name (div, button, input, etc.) */
  tag: string;
  /** Element role from accessibility tree */
  role?: string;
  /** Accessible name */
  name?: string;
  /** Text content (truncated if too long) */
  text?: string;
  /** Element attributes */
  attributes: Record<string, string>;
  /** Bounding box */
  bounds?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  /** Whether element is visible */
  visible: boolean;
  /** Whether element is interactable */
  interactable: boolean;
  /** Child elements (for tree representation) */
  children?: LLMElement[];
}

/** Page state summary for LLM */
export interface PageState {
  /** Current URL */
  url: string;
  /** Page title */
  title: string;
  /** Viewport size */
  viewport: {
    width: number;
    height: number;
  };
  /** Interactive elements on page */
  interactiveElements: LLMElement[];
  /** Form elements */
  forms: FormInfo[];
  /** Links on page */
  links: LinkInfo[];
  /** Page load state */
  loadState: "loading" | "domcontentloaded" | "networkidle";
}

/** Form information */
export interface FormInfo {
  selector: string;
  action?: string;
  method?: string;
  fields: FormFieldInfo[];
}

/** Form field information */
export interface FormFieldInfo {
  selector: string;
  type: string;
  name?: string;
  label?: string;
  value?: string;
  placeholder?: string;
  required: boolean;
  options?: string[]; // For select elements
}

/** Link information */
export interface LinkInfo {
  selector: string;
  href: string;
  text: string;
  isExternal: boolean;
}

/** Action result */
export interface ActionResult {
  success: boolean;
  message: string;
  /** Changed elements after action */
  changes?: LLMElement[];
  /** New page state if navigation occurred */
  newState?: PageState;
  /** Screenshot in base64 (only if requested) */
  screenshot?: string;
}

/** Browser session info */
export interface SessionInfo {
  id: string;
  browserType: "chromium" | "firefox" | "webkit";
  headless: boolean;
  viewport: {
    width: number;
    height: number;
  };
  userAgent?: string;
  pages: string[];
}

/** Navigation options */
export interface NavigationOptions {
  waitUntil?: "load" | "domcontentloaded" | "networkidle";
  timeout?: number;
}

/** Click options */
export interface ClickOptions {
  button?: "left" | "right" | "middle";
  clickCount?: number;
  delay?: number;
  force?: boolean;
}

/** Type options */
export interface TypeOptions {
  delay?: number;
  clear?: boolean;
}

/** Screenshot options */
export interface ScreenshotOptions {
  fullPage?: boolean;
  selector?: string;
  quality?: number;
  type?: "png" | "jpeg";
}

/** Element query options */
export interface QueryOptions {
  /** Include hidden elements */
  includeHidden?: boolean;
  /** Maximum depth for tree traversal */
  maxDepth?: number;
  /** Maximum number of elements to return */
  limit?: number;
  /** Filter by role */
  role?: string;
  /** Filter by tag */
  tag?: string;
}
