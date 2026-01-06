import { useMemo } from "react";

interface ChatGreetingProps {
  username?: string;
}

export function ChatGreeting({ username = "there" }: ChatGreetingProps) {
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  }, []);

  return (
    <div className="flex flex-col items-center justify-center gap-6">
      <h1 className="flex items-center gap-3 text-4xl font-light tracking-tight text-[#1a1915]">
        <ClaudeIcon className="size-10" />
        <span>
          {greeting}, {username}
        </span>
      </h1>
    </div>
  );
}

function ClaudeIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* 8-pointed star/sparkle shape */}
      <path
        d="M12 2C12 2 12 8.5 12 12C12 8.5 18.5 12 22 12C18.5 12 12 12 12 12C12 12 12 18.5 12 22C12 18.5 12 12 12 12C12 12 5.5 12 2 12C5.5 12 12 12 12 12C12 12 12 5.5 12 2Z"
        fill="#da7756"
      />
      <path
        d="M12 2L12 22M2 12L22 12M4.93 4.93L19.07 19.07M19.07 4.93L4.93 19.07"
        stroke="#da7756"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
