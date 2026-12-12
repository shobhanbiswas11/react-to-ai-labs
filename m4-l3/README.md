# m4-l3 snippets: the AI UX pattern track

Every React snippet in the lesson "The AI UX pattern track" lives here, typechecked against the
real AI SDK v7 types (`ai` 7.1.4, `@ai-sdk/react` 4.0.200, React 19). Not an app and not a
workspace: modules resolve from `../node_modules`.

    npx tsc --noEmit -p projects/2026-12-bets-lab/react-to-ai/labs/m4-l3
    npx vitest run --root projects/2026-12-bets-lab/react-to-ai/labs/m4-l3

`patterns/types.ts` is the trip copilot's message type. One file per pattern, numbered as in the lesson.
