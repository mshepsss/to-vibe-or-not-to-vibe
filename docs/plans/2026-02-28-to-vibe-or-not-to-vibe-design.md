# To Vibe or Not to Vibe — Design Document

## Overview

A web-based build-vs-buy decision tool for the vibecoding era. Users describe an app idea in natural language, and a deterministic scoring model (aided by LLM extraction and explanation) tells them whether they should vibecode it themselves or buy an existing solution.

**Audience:** Anyone — from non-technical hobbyists to advanced developers.

## User Experience Flow

1. User lands on a single-page app with headline "To Vibe or Not to Vibe?"
2. User types their app idea into a text area
3. User selects two dropdowns:
   - Technical skill level: Non-technical / Beginner / Intermediate / Advanced
   - Urgency: No rush / Within a month / This week / Yesterday
4. User clicks "Should I Vibe It?" button
5. Loading state with fun micro-copy ("Consulting the vibe oracle...")
6. Results appear below:
   - Visual gauge/spectrum from "Definitely Buy" to "Definitely Vibe" with animated needle
   - Confidence score (e.g., 72% toward Vibe)
   - 7 criteria breakdown as horizontal bars
   - LLM-generated 2-3 paragraph explanation
7. "Try another idea" button resets the form

No auth, no saving, no multi-page routing.

## Scoring Model

### Criteria (each scored 1-10)

| Criterion | Source | Vibe Direction |
|---|---|---|
| Complexity & scope | LLM-extracted | Lower = more vibeable |
| Maintenance burden | LLM-extracted | Lower = more vibeable |
| Existing alternatives | LLM-extracted | Fewer/worse = more vibeable |
| User skill level | Dropdown (direct) | Higher = more vibeable |
| Cost comparison | LLM-extracted | Higher SaaS cost = more vibeable |
| Data sensitivity | LLM-extracted | Lower = more vibeable |
| Time sensitivity | Dropdown (direct) | Higher urgency = more vibeable |

### Weights

- Complexity: 25%
- Maintenance: 20%
- Alternatives: 20%
- Skill level: 10%
- Cost comparison: 10%
- Data sensitivity: 10%
- Time sensitivity: 5%

### Formula

Each criterion is converted to a "vibe favorability" score:
- Inverted criteria: `vibe_fav = 11 - raw_score`
- Direct criteria: `vibe_fav = raw_score`

Final score = weighted average of vibe favorability scores x 10 (yields 0-100).

### Verdict Thresholds

- 0-30: "Definitely Buy"
- 30-45: "Probably Buy"
- 45-55: "Could Go Either Way"
- 55-70: "Probably Vibe"
- 70-100: "Definitely Vibe"

### LLM Explanation Behavior

When the alternatives score is high (strong existing solutions), the LLM explanation must call out specific alternatives by name and prompt the user to consider whether they need something custom.

## Technical Architecture

### Pages & Routes

- `/` — single page with hero, input form, and results section

### API Route

`POST /api/evaluate`

Request: `{ description: string, skillLevel: number, urgency: number }`

Processing:
1. Call Claude Haiku — extract 5 criteria as structured JSON + list of notable existing alternatives
2. Combine with dropdown values, run deterministic formula
3. Call Claude Haiku — generate 2-3 paragraph explanation using full context (input, scores, verdict, alternatives)
4. Return `{ score, verdict, criteria, explanation, alternatives }`

### Frontend Components

- `HeroSection` — headline, subtitle, branding
- `InputForm` — text area + two dropdowns + submit button
- `ResultsGauge` — animated SVG/CSS gauge with needle
- `CriteriaBreakdown` — 7 horizontal bars showing each criterion's contribution
- `Explanation` — rendered LLM explanation text

### Tech Stack

- Next.js 15 + App Router + TypeScript
- Tailwind CSS
- Anthropic SDK (`@anthropic-ai/sdk`) server-side
- Claude Haiku (claude-haiku-4-5-20251001) for LLM calls
- No database, no auth, no state persistence

## Visual Design

- **Theme:** Dark mode (slate/zinc background), clean and slightly playful
- **Gauge colors:** Red (Buy) → Yellow (Toss-up) → Green (Vibe)
- **Accent:** Electric blue or purple for CTA button
- **Layout:** Centered single-column, max-width ~700px
- **Typography:** System font stack or Inter, clean sans-serif
- **Animations:** Gauge needle animates to position, criteria bars animate in sequentially, loading spinner with fun copy

## Stress Test Results

| Scenario | Score | Verdict | Assessment |
|---|---|---|---|
| Simple todo app (beginner, no rush) | 61 | Probably Vibe | Acceptable — LLM explanation calls out free alternatives |
| Healthcare patient portal (advanced, 1 month) | 38 | Probably Buy | Correct |
| Team KPI dashboard (intermediate, this week) | 66 | Probably Vibe | Correct |
| E-commerce store (non-technical, 1 month) | 35 | Probably Buy | Correct |
| Custom Slack bot (advanced, no rush) | 72 | Definitely Vibe | Correct |
| Personal finance app (intermediate, no rush) | 33 | Probably Buy | Correct |
| This app itself (intermediate, no rush) | 70 | Definitely Vibe | Correct |
