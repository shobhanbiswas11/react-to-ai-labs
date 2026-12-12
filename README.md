# React to AI · labs

The tested code for every lab in the course **React to AI** on learnwithshobhan.com.
One folder per lesson, named after the lesson id. Each folder is the finished, tested version of that lab: build your own with your coding agent, then compare with this one when a test fails.

Every test runs on the AI SDK's **mock model** (`MockLanguageModelV4` from `ai/test`): no API key, no bill, the same answer every run.

Tested with Next.js 16.5.1, `ai` 7.1.4, `@ai-sdk/react` 4.0.200, Vitest 5.1.2.

## Setup

Node.js 22.22+ or 24.15+.

```bash
git clone https://github.com/shobhanbiswas11/react-to-ai-labs.git
cd react-to-ai-labs
npm ci                 # one install for every lab folder
npm test -w m1-l2      # the first lab's tests
```

Run one lab's app (http://localhost:3000):

```bash
cd m1-l2
npm run dev
```

Run every lab's tests: `npm test --workspaces`.

## Folders

| Folder | Lesson |
|---|---|
| `m1-l2` | Lab 1 · Stream from a route handler |
| `m1-l5` | Lab 2 · Stop, retry, fail well |
| `m1-l7` | Lab 3 · Streaming markdown without flicker |
| `m2-l2` | Lab 4 · Tool-call parts |
| `m2-l5` | Lab 5 · An approval card |
| `m2-l7` | Lab 6 · A plan with progress |
| `m3-l2` | Lab 7 · A safe component catalog |
| `m3-l4` | Lab 8 · Extract into an editable form |
| `m3-l5` | Code from the article "Chat or not chat?" (type-check only: `cd m3-l5 && npx tsc --noEmit`) |
| `m4-l2` | Lab 9 · Citations + "I don't know" |
| `m4-l3` | The AI UX pattern track (`cd m4-l3 && npx vitest run`) |
| `m5-l2` | The cost-per-click worksheet |
| `m5-l3` | Lab 10 · Cost on screen |

Each lab starts from an earlier lab's code (its lesson says which one), so a diff between the two folders shows what that lab added.
