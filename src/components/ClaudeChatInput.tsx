import { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Plus, Clock, ChevronDown, ArrowUp, ChevronRight } from "lucide-react";

interface Model {
  id: string;
  name: string;
}

interface ClaudeChatInputProps {
  onSend?: (message: string) => void;
  isLoading?: boolean;
  models?: Model[];
  selectedModel?: string;
  onModelChange?: (modelId: string) => void;
  placeholder?: string;
}

const defaultModels: Model[] = [
  { id: "sonnet-4", name: "Sonnet 4" },
  { id: "sonnet-3.5", name: "Sonnet 3.5" },
  { id: "opus-4", name: "Opus 4" },
  { id: "haiku-3.5", name: "Haiku 3.5" },
];

export function ClaudeChatInput({
  onSend,
  isLoading = false,
  models = defaultModels,
  selectedModel = "sonnet-4",
  onModelChange,
  placeholder = "How can I help you today?",
}: ClaudeChatInputProps) {
  const [input, setInput] = useState("");
  const [showModelSelector, setShowModelSelector] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const modelSelectorRef = useRef<HTMLDivElement>(null);

  const currentModel = models.find((m) => m.id === selectedModel) || models[0];

  const handleSubmit = () => {
    if (!input.trim() || isLoading) return;
    onSend?.(input.trim());
    setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    // Auto-resize textarea
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  };

  // Close model selector when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        modelSelectorRef.current &&
        !modelSelectorRef.current.contains(e.target as Node)
      ) {
        setShowModelSelector(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="w-full max-w-2xl font-sans">
      <div className="rounded-2xl border border-[#e8e4df]/80 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
        {/* Textarea */}
        <div className="px-4 pt-4">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={handleTextareaChange}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={isLoading}
            rows={1}
            className="w-full resize-none border-0 bg-transparent font-sans text-[15px] font-normal text-[#1a1915] outline-none placeholder:text-[#9b958c] focus:ring-0 disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>

        {/* Bottom toolbar */}
        <div className="flex items-center justify-between px-3 pb-3 pt-2">
          {/* Left side - action buttons */}
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              className="rounded-lg p-2 text-[#9b958c] transition-colors hover:bg-[#f7f5f3] hover:text-[#5d5a54]"
            >
              <Plus size={18} strokeWidth={1} />
            </button>
            <button
              type="button"
              className="rounded-lg p-2 text-[#9b958c] transition-colors hover:bg-[#f7f5f3] hover:text-[#5d5a54]"
            >
              <Clock size={18} strokeWidth={1} />
            </button>
          </div>

          {/* Right side - model selector and submit */}
          <div className="flex items-center gap-2">
            {/* Model selector */}
            <div className="relative" ref={modelSelectorRef}>
              <button
                type="button"
                onClick={() => setShowModelSelector(!showModelSelector)}
                className="flex items-center gap-1 rounded-lg px-2 py-1.5 font-sans text-[13px] font-normal text-[#6b6660] transition-colors hover:bg-[#f7f5f3] hover:text-[#1a1915]"
              >
                <span>{currentModel?.name}</span>
                <ChevronDown size={14} strokeWidth={1} />
              </button>

              {/* Model dropdown */}
              {showModelSelector && (
                <div className="absolute bottom-full right-0 mb-2 w-44 rounded-xl border border-[#e8e4df]/80 bg-white p-1 shadow-lg">
                  {models.map((model) => (
                    <button
                      key={model.id}
                      onClick={() => {
                        onModelChange?.(model.id);
                        setShowModelSelector(false);
                      }}
                      className={cn(
                        "w-full rounded-lg px-3 py-2 text-left font-sans text-[13px] font-normal transition-colors hover:bg-[#f7f5f3]",
                        model.id === selectedModel
                          ? "bg-[#f7f5f3] text-[#1a1915]"
                          : "text-[#1a1915]/80"
                      )}
                    >
                      {model.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Submit button */}
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!input.trim() || isLoading}
              className={cn(
                "flex size-7 items-center justify-center rounded-lg transition-all",
                input.trim() && !isLoading
                  ? "bg-[#da7756] text-white hover:bg-[#c5684a]"
                  : "bg-[#ebe7e3] text-[#a8a29c]"
              )}
            >
              <ArrowUp size={16} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </div>

      {/* Upgrade hint */}
      <div className="mt-3 flex items-center justify-center gap-2">
        <span className="font-sans text-[13px] font-normal text-[#9b958c]">
          Upgrade to connect your tools to Claude
        </span>
        <div className="flex items-center gap-1">
          <div className="size-2.5 rounded-sm bg-[#9ca3af]" />
          <div className="size-2.5 rounded-sm bg-[#60a5fa]" />
          <div className="size-2.5 rounded-sm bg-[#fbbf24]" />
          <ChevronRight size={14} strokeWidth={1} className="text-[#9b958c]" />
        </div>
      </div>
    </div>
  );
}

