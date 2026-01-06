import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";

interface CodePreviewProps {
  code: string;
}

export function CodePreview({ code }: CodePreviewProps) {
  const copyToClipboard = () => {
    navigator.clipboard.writeText(code);
  };

  return (
    <div className="h-full flex flex-col bg-[#282c34] rounded-lg overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 bg-[#21252b] border-b border-gray-700">
        <span className="text-gray-400 text-sm font-mono">JSX</span>
        <button
          onClick={copyToClipboard}
          className="text-gray-400 hover:text-white text-sm transition-colors px-3 py-1 rounded hover:bg-gray-700"
        >
          复制代码
        </button>
      </div>
      <div className="flex-1 overflow-auto">
        <SyntaxHighlighter
          language="jsx"
          style={oneDark}
          customStyle={{
            margin: 0,
            padding: "1rem",
            background: "transparent",
            fontSize: "13px",
            height: "100%",
          }}
          showLineNumbers
        >
          {code}
        </SyntaxHighlighter>
      </div>
    </div>
  );
}
