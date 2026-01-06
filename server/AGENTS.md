# AGENTS.md - Backend AI Agent Guidelines

This document provides guidelines for AI coding agents working in the server directory.

## Project Overview

This is the backend service for the AI chatbot application, built with Bun runtime and Elysia framework.

```
server/
├── src/
│   └── index.ts            # Server entry point with API routes
├── package.json            # Dependencies and scripts
├── tsconfig.json           # TypeScript configuration
└── design-architecture.md  # Detailed architecture documentation
```

---

## Build/Lint/Test Commands

| Command | Description |
|---------|-------------|
| `bun install` | Install dependencies |
| `bun run dev` | Start server with watch mode |
| `bun run src/index.ts` | Run server directly |

### Running Single Test

> Note: Testing framework is not yet configured. The test script is a placeholder.

---

## Code Style Guidelines

### TypeScript Configuration

- Target: ES2021
- Module: ES2022 with Node resolution
- Uses `bun-types` for Bun runtime types
- Strict mode enabled
- `esModuleInterop` enabled

### Imports

```typescript
// 1. Framework imports first
import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";

// 2. AI SDK imports
import { anthropic } from "@ai-sdk/anthropic";
import { streamText } from "ai";

// 3. Local imports last
import { someUtil } from "./utils";
```

### API Route Structure

```typescript
const app = new Elysia()
  .use(cors())
  .post("/api/endpoint", async ({ body }) => {
    // Type assertion for body
    const { data } = body as { data: DataType };
    
    // Process request
    // Return response
  })
  .get("/", () => "API is running")
  .listen(3000);
```

### Naming Conventions

| Type | Convention | Example |
|------|------------|---------|
| Routes | kebab-case | `/api/chat`, `/api/conversations` |
| Constants | SCREAMING_SNAKE_CASE | `SYSTEM_PROMPT`, `MAX_TOKENS` |
| Types/Interfaces | PascalCase | `Message`, `AgentConfig` |
| Functions | camelCase | `streamText`, `handleChat` |
| Files | kebab-case | `agent-executor.ts`, `sse-manager.ts` |

### Error Handling

```typescript
app.post("/api/chat", async ({ body, set }) => {
  try {
    const { messages } = body as { messages: Message[] };
    // Process...
    return result.toTextStreamResponse();
  } catch (error) {
    set.status = 500;
    return { error: error instanceof Error ? error.message : "Unknown error" };
  }
});
```

### Streaming Responses

```typescript
import { streamText } from "ai";
import { anthropic } from "@ai-sdk/anthropic";

const result = streamText({
  model: anthropic("claude-sonnet-4-20250514"),
  system: SYSTEM_PROMPT,
  messages: messages.map((m) => ({
    role: m.role as "user" | "assistant",
    content: m.content,
  })),
});

return result.toTextStreamResponse();
```

---

## Key Dependencies

| Package | Purpose |
|---------|---------|
| `elysia` | Web framework for Bun |
| `@elysiajs/cors` | CORS middleware |
| `@ai-sdk/anthropic` | Anthropic Claude API integration |
| `ai` | Vercel AI SDK for streaming |
| `bun-types` | TypeScript types for Bun runtime |

---

## Common Patterns

### System Prompt Definition

```typescript
const SYSTEM_PROMPT = `Your system prompt here.

Rules:
1. Rule one
2. Rule two

Output format:
- Description of expected output format
`;
```

### Request Body Validation

```typescript
// Use type assertion for runtime validation
const { messages } = body as { messages: MessageType[] };

// For complex validation, consider adding schema validation
interface MessageType {
  role: "user" | "assistant";
  content: string;
}
```

### Environment Variables

```typescript
// Access via Bun.env or process.env
const apiKey = Bun.env.ANTHROPIC_API_KEY;
const port = process.env.PORT || 3000;
```

---

## Planned Architecture

See `design-architecture.md` for detailed future architecture including:

### Database Schema (PostgreSQL)
- `users` - User accounts and quotas
- `conversations` - Chat sessions
- `messages` - Message history
- `agents` - Agent configurations
- `tools` - Available tools
- `agent_runs` - Execution logs

### SSE Event System
- Connection management
- Message streaming (`content_delta`, `message_done`)
- Agent execution events (`agent_start`, `agent_step`, `agent_done`)
- Tool execution events (`tool_start`, `tool_result`)

### Planned Directory Structure

```
server/src/
├── index.ts              # Entry point
├── config/               # Configuration
├── routes/               # API route handlers
├── services/             # Business logic
├── engine/               # Agent execution engine
│   ├── agent-executor.ts
│   ├── tool-manager.ts
│   └── tools/            # Built-in tools
├── db/                   # Database (Drizzle ORM)
├── middleware/           # Auth, rate limiting
└── types/                # TypeScript definitions
```

---

## Development Notes

- Server runs on port 3000 by default
- CORS is enabled for frontend communication
- Uses Claude claude-sonnet-4-20250514 model via AI SDK
- Streaming responses for real-time chat experience
