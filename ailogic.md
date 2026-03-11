# Advanced Agentic AI Native Reasoning (Dual-Channel Architecture)

This document formalizes the "Developer Way" of building Antigravity-level AI interactions in Zite. It abandons "Prompted Reasoning" (making the AI output `<zite_thought>`) in favor of **Native Hardware Reasoning**. 

When we use `reasoning_format: 'parsed'` via the Cerebras API along with an OSS agentic model like DeepSeek R1 or Llama 3.3, the LLM splits its process into dual paths right at the hardware level.

## 1. Dual-Channel Architecture

The API gives us two streams simultaneously in the exact same event chunks.
- **Channel A (Reasoning Stream)**: Accessible via `delta.reasoning` (or `delta.reasoning_content`). This is raw internal logic—the model calculating file structure, fixing errors before it types them, and planning out code.
- **Channel B (Content Stream)**: Accessible via `delta.content`. This is the visible text that the AI returns directly to the user or system, which we strictly constrain to output `[ZITE_FILES]` JSON.

By separating logic from output, we ensure our JSON streams are unpolluted and highly reliable. Our code uses this `fetch` constraint:
```javascript
const cerebrasResponse = await fetch('https://api.cerebras.ai/v1/chat/completions', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey}`,
  },
  body: JSON.stringify({
    model,
    messages,
    stream: true,
    reasoning_format: 'parsed', 
    reasoning_effort: 'low',
  }),
});
```

## 2. Managing the UI (The Thinking Illusion)

The "Antigravity UI" feel happens when the UI magically tracks what the AI is thinking without the AI dictating the UI text.

- **Triggering Thought**: The moment `delta.reasoning` returns a valid string, you begin recording the thought in React state and activate the visually pulsing "Thinking 0s... 1s..." timer. 
- **Stopping Thought**: The very first chunk of `delta.content` that comes over the wire marks the point where the hardware finished logic and started typing output. At this exact microsecond, you clear the `setInterval` timer for the thinking duration and freeze the UI state.
- **Collapsible UI**: The `thought` is usually dense logic. Hide it by default in a nice collapsible `ThinkingBlock` and let the developer click it to see the raw hardware logic.

## 3. Streaming the Execution Phase

Instead of reading text like "Editing App.tsx", you watch the raw data streams:

1. As `delta.content` streams in, our frontend merges the tokens.
2. The UI looks ahead into the buffer for the string execution of filenames. If it sees `index.html`, it renders a File Status Card.

This provides the exact experience seen in tools like Cursor and Replit. The agent executes silently and rapidly, displaying its real-time logic transparently, while the frontend handles building safe, decoupled UI components automatically.