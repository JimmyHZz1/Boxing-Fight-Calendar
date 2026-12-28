# Conquest Assistant

The SWGOH Hub Conquest page includes an **Ask ChatGPT** panel that prepares a prompt using the player's saved tracker context and opens ChatGPT.

## No API key required

This version uses a manual ChatGPT handoff. It does not call the OpenAI API, require an API key, deploy a Supabase Edge Function, or incur separate API usage charges. The player reviews the prepared prompt and presses Send in ChatGPT. Replies stay in ChatGPT and are not automatically synced back into the Hub.

## Context included

- Saved Conquest sector and progress fields, when available.
- Galactic Power, when available.
- Up to 120 character names and gear/relic/level/star values from the saved roster.
- The player's question.

The Ally Code is excluded. Roster context is embedded in the prompt URL sent to ChatGPT. Only include information you are comfortable sharing in that ChatGPT conversation.

## Limitations

- The prompt is prefilled, not automatically submitted.
- ChatGPT must be available and the user must be signed in as required by their account.
- If the browser blocks the new tab, the panel provides a direct link.
- Answers are not returned to the Hub panel automatically.
