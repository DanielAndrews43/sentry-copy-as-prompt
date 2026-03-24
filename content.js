(() => {
  const BUTTON_ID = "sentry-copy-prompt-btn";

  function extractText(selector) {
    const el = document.querySelector(selector);
    return el ? el.textContent.trim() : "";
  }

  function extractAllText(selector) {
    return [...document.querySelectorAll(selector)]
      .map((el) => el.textContent.trim())
      .filter(Boolean);
  }

  function extractTitle() {
    // Sentry issue title is in an h2 or the first large heading in the issue detail
    const candidates = [
      '[data-test-id="event-issue-header"] span',
      "h2",
      '[aria-label="title"]',
    ];
    for (const sel of candidates) {
      const text = extractText(sel);
      if (text) return text;
    }
    return "";
  }

  function extractErrorMessage() {
    // The error value/message usually appears in the exception interface
    const candidates = [
      '[data-test-id="exception-value"]',
      ".exception-message pre",
      ".exc-message",
      'pre[class*="Value"]',
    ];
    for (const sel of candidates) {
      const text = extractText(sel);
      if (text) return text;
    }
    return "";
  }

  function extractStackTrace() {
    // Get the raw stack trace frames
    const frames = document.querySelectorAll(
      '[data-test-id="stack-trace-content"], [data-test-id="exception-stack-trace"], .traceback'
    );
    if (frames.length > 0) {
      return [...frames].map((f) => f.textContent.trim()).join("\n\n");
    }

    // Fallback: grab frame summaries
    const frameEls = document.querySelectorAll(
      '[data-test-id="title"], .frame-title'
    );
    if (frameEls.length > 0) {
      return [...frameEls]
        .map((el) => el.textContent.trim())
        .filter(Boolean)
        .join("\n");
    }

    return "";
  }

  function extractTags() {
    const tagEls = document.querySelectorAll(
      '[data-test-id="event-tags"] [class*="TagValue"], .tag-bar .tag-item'
    );
    const tags = {};
    tagEls.forEach((el) => {
      const key = el
        .closest("[class*='TagItem'], .tag-item")
        ?.querySelector("[class*='TagKey'], .tag-key")
        ?.textContent?.trim();
      const val = el.textContent.trim();
      if (key && val) tags[key] = val;
    });
    return tags;
  }

  function extractBreadcrumbs() {
    const rows = document.querySelectorAll(
      '[data-test-id="breadcrumb"] td, [class*="Breadcrumb"] tr'
    );
    if (rows.length === 0) return "";
    return [...rows]
      .map((r) => r.textContent.trim())
      .filter(Boolean)
      .slice(-20) // last 20 breadcrumbs
      .join("\n");
  }

  function extractTagsFallback() {
    // Try the sidebar tags section
    const sidebar = document.querySelector(
      '[class*="TagFacets"], [data-test-id="tag-facets"]'
    );
    if (!sidebar) return {};
    const tags = {};
    sidebar.querySelectorAll("[class*='TagItem']").forEach((item) => {
      const key = item
        .querySelector("[class*='Key']")
        ?.textContent?.trim();
      const val = item
        .querySelector("[class*='Val']")
        ?.textContent?.trim();
      if (key && val) tags[key] = val;
    });
    return tags;
  }

  function buildPrompt() {
    const title = extractTitle();
    const errorMessage = extractErrorMessage();
    const stackTrace = extractStackTrace();
    const url = window.location.href;

    let tags = extractTags();
    if (Object.keys(tags).length === 0) {
      tags = extractTagsFallback();
    }

    let breadcrumbs = "";
    try {
      breadcrumbs = extractBreadcrumbs();
    } catch {
      // breadcrumbs are optional
    }

    let prompt = `I'm debugging a Sentry error. Help me understand the root cause and suggest a fix.\n\n`;
    prompt += `## Issue\n**Title:** ${title || "(could not extract)"}\n`;
    prompt += `**Sentry URL:** ${url}\n`;

    if (errorMessage) {
      prompt += `\n## Error Message\n\`\`\`\n${errorMessage}\n\`\`\`\n`;
    }

    if (stackTrace) {
      prompt += `\n## Stack Trace\n\`\`\`\n${stackTrace}\n\`\`\`\n`;
    }

    if (Object.keys(tags).length > 0) {
      prompt += `\n## Tags\n`;
      for (const [k, v] of Object.entries(tags)) {
        prompt += `- **${k}:** ${v}\n`;
      }
    }

    if (breadcrumbs) {
      prompt += `\n## Breadcrumbs (last 20)\n\`\`\`\n${breadcrumbs}\n\`\`\`\n`;
    }

    prompt += `\n## What I need\n1. Root cause analysis\n2. Suggested fix with code\n3. Any follow-up actions to prevent recurrence\n`;

    return prompt;
  }

  function createButton() {
    if (document.getElementById(BUTTON_ID)) return;

    const btn = document.createElement("button");
    btn.id = BUTTON_ID;
    btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> Copy as Prompt`;

    btn.addEventListener("click", async () => {
      const prompt = buildPrompt();
      try {
        await navigator.clipboard.writeText(prompt);
        btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg> Copied!`;
        btn.classList.add("copied");
        setTimeout(() => {
          btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> Copy as Prompt`;
          btn.classList.remove("copied");
        }, 2000);
      } catch (err) {
        console.error("Failed to copy:", err);
        btn.textContent = "Copy failed";
      }
    });

    document.body.appendChild(btn);
  }

  // Sentry is a SPA, so wait for the page to settle then inject
  function init() {
    // Wait for the issue content to load
    const observer = new MutationObserver(() => {
      if (
        document.querySelector("h2") ||
        document.querySelector('[data-test-id="event-issue-header"]')
      ) {
        createButton();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    // Also try immediately in case page is already loaded
    createButton();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
