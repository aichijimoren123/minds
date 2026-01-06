# AGENTS.md - AI Agent Guidelines

This document provides guidelines for AI coding agents working in this repository.

## Project Overview

This is a full-stack monorepo with a React frontend and Bun/Elysia backend for an AI chatbot application.

```
chatbot/
├── src/                    # Frontend (React + Vite + Tailwind)
│   ├── components/         # React components
│   │   ├── ui/             # Shadcn UI components
│   │   └── ai-elements/    # AI-specific components
│   ├── hooks/              # Custom React hooks
│   └── lib/                # Utilities
├── server/                 # Backend (Bun + Elysia)
│   └── src/                # Server source code
├── public/                 # Static assets
└── dist/                   # Build output
```

---

## Build/Lint/Test Commands

### Frontend (Root Directory)

| Command | Description |
|---------|-------------|
| `pnpm install` | Install dependencies |
| `pnpm dev` | Start Vite dev server |
| `pnpm build` | TypeScript check + Vite build |
| `pnpm lint` | Run ESLint |
| `pnpm preview` | Preview production build |

### Backend (server/ Directory)

| Command | Description |
|---------|-------------|
| `cd server && bun install` | Install dependencies |
| `cd server && bun run dev` | Start server with watch mode |

### Running Single Test

> Note: Testing framework is not yet configured in this project.

---

## Code Style Guidelines

### TypeScript Configuration

**Frontend (tsconfig.app.json):**
- Target: ES2022
- Module: ESNext with bundler resolution
- Strict mode enabled
- `noUnusedLocals` and `noUnusedParameters` enabled
- Path alias: `@/*` maps to `./src/*`

**Backend (server/tsconfig.json):**
- Target: ES2021
- Module: ES2022 with Node resolution
- Uses `bun-types`
- Strict mode enabled

### Imports

```typescript
// 1. External packages first
import { useState, useCallback } from "react";
import { cva, type VariantProps } from "class-variance-authority";

// 2. Internal imports with @ alias
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

// 3. Use `import type` for type-only imports
import type { FormEvent, KeyboardEvent } from "react";
```

### Component Structure

```typescript
// Interface definition first
interface ComponentProps {
  onSend: (message: string) => void;
  isLoading: boolean;
}

// Named export function component
export function ComponentName({ onSend, isLoading }: ComponentProps) {
  // Hooks at the top
  const [state, setState] = useState("");

  // Event handlers
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    // ...
  };

  // JSX return
  return (
    <div className="...">
      {/* ... */}
    </div>
  );
}
```

### Naming Conventions

| Type | Convention | Example |
|------|------------|---------|
| Components | PascalCase | `ChatInput.tsx`, `MessageList.tsx` |
| Hooks | camelCase with `use` prefix | `useChat.ts`, `useSSE.ts` |
| Utilities | camelCase | `utils.ts` |
| UI primitives | kebab-case | `code-block.tsx`, `button-group.tsx` |
| Types/Interfaces | PascalCase | `Message`, `ChatInputProps` |
| Constants | SCREAMING_SNAKE_CASE | `SYSTEM_PROMPT` |

### Styling with Tailwind CSS

Use the `cn()` utility for conditional class merging:

```typescript
import { cn } from "@/lib/utils";

<div className={cn(
  "base-classes",
  condition && "conditional-classes",
  className
)} />
```

Use CVA (class-variance-authority) for component variants:

```typescript
import { cva, type VariantProps } from "class-variance-authority";

const buttonVariants = cva(
  "base-classes",
  {
    variants: {
      variant: {
        default: "...",
        outline: "...",
      },
      size: {
        default: "h-7 px-2",
        sm: "h-6 px-2",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);
```

### Error Handling

**Frontend:**
```typescript
try {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("请求失败");
  }
  // process response
} catch (err) {
  setError(err instanceof Error ? err.message : "发生错误");
}
```

**Backend (Elysia):**
```typescript
app.post("/api/chat", async ({ body }) => {
  const { messages } = body as { messages: MessageType[] };
  // Type assertions for runtime validation
  // Return streamText response
  return result.toTextStreamResponse();
});
```

### State Management

- Use React hooks (`useState`, `useCallback`) for local state
- Use Zustand for global state management
- Custom hooks for reusable logic (e.g., `useChat`)

### API Communication

- Streaming responses use `ReadableStream` with `TextDecoder`
- Backend uses AI SDK (`streamText`) for LLM integration
- CORS enabled via `@elysiajs/cors`

---

## Key Dependencies

### Frontend
- React 19, Vite (rolldown-vite)
- Tailwind CSS 4
- Shadcn UI (base-mira style) with Base UI primitives
- Zustand, Lucide React, class-variance-authority

### Backend
- Bun runtime, Elysia framework
- AI SDK (`@ai-sdk/anthropic`, `ai`)
- Claude claude-sonnet-4-20250514 model

---

## Common Patterns

### Streaming Chat Response
```typescript
const reader = response.body?.getReader();
const decoder = new TextDecoder();
while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  const chunk = decoder.decode(value, { stream: true });
  // Update UI with chunk
}
```

### UI Component Export Pattern
```typescript
// Named exports for components and variants
export { Button, buttonVariants };
```

---

## Architecture Reference

See `server/design-architecture.md` for detailed backend architecture including:
- Database schema (PostgreSQL)
- SSE event system design
- Agent execution engine
- API endpoint specifications
