# 通用 AI Agent 后端架构设计

## 产品概述

构建一个类似 Manus 的通用 AI Agent 平台，用户通过自然语言描述任务，Agent 自主规划并执行，产出结果。

### 核心理念

```
用户: "帮我分析这个 CSV 文件，生成可视化图表"

Agent 自主执行:
1. 读取文件 → 2. 分析数据 → 3. 编写 Python → 4. 生成图表 → 5. 返回结果
```

### 核心功能

1. **自然语言交互** - 用户描述任务，Agent 理解并执行
2. **自主规划** - Agent 自动分解任务、规划步骤
3. **工具调用** - 文件操作、代码执行、网络搜索、浏览器等
4. **实时反馈** - SSE 流式展示思考过程和执行步骤
5. **产出物管理** - 保存 Agent 生成的文件和结果

---

## 1. 整体架构

```
┌─────────────────────────────────────────────────────────────────┐
│                         Client (React)                           │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │  ChatPanel  │  │ StepViewer  │  │  Artifacts  │              │
│  │  对话输入   │  │  执行步骤   │  │  产出物     │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ HTTP / SSE
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      API Layer (Elysia)                          │
│  ┌────────┐  ┌────────┐  ┌────────┐  ┌────────┐                 │
│  │  Auth  │  │  CORS  │  │  Rate  │  │ Logger │                 │
│  │        │  │        │  │ Limit  │  │        │                 │
│  └────────┘  └────────┘  └────────┘  └────────┘                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                ┌─────────────┴─────────────┐
                ▼                           ▼
      ┌─────────────────┐         ┌─────────────────┐
      │  Chat Service   │         │ Artifact Service│
      │  对话管理       │         │  产出物管理     │
      └─────────────────┘         └─────────────────┘
                │
                ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Agent Execution Engine                       │
│                                                                  │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │   Planner   │  │  Executor   │  │   Memory    │              │
│  │   任务规划  │  │  步骤执行   │  │   上下文    │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
│         │                │                                       │
│         ▼                ▼                                       │
│  ┌─────────────────────────────────────────────────┐            │
│  │              Tool Manager (工具管理器)           │            │
│  ├─────────────────────────────────────────────────┤            │
│  │ • file_read      读取文件                       │            │
│  │ • file_write     写入文件                       │            │
│  │ • code_execute   执行代码 (Python/JS/Shell)     │            │
│  │ • web_search     网络搜索                       │            │
│  │ • web_browse     浏览网页                       │            │
│  │ • image_generate 生成图片                       │            │
│  └─────────────────────────────────────────────────┘            │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
                              │
            ┌─────────────────┼─────────────────┐
            ▼                 ▼                 ▼
     ┌───────────┐     ┌───────────┐     ┌───────────┐
     │  Claude   │     │ PostgreSQL│     │   Redis   │
     │   API     │     │           │     │           │
     └───────────┘     └───────────┘     └───────────┘
                              │
                       ┌──────┴──────┐
                       ▼             ▼
                 ┌──────────┐  ┌──────────┐
                 │   S3     │  │ Sandbox  │
                 │ 文件存储 │  │ 代码执行 │
                 └──────────┘  └──────────┘
```

---

## 2. 数据库设计 (PostgreSQL)

### 2.1 核心表结构

```sql
-- ============================================
-- 用户表
-- ============================================
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           VARCHAR(255) UNIQUE NOT NULL,
    password_hash   VARCHAR(255),
    name            VARCHAR(100),
    avatar_url      VARCHAR(500),
    
    -- OAuth
    provider        VARCHAR(50) DEFAULT 'email',
    provider_id     VARCHAR(255),
    
    -- 配额
    credits_balance INT DEFAULT 100,
    credits_used    INT DEFAULT 0,
    
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 会话表 (一个会话 = 一个任务上下文)
-- ============================================
CREATE TABLE sessions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- 会话信息
    title           VARCHAR(200),                   -- 自动生成或用户设置
    
    -- 状态
    status          VARCHAR(20) DEFAULT 'active',   -- active, archived
    
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 消息表
-- ============================================
CREATE TABLE messages (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id      UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    
    -- 消息内容
    role            VARCHAR(20) NOT NULL,           -- user, assistant
    content         TEXT,
    
    -- 附件 (用户上传的文件)
    attachments     JSONB DEFAULT '[]',             -- [{id, name, type, url}]
    
    -- AI 响应统计
    model           VARCHAR(50),
    input_tokens    INT DEFAULT 0,
    output_tokens   INT DEFAULT 0,
    
    -- 状态
    status          VARCHAR(20) DEFAULT 'completed', -- streaming, completed, failed
    
    -- 排序
    sequence        SERIAL,
    
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- Agent 执行记录表
-- ============================================
CREATE TABLE agent_runs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id      UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
    
    -- 执行状态
    status          VARCHAR(20) DEFAULT 'running',  -- running, completed, failed, cancelled
    
    -- 执行步骤 (核心!)
    steps           JSONB DEFAULT '[]',
    /*
    steps 结构:
    [
      {
        "id": "step_1",
        "type": "thinking",           -- thinking, tool_call, tool_result
        "content": "我需要先...",
        "timestamp": "2024-01-01T00:00:00Z"
      },
      {
        "id": "step_2", 
        "type": "tool_call",
        "tool": "file_read",
        "input": {"path": "data.csv"},
        "timestamp": "2024-01-01T00:00:01Z"
      },
      {
        "id": "step_3",
        "type": "tool_result",
        "tool": "file_read",
        "output": "col1,col2\n1,2\n3,4",
        "success": true,
        "duration_ms": 50,
        "timestamp": "2024-01-01T00:00:01Z"
      }
    ]
    */
    
    current_step    INT DEFAULT 0,
    
    -- 统计
    total_tokens    INT DEFAULT 0,
    total_tool_calls INT DEFAULT 0,
    duration_ms     INT,
    
    -- 错误
    error           TEXT,
    
    started_at      TIMESTAMPTZ DEFAULT NOW(),
    completed_at    TIMESTAMPTZ
);

-- ============================================
-- 产出物表 (Agent 生成的文件/结果)
-- ============================================
CREATE TABLE artifacts (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id      UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    message_id      UUID REFERENCES messages(id),   -- 关联的消息
    
    -- 产出物信息
    name            VARCHAR(255) NOT NULL,          -- 文件名
    type            VARCHAR(50) NOT NULL,           -- file, image, code, chart, etc.
    mime_type       VARCHAR(100),
    
    -- 内容
    content         TEXT,                           -- 文本内容 (代码、markdown等)
    url             VARCHAR(500),                   -- 文件 URL (图片、大文件等)
    
    -- 元数据
    metadata        JSONB DEFAULT '{}',             -- {language, size, dimensions, etc.}
    
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 索引
-- ============================================
CREATE INDEX idx_sessions_user ON sessions(user_id, updated_at DESC);
CREATE INDEX idx_messages_session ON messages(session_id, sequence);
CREATE INDEX idx_agent_runs_message ON agent_runs(message_id);
CREATE INDEX idx_artifacts_session ON artifacts(session_id, created_at DESC);
CREATE INDEX idx_artifacts_message ON artifacts(message_id);
```

### 2.2 ER 关系图

```
┌──────────────┐
│    users     │
└──────┬───────┘
       │ 1:N
       ▼
┌──────────────┐
│   sessions   │
└──────┬───────┘
       │ 1:N
       ├─────────────────┐
       ▼                 ▼
┌──────────────┐  ┌──────────────┐
│   messages   │  │  artifacts   │
└──────┬───────┘  └──────────────┘
       │ 1:1
       ▼
┌──────────────┐
│  agent_runs  │
└──────────────┘
```

---

## 3. API 设计

### 3.1 端点总览

| Method | Endpoint | 描述 |
|--------|----------|------|
| **认证** | | |
| POST | `/api/auth/register` | 注册 |
| POST | `/api/auth/login` | 登录 |
| POST | `/api/auth/logout` | 登出 |
| GET | `/api/auth/me` | 获取当前用户 |
| **会话** | | |
| GET | `/api/sessions` | 获取会话列表 |
| POST | `/api/sessions` | 创建会话 |
| GET | `/api/sessions/:id` | 获取会话详情 |
| PATCH | `/api/sessions/:id` | 更新会话 |
| DELETE | `/api/sessions/:id` | 删除会话 |
| **消息** | | |
| GET | `/api/sessions/:id/messages` | 获取消息列表 |
| POST | `/api/sessions/:id/messages` | 发送消息 (触发 Agent) |
| POST | `/api/sessions/:id/messages/:msgId/cancel` | 取消执行 |
| POST | `/api/sessions/:id/messages/:msgId/retry` | 重试 |
| **SSE 流** | | |
| GET | `/api/sessions/:id/stream` | SSE 实时事件流 |
| **产出物** | | |
| GET | `/api/sessions/:id/artifacts` | 获取产出物列表 |
| GET | `/api/artifacts/:id` | 获取产出物详情 |
| GET | `/api/artifacts/:id/download` | 下载产出物 |
| **文件上传** | | |
| POST | `/api/upload` | 上传文件 |

### 3.2 核心 API 详细设计

#### POST /api/sessions/:id/messages - 发送消息

```typescript
// Request
interface SendMessageRequest {
  content: string;
  attachments?: string[];         // 上传后的文件 ID 列表
}

// Response
interface SendMessageResponse {
  messageId: string;
  runId: string;                  // Agent 执行 ID
}

// 实际响应通过 SSE 流式返回
```

#### GET /api/sessions/:id/stream - SSE 事件流

```typescript
// SSE 事件类型
type SSEEvent = 
  | { event: 'connected', data: { sessionId: string } }
  | { event: 'message_start', data: { messageId: string, runId: string } }
  | { event: 'thinking', data: { runId: string, content: string } }
  | { event: 'tool_start', data: { runId: string, tool: string, input: any } }
  | { event: 'tool_result', data: { runId: string, tool: string, output: any, success: boolean } }
  | { event: 'content_delta', data: { messageId: string, delta: string } }
  | { event: 'artifact_created', data: { artifact: Artifact } }
  | { event: 'message_done', data: { messageId: string } }
  | { event: 'error', data: { code: string, message: string } }
  | { event: 'heartbeat', data: { timestamp: number } }
```

---

## 4. Agent 执行引擎

### 4.1 核心流程

```
用户消息
    │
    ▼
┌─────────────────────────────────────────────────────────────┐
│                    Agent Execution Loop                      │
│                                                              │
│  ┌─────────┐    ┌─────────┐    ┌─────────┐    ┌─────────┐  │
│  │ 1.理解  │───▶│ 2.规划  │───▶│ 3.执行  │───▶│ 4.反思  │  │
│  │ 任务    │    │ 步骤    │    │ 工具    │    │ 结果    │  │
│  └─────────┘    └─────────┘    └─────────┘    └─────────┘  │
│       │                             │              │         │
│       │                             ▼              │         │
│       │                      ┌───────────┐        │         │
│       │                      │ Tool Call │        │         │
│       │                      └───────────┘        │         │
│       │                             │              │         │
│       └─────────────────────────────┴──────────────┘         │
│                          (循环直到任务完成)                   │
│                                                              │
└─────────────────────────────────────────────────────────────┘
    │
    ▼
最终响应 + 产出物
```

### 4.2 执行引擎实现

```typescript
// server/src/engine/agent-executor.ts

export class AgentExecutor {
  private claude: Anthropic;
  private toolManager: ToolManager;
  private sseManager: SSEManager;
  
  async execute(params: ExecuteParams): Promise<void> {
    const { sessionId, messageId, userMessage, context } = params;
    
    // 1. 创建执行记录
    const run = await this.db.agentRuns.create({
      messageId,
      status: 'running',
      steps: [],
    });
    
    // 2. 广播开始事件
    this.sse.broadcast(sessionId, {
      event: 'message_start',
      data: { messageId, runId: run.id },
    });
    
    // 3. 构建消息上下文
    const messages = await this.buildMessages(sessionId, userMessage);
    
    // 4. Agent Loop
    let iteration = 0;
    const maxIterations = 20;
    
    while (iteration < maxIterations) {
      iteration++;
      
      // 4.1 调用 Claude
      const response = await this.callClaude(messages, run.id, sessionId);
      
      // 4.2 检查是否需要工具调用
      if (response.stopReason === 'tool_use') {
        // 执行工具
        const toolResults = await this.executeTools(
          response.toolCalls,
          sessionId,
          run.id
        );
        
        // 将工具结果加入上下文
        messages.push({ role: 'assistant', content: response.content });
        messages.push({ 
          role: 'user', 
          content: toolResults.map(r => ({
            type: 'tool_result',
            tool_use_id: r.toolUseId,
            content: r.result,
          }))
        });
      } else {
        // 任务完成
        break;
      }
    }
    
    // 5. 完成
    await this.db.agentRuns.update(run.id, {
      status: 'completed',
      completedAt: new Date(),
    });
    
    this.sse.broadcast(sessionId, {
      event: 'message_done',
      data: { messageId },
    });
  }
  
  private async callClaude(
    messages: Message[],
    runId: string,
    sessionId: string
  ) {
    const stream = await this.claude.messages.stream({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 8096,
      system: AGENT_SYSTEM_PROMPT,
      messages,
      tools: this.toolManager.getToolDefinitions(),
    });
    
    let content = '';
    let thinkingContent = '';
    const toolCalls: ToolCall[] = [];
    
    for await (const event of stream) {
      if (event.type === 'content_block_delta') {
        if (event.delta.type === 'thinking_delta') {
          // 思考过程
          thinkingContent += event.delta.thinking;
          this.sse.broadcast(sessionId, {
            event: 'thinking',
            data: { runId, content: event.delta.thinking },
          });
        } else if (event.delta.type === 'text_delta') {
          // 文本响应
          content += event.delta.text;
          this.sse.broadcast(sessionId, {
            event: 'content_delta',
            data: { messageId: runId, delta: event.delta.text },
          });
        }
      }
      
      if (event.type === 'content_block_stop') {
        const block = event.content_block;
        if (block.type === 'tool_use') {
          toolCalls.push({
            id: block.id,
            name: block.name,
            input: block.input,
          });
        }
      }
    }
    
    const finalMessage = await stream.finalMessage();
    
    return {
      content,
      toolCalls,
      stopReason: finalMessage.stop_reason,
      usage: finalMessage.usage,
    };
  }
}
```

### 4.3 System Prompt

```typescript
const AGENT_SYSTEM_PROMPT = `你是一个强大的 AI 助手，能够自主完成各种任务。

## 核心能力
你可以通过调用工具来完成任务：
- 读写文件
- 执行代码 (Python, JavaScript, Shell)
- 搜索网络
- 浏览网页
- 生成图片

## 工作方式
1. **理解任务** - 仔细分析用户的需求
2. **制定计划** - 将复杂任务分解为可执行的步骤
3. **执行步骤** - 依次调用工具完成每个步骤
4. **验证结果** - 检查执行结果是否符合预期
5. **迭代优化** - 如有问题，调整方案重新执行

## 重要原则
- 每次只执行一个工具调用，等待结果后再继续
- 遇到错误时，分析原因并尝试其他方法
- 对于复杂任务，先说明你的计划
- 生成的文件会自动保存为产出物，用户可以下载

## 响应格式
- 先简要说明你要做什么
- 然后调用相应的工具
- 最后总结执行结果`;
```

---

## 5. 工具系统

### 5.1 工具定义

```typescript
// server/src/engine/tools/index.ts

export interface Tool {
  name: string;
  description: string;
  inputSchema: JSONSchema;
  execute: (input: any, context: ToolContext) => Promise<ToolResult>;
}

export interface ToolContext {
  sessionId: string;
  userId: string;
  workDir: string;              // 工作目录
  sseManager: SSEManager;
}

export interface ToolResult {
  success: boolean;
  output: any;
  artifact?: {                  // 可选：生成的产出物
    name: string;
    type: string;
    content?: string;
    url?: string;
  };
}
```

### 5.2 内置工具

```typescript
// ============================================
// 文件读取
// ============================================
const fileReadTool: Tool = {
  name: 'file_read',
  description: '读取文件内容',
  inputSchema: {
    type: 'object',
    properties: {
      path: { type: 'string', description: '文件路径' },
    },
    required: ['path'],
  },
  async execute(input, context) {
    const fullPath = path.join(context.workDir, input.path);
    const content = await fs.readFile(fullPath, 'utf-8');
    return { success: true, output: content };
  },
};

// ============================================
// 文件写入
// ============================================
const fileWriteTool: Tool = {
  name: 'file_write',
  description: '创建或更新文件',
  inputSchema: {
    type: 'object',
    properties: {
      path: { type: 'string', description: '文件路径' },
      content: { type: 'string', description: '文件内容' },
    },
    required: ['path', 'content'],
  },
  async execute(input, context) {
    const fullPath = path.join(context.workDir, input.path);
    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, input.content);
    
    // 创建产出物记录
    return { 
      success: true, 
      output: `文件已保存: ${input.path}`,
      artifact: {
        name: path.basename(input.path),
        type: 'file',
        content: input.content,
      },
    };
  },
};

// ============================================
// 代码执行
// ============================================
const codeExecuteTool: Tool = {
  name: 'code_execute',
  description: '执行代码并返回结果',
  inputSchema: {
    type: 'object',
    properties: {
      language: { 
        type: 'string', 
        enum: ['python', 'javascript', 'shell'],
        description: '编程语言' 
      },
      code: { type: 'string', description: '要执行的代码' },
    },
    required: ['language', 'code'],
  },
  async execute(input, context) {
    // 在沙箱中执行代码
    const result = await sandbox.execute({
      language: input.language,
      code: input.code,
      workDir: context.workDir,
      timeout: 30000,
    });
    
    return {
      success: result.exitCode === 0,
      output: result.stdout || result.stderr,
    };
  },
};

// ============================================
// 网络搜索
// ============================================
const webSearchTool: Tool = {
  name: 'web_search',
  description: '搜索网络获取信息',
  inputSchema: {
    type: 'object',
    properties: {
      query: { type: 'string', description: '搜索关键词' },
    },
    required: ['query'],
  },
  async execute(input, context) {
    // 调用搜索 API (如 Serper, Tavily)
    const results = await searchApi.search(input.query);
    return { success: true, output: results };
  },
};

// ============================================
// 网页浏览
// ============================================
const webBrowseTool: Tool = {
  name: 'web_browse',
  description: '访问网页并获取内容',
  inputSchema: {
    type: 'object',
    properties: {
      url: { type: 'string', description: '网页 URL' },
    },
    required: ['url'],
  },
  async execute(input, context) {
    // 获取网页内容 (使用 Firecrawl 或 Puppeteer)
    const content = await webScraper.fetch(input.url);
    return { success: true, output: content };
  },
};

// ============================================
// 图片生成
// ============================================
const imageGenerateTool: Tool = {
  name: 'image_generate',
  description: '根据描述生成图片',
  inputSchema: {
    type: 'object',
    properties: {
      prompt: { type: 'string', description: '图片描述' },
      size: { type: 'string', enum: ['256x256', '512x512', '1024x1024'] },
    },
    required: ['prompt'],
  },
  async execute(input, context) {
    // 调用图片生成 API
    const imageUrl = await imageApi.generate(input.prompt, input.size);
    
    return {
      success: true,
      output: `图片已生成`,
      artifact: {
        name: 'generated_image.png',
        type: 'image',
        url: imageUrl,
      },
    };
  },
};
```

### 5.3 工具管理器

```typescript
// server/src/engine/tool-manager.ts

export class ToolManager {
  private tools = new Map<string, Tool>();
  
  constructor() {
    // 注册内置工具
    this.register(fileReadTool);
    this.register(fileWriteTool);
    this.register(codeExecuteTool);
    this.register(webSearchTool);
    this.register(webBrowseTool);
    this.register(imageGenerateTool);
  }
  
  register(tool: Tool) {
    this.tools.set(tool.name, tool);
  }
  
  getToolDefinitions(): ClaudeToolDefinition[] {
    return Array.from(this.tools.values()).map(tool => ({
      name: tool.name,
      description: tool.description,
      input_schema: tool.inputSchema,
    }));
  }
  
  async execute(
    toolName: string,
    input: any,
    context: ToolContext
  ): Promise<ToolResult> {
    const tool = this.tools.get(toolName);
    
    if (!tool) {
      return { success: false, output: `未知工具: ${toolName}` };
    }
    
    try {
      return await tool.execute(input, context);
    } catch (error) {
      return { 
        success: false, 
        output: `工具执行失败: ${error.message}` 
      };
    }
  }
}
```

---

## 6. SSE 实时通信

### 6.1 SSE 管理器

```typescript
// server/src/services/sse-manager.ts

export class SSEManager {
  private connections = new Map<string, Set<SSEConnection>>();
  
  createStream(sessionId: string, userId: string): Response {
    const stream = new ReadableStream({
      start: (controller) => {
        const connection: SSEConnection = {
          id: crypto.randomUUID(),
          sessionId,
          userId,
          controller,
        };
        
        // 注册连接
        this.addConnection(sessionId, connection);
        
        // 发送连接成功
        this.send(connection, {
          event: 'connected',
          data: { sessionId },
        });
        
        // 心跳
        const heartbeat = setInterval(() => {
          this.send(connection, {
            event: 'heartbeat',
            data: { timestamp: Date.now() },
          });
        }, 30000);
        
        // 清理 (当连接关闭时)
        return () => {
          clearInterval(heartbeat);
          this.removeConnection(sessionId, connection.id);
        };
      },
    });
    
    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  }
  
  broadcast(sessionId: string, event: SSEEvent) {
    const connections = this.connections.get(sessionId);
    if (!connections) return;
    
    for (const conn of connections) {
      this.send(conn, event);
    }
  }
  
  private send(conn: SSEConnection, event: SSEEvent) {
    const data = `event: ${event.event}\ndata: ${JSON.stringify(event.data)}\n\n`;
    conn.controller.enqueue(new TextEncoder().encode(data));
  }
}
```

### 6.2 前端 SSE Hook

```typescript
// src/hooks/useAgentStream.ts

export function useAgentStream(sessionId: string) {
  const [status, setStatus] = useState<'connecting' | 'connected' | 'error'>('connecting');
  const [steps, setSteps] = useState<AgentStep[]>([]);
  const [artifacts, setArtifacts] = useState<Artifact[]>([]);
  
  useEffect(() => {
    const es = new EventSource(`/api/sessions/${sessionId}/stream`);
    
    es.onopen = () => setStatus('connected');
    es.onerror = () => setStatus('error');
    
    // 思考过程
    es.addEventListener('thinking', (e) => {
      const data = JSON.parse(e.data);
      setSteps(prev => [...prev, { type: 'thinking', content: data.content }]);
    });
    
    // 工具调用开始
    es.addEventListener('tool_start', (e) => {
      const data = JSON.parse(e.data);
      setSteps(prev => [...prev, { 
        type: 'tool_call', 
        tool: data.tool, 
        input: data.input 
      }]);
    });
    
    // 工具调用结果
    es.addEventListener('tool_result', (e) => {
      const data = JSON.parse(e.data);
      setSteps(prev => [...prev, { 
        type: 'tool_result', 
        tool: data.tool, 
        output: data.output,
        success: data.success 
      }]);
    });
    
    // 产出物
    es.addEventListener('artifact_created', (e) => {
      const data = JSON.parse(e.data);
      setArtifacts(prev => [...prev, data.artifact]);
    });
    
    return () => es.close();
  }, [sessionId]);
  
  return { status, steps, artifacts };
}
```

---

## 7. 目录结构

```
server/
├── src/
│   ├── index.ts                 # 入口
│   │
│   ├── routes/
│   │   ├── auth.ts              # 认证
│   │   ├── sessions.ts          # 会话
│   │   ├── messages.ts          # 消息
│   │   ├── artifacts.ts         # 产出物
│   │   ├── upload.ts            # 文件上传
│   │   └── index.ts
│   │
│   ├── services/
│   │   ├── auth.service.ts
│   │   ├── session.service.ts
│   │   ├── message.service.ts
│   │   ├── artifact.service.ts
│   │   └── sse-manager.ts
│   │
│   ├── engine/
│   │   ├── agent-executor.ts    # Agent 执行器
│   │   ├── tool-manager.ts      # 工具管理器
│   │   └── tools/               # 内置工具
│   │       ├── file-read.ts
│   │       ├── file-write.ts
│   │       ├── code-execute.ts
│   │       ├── web-search.ts
│   │       ├── web-browse.ts
│   │       └── image-generate.ts
│   │
│   ├── db/
│   │   ├── client.ts
│   │   ├── schema.ts
│   │   └── migrations/
│   │
│   ├── lib/
│   │   ├── sandbox.ts           # 代码沙箱
│   │   ├── s3.ts                # 文件存储
│   │   └── search-api.ts        # 搜索 API
│   │
│   └── types/
│       └── index.ts
│
├── package.json
└── tsconfig.json
```

---

## 8. 技术选型

| 组件 | 技术 | 理由 |
|------|------|------|
| 运行时 | Bun | 高性能、内置 TS |
| 框架 | Elysia | Bun 原生、类型安全 |
| 数据库 | PostgreSQL | JSONB 存储步骤 |
| 缓存 | Redis | SSE 连接状态 |
| AI | Claude claude-sonnet-4-20250514 | 工具调用、长上下文 |
| 代码沙箱 | Docker / E2B | 安全执行代码 |
| 文件存储 | S3 / R2 | 产出物存储 |
| 搜索 | Tavily / Serper | 网络搜索 API |

---

## 9. 实施计划

### Phase 1: 基础框架 (1 周)
- [ ] 项目初始化
- [ ] 数据库 Schema
- [ ] 认证系统
- [ ] 会话/消息 CRUD

### Phase 2: Agent 核心 (2 周)
- [ ] Agent 执行引擎
- [ ] 工具系统框架
- [ ] SSE 实时推送
- [ ] 基础工具: file_read, file_write

### Phase 3: 工具扩展 (1 周)
- [ ] 代码执行沙箱
- [ ] 网络搜索
- [ ] 网页浏览

### Phase 4: 完善功能 (1 周)
- [ ] 产出物管理
- [ ] 文件上传
- [ ] 图片生成
- [ ] 错误处理优化

### Phase 5: 优化上线 (1 周)
- [ ] 性能优化
- [ ] 日志监控
- [ ] 部署上线
