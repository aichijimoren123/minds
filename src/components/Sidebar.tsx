import { cn } from "@/lib/utils";
import {
  MessageSquare,
  FolderOpen,
  Puzzle,
  Code,
  Plus,
  PanelLeftClose,
  ChevronDown,
} from "lucide-react";

interface ChatHistoryItem {
  id: string;
  title: string;
}

interface SidebarProps {
  username?: string;
  plan?: string;
  chatHistory?: ChatHistoryItem[];
  onNewChat?: () => void;
  onSelectChat?: (id: string) => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

const navItems = [
  { icon: Plus, label: "New chat", action: "new-chat" },
  { icon: MessageSquare, label: "Chats", action: "chats" },
  { icon: FolderOpen, label: "Projects", action: "projects" },
  { icon: Puzzle, label: "Artifacts", action: "artifacts" },
  { icon: Code, label: "Code", action: "code" },
];

export function Sidebar({
  username = "User",
  plan = "Free plan",
  chatHistory = [],
  onNewChat,
  onSelectChat,
  isCollapsed = false,
  onToggleCollapse,
}: SidebarProps) {
  return (
    <aside
      className={cn(
        "flex h-screen flex-col border-r border-[#e8e3de] bg-[#f9f7f5] transition-all duration-300",
        isCollapsed ? "w-0 overflow-hidden" : "w-64"
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4">
        <h1 className="text-lg font-semibold text-[#1a1915]">Claude</h1>
        <button
          onClick={onToggleCollapse}
          className="rounded-md p-1.5 text-[#8b8579] hover:bg-[#ebe6e1] hover:text-[#1a1915]"
        >
          <PanelLeftClose className="size-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex flex-col gap-0.5 px-2">
        {navItems.map((item) => (
          <button
            key={item.action}
            onClick={item.action === "new-chat" ? onNewChat : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-[#5d5a54] transition-colors hover:bg-[#ebe6e1] hover:text-[#1a1915]",
              item.action === "new-chat" && "text-[#1a1915]"
            )}
          >
            {item.action === "new-chat" ? (
              <span className="flex size-4 items-center justify-center rounded-full bg-[#da7756]">
                <Plus className="size-3 text-white" />
              </span>
            ) : (
              <item.icon className="size-4" />
            )}
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      {/* Chat History */}
      {chatHistory.length > 0 && (
        <div className="mt-4 flex flex-1 flex-col overflow-hidden px-2">
          <h2 className="px-3 py-2 text-xs font-medium text-[#8b8579]">
            Recents
          </h2>
          <div className="flex-1 overflow-y-auto">
            {chatHistory.map((chat) => (
              <button
                key={chat.id}
                onClick={() => onSelectChat?.(chat.id)}
                className="w-full truncate rounded-lg px-3 py-2 text-left text-sm text-[#5d5a54] transition-colors hover:bg-[#ebe6e1] hover:text-[#1a1915]"
              >
                {chat.title}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* User Profile */}
      <div className="mt-auto border-t border-[#e8e3de] p-3">
        <button className="flex w-full items-center gap-3 rounded-lg px-2 py-2 hover:bg-[#ebe6e1]">
          <div className="flex size-8 items-center justify-center rounded-full bg-[#ebe6e1] text-sm font-medium text-[#1a1915]">
            {username.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 text-left">
            <p className="text-sm font-medium text-[#1a1915]">
              {username}
            </p>
            <p className="text-xs text-[#8b8579]">{plan}</p>
          </div>
          <ChevronDown className="size-4 text-[#8b8579]" />
        </button>
      </div>
    </aside>
  );
}
