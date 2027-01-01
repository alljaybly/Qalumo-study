# Qalumo Homework Coach — Product and V2 Report

**Date:** 2027-01-01  
**Branch:** `qalumo-homework-coach-prototype`  
**Status:** V2 prototype materials committed to GitHub. Not published, sold, independently platform-tested, merged into main, or legally final.

## 1. Product concept
A prompt-based study-support companion for South African learners, caregivers, and tutors. It helps decode homework instructions, plan work, learn concepts through different examples, practise, and receive specific feedback. It does not complete assessed work for submission.

## 2. V2 work completed
- Replaced the original skill instructions with a structured teach → try → feedback → retry → reflect loop.
- Added one-question-at-a-time quiz guidance, partial-credit feedback, misconception correction, and manageable pacing.
- Added safeguards against false claims of saved progress, curriculum approval, or app integration.
- Added strict image guidance: no random/unverified image links; use relevant verified visuals only when they materially help.
- Added fictional South African rand practice example and energy-sources interactive quiz example.
- Added 22 V2 manual quality/safety checks.
- Assessed the existing app's Study Buddy implementation and recorded a staged integration plan.

## 3. V2 files
- `products/homework-coach/SKILL.md`
- `products/homework-coach/README.md`
- `products/homework-coach/examples/03-energy-quiz.md`
- `products/homework-coach/examples/04-rand-shopping-maths.md`
- `products/homework-coach/tests/quality-checks-v2.md`
- `HOMEWORK-COACH-APP-INTEGRATION.md`

Earlier prototype materials remain in the same branch, including the initial examples, manual checks, draft licence, IP ownership draft, and third-party notices starter.

## 4. Main-app integration assessment
The repository already contains a local-first Study Buddy at `src/pages/StudyBuddyPage.tsx` and guidance logic at `src/data/studyBuddyGuide.ts`. Existing functionality includes local assignment analysis, explain/hint/quiz/plan actions, quiz answer state during the page session, optional AI with explicit confirmation, and a callback to save homework locally.

The V2 specification can therefore improve an existing app feature rather than introduce a separate application. The recommended next implementation is to improve the local quiz/feedback experience first, then align optional AI prompts and add automated logic tests. No app source code has yet been changed for V2.

## 5. Validation status
- User demonstrated the original prompt skill in ChatGPT and gave enthusiastic approval. This is encouraging feedback, not formal product validation.
- V2 files have been committed to GitHub, but the 22 checks have not yet been executed and recorded.
- No cross-platform agent compatibility test has been performed.
- No physical Android/Windows app testing has been performed as part of this V2 work.
- No automated test runner is currently declared in the package scripts; current scripts are dev, build, and preview.
- No claims of official curriculum alignment or endorsement are made.

## 6. Rights, licensing, and third-party material
The draft documents name Mr Allen John Blythe as the proposed rights-holder for original Qalumo material. This does not by itself establish ownership of every component or resolve rights in AI-generated content, third-party dependencies, fonts, icons, or assets. Root app licence and third-party notices remain drafts and need review before any commercial distribution. The lockfile licence summary is not a complete SBOM or bundled-asset audit.

## 7. Commercial hypothesis — not validated
Potential first customers include independent tutors, homework clubs, caregivers, and after-school learning centres. The next sensible validation step is a controlled demonstration with fictional homework and feedback questions. No external contact has been made and no willingness to pay has been established.

## 8. Boundaries observed
- No changes to the live app deployment.
- No merge to `main`, pull request merge, or deployment.
- No new paid API, hosting, subscription, dependency, or account.
- No marketplace listing, wallet, purchase, contract, or external outreach.
- No real learner data used.

## 9. Next engineering step
Implement the first V2 improvement in the existing local Study Buddy: a learner-led, one-question-at-a-time quiz interaction with answer feedback, a retry path, and an honest session summary. Preserve offline/local operation and existing data/backup formats. Add focused automated tests without adding a paid service or unnecessary dependency. Keep the work on this feature branch until reviewed.

## 10. First app implementation committed

The existing `src/pages/StudyBuddyPage.tsx` now includes a learner-led quiz flow: one question at a time, answer entry, explicit attempt check, self-review prompts, optional AI feedback with confirmation, retry, next question, and a session summary that does not claim automatic grading or persistence. It works without AI and adds no dependency or remote storage.

Implementation commit: `4580ed38b006f22db72bd75263f71bb4880cbf83`.

**Verification status:** committed to the feature branch; production TypeScript build and browser interaction checks remain outstanding. Do not merge or deploy until these pass.
