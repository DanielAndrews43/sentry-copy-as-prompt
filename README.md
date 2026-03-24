# Sentry Copy as Prompt

A Chrome extension that adds a "Copy as Prompt" button to Sentry issue pages. One click copies a structured, LLM-ready prompt with the issue's key details — ready to paste into ChatGPT, Claude, or any AI assistant for debugging help.

## What it copies

- Issue title
- Sentry URL
- Error message
- Stack trace
- Tags (environment, browser, OS, etc.)
- Last 20 breadcrumbs

The output is formatted as a Markdown prompt that asks for root cause analysis, a suggested fix, and follow-up actions.

## Install

1. Clone this repo
2. Open `chrome://extensions/` in Chrome
3. Enable **Developer mode** (top right)
4. Click **Load unpacked** and select this directory

## Usage

Navigate to any Sentry issue page (`https://*.sentry.io/issues/*`). A purple **Copy as Prompt** button appears in the bottom-right corner. Click it to copy the prompt to your clipboard.

## Example output

```markdown
I'm debugging a Sentry error. Help me understand the root cause and suggest a fix.

## Issue
**Title:** TypeError: Cannot read properties of undefined (reading 'map')
**Sentry URL:** https://myorg.sentry.io/issues/12345/

## Error Message
TypeError: Cannot read properties of undefined (reading 'map')

## Stack Trace
at renderList (app.js:42:15)
at App (app.js:10:3)

## Tags
- **environment:** production
- **browser:** Chrome 120

## What I need
1. Root cause analysis
2. Suggested fix with code
3. Any follow-up actions to prevent recurrence
```

## License

MIT
