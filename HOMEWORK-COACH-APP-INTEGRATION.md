# Qalumo Homework Coach — main-app integration assessment

**Date:** 2027-01-01  
**Branch:** qalumo-homework-coach-prototype  
**Status:** Assessment only — no main-app integration changes made in this document's creation.

## What already exists in the app
The repository's main React app already has a local-first Study buddy at `src/pages/StudyBuddyPage.tsx` and a dependency-free guidance engine at `src/data/studyBuddyGuide.ts`.

Observed capabilities in the current source:
- Learner types or pastes a task, or extracts text from TXT, text-based PDF, and DOCX locally.
- Local task analysis, instruction words, deliverables, constraints, steps, and short quiz prompts.
- Action controls: Explain it, Give me a hint, Quiz me, Help me plan.
- Quiz answer state is held in the page component while the page is open.
- Optional AI calls require configured AI settings and explicit confirmation; online provider fees and data handling are disclosed.
- Homework can be saved to the app's local homework store through the existing callback.

## What V2 adds to the product specification
- A consistent teach → try → feedback → retry → reflect learning loop.
- Better partial-credit feedback and misconception correction.
- Manageable quiz pacing and no premature answer reveal.
- Clear distinction between session-only progress and genuinely persisted app data.
- Stronger privacy and safeguarding guidance.
- Strict image relevance/source rules; no random image-search thumbnails.
- South African practice examples using rand and familiar contexts without claiming official curriculum alignment.

## Recommended integration sequence
1. **Improve local Study buddy first:** extend the existing local quiz interaction and feedback in `StudyBuddyPage.tsx` / `studyBuddyGuide.ts`, keeping the no-AI path useful and offline.
2. **Add a dedicated practice interaction:** one question at a time, answer selection/input, feedback, retry, and a session summary. Do not call it saved progress unless a deliberate storage design is implemented.
3. **Improve optional AI prompts:** align `aiPromptFor` and HomeworkPage prompts with V2's academic-integrity, privacy, and feedback rules. Preserve explicit confirmation before sending learner text.
4. **Add tests:** pure logic tests for quiz state/feedback and manual platform checks for AI behaviour. The current package scripts show only build/dev/preview; no automated test runner is configured.
5. **Accessibility and device checks:** keyboard operation, visible focus, screen-reader labels, small-screen layout, reduced motion, and physical Android/Windows testing.
6. **Only after review:** consider merging to main and a separately approved deployment. A GitHub push is not proof that Cloudflare Pages deployed it.

## Boundaries
- Do not introduce a paid API, new account, analytics, tracking, remote learner-data store, or new dependency without explicit approval.
- Keep learner data local unless the user deliberately approves a clearly explained alternative.
- Do not merge to `main`, publish, or deploy as part of this assessment.
- The standalone prompt skill is not connected to app IndexedDB or the app's saved homework/results.

## V2 first app implementation — committed

**Commit:** `4580ed38b006f22db72bd75263f71bb4880cbf83`

The existing Study Buddy quiz panel now supports:
- one question displayed at a time;
- a learner answer field with a 1,000-character limit;
- an explicit “I've tried this answer” step before moving on;
- a local self-check prompt that does not pretend to grade open-ended answers;
- optional AI feedback for the current question and learner attempt, with the existing provider disclosure and explicit confirmation;
- retry and next-question controls;
- a session-end summary that counts attempted questions but clearly says answers were not automatically marked or saved as a result;
- reset of quiz state when a new assignment is started, changed, or loaded.

The quiz remains usable with AI switched off. No new dependency or remote data store was introduced.

## Verification still required

The GitHub connector commit succeeded, but a TypeScript production build and browser interaction test have **not** yet been run in this environment. The repository currently declares only `dev`, `build`, and `preview` package scripts and no test runner. The branch has no visible GitHub Actions workflow run for this commit. Treat this as implemented but not yet build-verified or release-ready. The next step is to run `npm run build` in Codespaces and fix any errors before browser testing.
