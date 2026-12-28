# Conquest Assistant setup

The SWGOH Hub Conquest page includes a roster-aware Ask ChatGPT panel.

## Required server secret

The Edge Function `supabase/functions/conquest-assistant/index.ts` calls OpenAI server-side. The OpenAI API key is never sent to the browser.

Before the assistant can answer, configure the Supabase Edge Function secret:

```sh
supabase secrets set OPENAI_API_KEY=your_openai_api_key --project-ref dyulhgfpbnyotxjstwcq
```

Do not put the OpenAI key in frontend code, GitHub Pages, or a committed file.

## Context sent with each question

- Saved Conquest sector and progress fields.
- Galactic Power, if available.
- Up to 120 character names and gear/relic/level/star values from the last roster sync.
- The user's question.

The Ally Code is not sent. Conversation history is not persisted. The frontend sends roster context only when the user submits a question.

## Deployment

Deploy the Edge Function after setting the secret, then publish this branch. The function allows the GitHub Pages origin and localhost development origins listed in its source.
