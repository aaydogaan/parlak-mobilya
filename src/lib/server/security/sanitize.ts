/**
 * Enterprise HTML & Input Sanitizer for Blog Content and User Inputs.
 * Strictly prevents Stored XSS, DOM Injection, and Path Traversal.
 */

const ALLOWED_TAGS = new Set([
  "p", "h1", "h2", "h3", "h4", "h5", "h6",
  "strong", "b", "em", "i", "u", "s", "strike", "blockquote",
  "ul", "ol", "li", "a", "img", "table", "thead", "tbody", "tr", "th", "td",
  "div", "span", "br", "hr", "code", "pre"
]);

const ALLOWED_ATTRS: Record<string, Set<string>> = {
  a: new Set(["href", "target", "rel", "title", "class"]),
  img: new Set(["src", "alt", "title", "class", "data-size", "data-align", "width", "height"]),
  table: new Set(["class"]),
  th: new Set(["class", "colspan", "rowspan", "style"]),
  td: new Set(["class", "colspan", "rowspan", "style"]),
  div: new Set(["class", "style"]),
  span: new Set(["class", "style"]),
  p: new Set(["class", "style"]),
  h2: new Set(["class", "style"]),
  h3: new Set(["class", "style"]),
  h4: new Set(["class", "style"]),
  h5: new Set(["class", "style"]),
};

const DANGEROUS_PROTOCOLS = /^(javascript|vbscript|data):/i;

const ALLOWED_CSS_PROPERTIES = new Set([
  "text-align",
  "color",
  "background-color",
  "font-size",
  "font-weight",
  "font-style",
  "text-decoration",
  "width",
  "max-width",
  "height",
  "margin",
  "padding",
]);

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#(\d+);?/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function isSafeUrl(rawUrl: string): boolean {
  const decoded = decodeHtmlEntities(rawUrl);
  // Strip ASCII control chars and whitespace before checking protocol (prevents java\tscript: bypass)
  // eslint-disable-next-line no-control-regex
  const normalized = decoded.replace(/[\u0000-\u0020\u007f]+/g, "").trim();
  return !DANGEROUS_PROTOCOLS.test(normalized);
}

function sanitizeInlineStyle(rawStyle: string): string {
  const decoded = decodeHtmlEntities(rawStyle);
  if (/expression|javascript:|vbscript:|@import|behavior|url\s*\(/i.test(decoded)) {
    return "";
  }
  const safeDeclarations: string[] = [];
  for (const decl of decoded.split(";")) {
    const colonIdx = decl.indexOf(":");
    if (colonIdx === -1) continue;
    const prop = decl.slice(0, colonIdx).trim().toLowerCase();
    const val = decl.slice(colonIdx + 1).trim();
    if (ALLOWED_CSS_PROPERTIES.has(prop) && val && !/[<>]/.test(val)) {
      safeDeclarations.push(`${prop}: ${val}`);
    }
  }
  return safeDeclarations.join("; ");
}

/**
 * Sanitizes rich text HTML content for blog articles, stripping any malicious scripts,
 * event handlers, iframes, and dangerous protocol URLs.
 */
export function sanitizeBlogHtml(dirtyHtml: string): string {
  if (!dirtyHtml || typeof dirtyHtml !== "string") return "";

  // 1. Remove script, style, iframe, object, embed, form, svg tags and their contents
  let clean = dirtyHtml
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, "")
    .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, "")
    .replace(/<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi, "")
    .replace(/<form\b[^<]*(?:(?!<\/form>)<[^<]*)*<\/form>/gi, "")
    .replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, "");

  // 2. Parse tags and strip disallowed tags and attributes
  clean = clean.replace(/<\/?([a-z0-9-]+)([^>]*)>/gi, (match, tagName: string, rawAttrs: string) => {
    const tag = tagName.toLowerCase();
    const isClosing = match.startsWith("</");

    if (!ALLOWED_TAGS.has(tag)) {
      return ""; // Strip disallowed tag entirely
    }

    if (isClosing) {
      return `</${tag}>`;
    }

    // Process attributes
    const allowedTagAttrs = ALLOWED_ATTRS[tag] || new Set(["class"]);
    const cleanedAttrs: string[] = [];

    // Extract attributes using regex
    const attrRegex = /([a-z0-9_-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/gi;
    let attrMatch: RegExpExecArray | null;

    while ((attrMatch = attrRegex.exec(rawAttrs)) !== null) {
      const attrName = attrMatch[1].toLowerCase();
      const attrValue = attrMatch[2] ?? attrMatch[3] ?? attrMatch[4] ?? "";

      // Strip any event handlers (onclick, onerror, onload, etc.)
      if (attrName.startsWith("on")) {
        continue;
      }

      // Check protocol on href / src (including entity-encoded and control-char obfuscation)
      if (attrName === "href" || attrName === "src") {
        if (!isSafeUrl(attrValue)) {
          continue;
        }
      }

      if (allowedTagAttrs.has(attrName)) {
        // Sanitize inline CSS styles
        if (attrName === "style") {
          const safeStyle = sanitizeInlineStyle(attrValue);
          if (safeStyle) {
            cleanedAttrs.push(`style="${safeStyle.replace(/"/g, "&quot;")}"`);
          }
        } else if (tag === "a" && attrName === "target" && attrValue === "_blank") {
          cleanedAttrs.push('target="_blank" rel="noopener noreferrer"');
        } else if (tag === "a" && attrName === "rel") {
          // Handled alongside target
        } else {
          // Escape quotes in attribute value
          const safeVal = attrValue.replace(/"/g, "&quot;");
          cleanedAttrs.push(`${attrName}="${safeVal}"`);
        }
      }
    }

    return `<${tag}${cleanedAttrs.length > 0 ? " " + cleanedAttrs.join(" ") : ""}>`;
  });

  return clean;
}

/**
 * Sanitizes plain text inputs, removing HTML tags and trimming.
 */
export function sanitizeText(text: string, maxLength = 500): string {
  if (!text || typeof text !== "string") return "";
  return text
    .replace(/<[^>]*>/g, "")
    .trim()
    .slice(0, maxLength);
}

/**
 * Strictly sanitizes uploaded filenames, preventing path traversal and non-safe characters.
 */
export function sanitizeFileName(fileName: string): string {
  if (!fileName || typeof fileName !== "string") {
    return "file";
  }

  // Strip path traversal characters (../, ..\, /, \)
  const baseName = fileName.replace(/^.*[\\/]/, "");
  
  // Keep only safe characters: a-z, 0-9, ., _, -
  const clean = baseName
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^\.+/, "")
    .slice(0, 100);

  return clean || "upload";
}
