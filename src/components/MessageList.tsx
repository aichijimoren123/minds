import type { Message } from "../hooks/useChat";

interface MessageListProps {
  messages: Message[];
}

export function MessageList({ messages }: MessageListProps) {
  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-400">
        <div className="text-center">
          <div className="text-6xl mb-4">✨</div>
          <h2 className="text-xl font-medium text-gray-600 mb-2">AI 组件生成器</h2>
          <p className="text-gray-400">描述你想要的 React 组件，AI 会为你生成代码</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4">
      {messages.map((message) => (
        <div
          key={message.id}
          className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
        >
          <div
            className={`max-w-[80%] rounded-2xl px-4 py-3 ${
              message.role === "user"
                ? "bg-blue-500 text-white"
                : "bg-gray-100 text-gray-800"
            }`}
          >
            <div className="whitespace-pre-wrap break-words text-sm">
              {message.content || (
                <span className="text-gray-400 animate-pulse">思考中...</span>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
