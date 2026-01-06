import { useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { ChatGreeting } from "@/components/ChatGreeting";
import { ClaudeChatInput } from "@/components/ClaudeChatInput";
import { useChat, type Message } from "@/hooks/useChat";
import { PanelLeft, HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";

// Sample chat history data
const sampleChatHistory = [
  { id: "1", title: "Claude code sandbox vs tool_use..." },
  { id: "2", title: "Daytona SDK quick start guide" },
  { id: "3", title: "Claude agent SDK的setting sourc..." },
  { id: "4", title: "Analyzing Name and Birthdate for ..." },
  { id: "5", title: "Computer Assistance and Guidance" },
  { id: "6", title: "Building a Next.js Page with Zusta..." },
  { id: "7", title: "Inquiring About Claude 3.5 Sonnet..." },
];

export function App() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedModel, setSelectedModel] = useState("sonnet-4");
  const { messages, isLoading, sendMessage, clearMessages } = useChat();

  const handleNewChat = () => {
    clearMessages();
  };

  const handleSelectChat = (id: string) => {
    console.log("Selected chat:", id);
  };

  const handleSendMessage = (message: string) => {
    sendMessage(message);
  };

  const isEmptyState = messages.length === 0;

  return (
    <div className="flex h-screen bg-[#f5f2ef]">
      {/* Sidebar */}
      <Sidebar
        username="albertm"
        plan="Free plan"
        chatHistory={sampleChatHistory}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        isCollapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      {/* Main content */}
      <main className="flex flex-1 flex-col">
        {/* Header */}
        <header className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            {sidebarCollapsed && (
              <button
                onClick={() => setSidebarCollapsed(false)}
                className="rounded-lg p-2 text-[#8b8579] hover:bg-[#ebe6e1] hover:text-[#1a1915]"
              >
                <PanelLeft className="size-5" />
              </button>
            )}
          </div>

          {/* Plan badge */}
          <div className="flex items-center gap-2">
            <div className="rounded-full border border-[#e5e0db] bg-white px-3 py-1.5 text-sm text-[#8b8579]">
              Free plan · <span className="text-[#1a1915] hover:underline cursor-pointer">Upgrade</span>
            </div>
          </div>

          {/* Help button */}
          <button className="rounded-lg p-2 text-[#8b8579] hover:bg-[#ebe6e1] hover:text-[#1a1915]">
            <HelpCircle className="size-5" />
          </button>
        </header>

        {/* Chat area */}
        <div className="flex flex-1 flex-col overflow-hidden">
          {isEmptyState ? (
            /* Empty state with greeting */
            <div className="flex flex-1 flex-col items-center justify-center gap-8 px-4">
              <ChatGreeting username="albertm" />
              <ClaudeChatInput
                onSend={handleSendMessage}
                isLoading={isLoading}
                selectedModel={selectedModel}
                onModelChange={setSelectedModel}
              />
            </div>
          ) : (
            /* Chat messages */
            <div className="flex flex-1 flex-col">
              <div className="flex-1 overflow-y-auto px-4 py-6">
                <div className="mx-auto max-w-2xl space-y-6">
                  {messages.map((message) => (
                    <MessageBubble key={message.id} message={message} />
                  ))}
                  {isLoading && messages[messages.length - 1]?.role === "assistant" &&
                   messages[messages.length - 1]?.content === "" && (
                    <div className="flex items-center gap-2 text-[#8b8579]">
                      <div className="size-2 animate-pulse rounded-full bg-[#da7756]" />
                      <span className="text-sm">Claude is thinking...</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Input at bottom */}
              <div className="border-t border-[#e8e3de] bg-[#f9f7f5]/50 px-4 py-4">
                <div className="mx-auto max-w-2xl">
                  <ClaudeChatInput
                    onSend={handleSendMessage}
                    isLoading={isLoading}
                    selectedModel={selectedModel}
                    onModelChange={setSelectedModel}
                    placeholder="Reply to Claude..."
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";

  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-4 py-3",
          isUser
            ? "bg-[#da7756] text-white"
            : "bg-white border border-[#e5e0db] text-[#1a1915]"
        )}
      >
        <p className="whitespace-pre-wrap text-sm leading-relaxed">
          {message.content}
        </p>
      </div>
    </div>
  );
}

export default App;