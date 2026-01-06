import { useMemo } from "react";

interface LivePreviewProps {
  code: string;
}

export function LivePreview({ code }: LivePreviewProps) {
  const iframeContent = useMemo(() => {
    if (!code) return "";

    // 转换代码为可执行的 HTML
    // 移除 export default 并提取组件名
    let processedCode = code
      .replace(/export\s+default\s+/, "")
      .replace(/import\s+.*?from\s+['"].*?['"];?\n?/g, "");

    // 提取组件名
    const componentMatch = processedCode.match(/function\s+(\w+)/);
    const componentName = componentMatch ? componentMatch[1] : "Component";

    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <script src="https://unpkg.com/react@18/umd/react.development.js"></script>
  <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { min-height: 100vh; }
    #root { min-height: 100vh; }
  </style>
</head>
<body>
  <div id="root"></div>
  <script type="text/babel">
    ${processedCode}

    const root = ReactDOM.createRoot(document.getElementById('root'));
    root.render(React.createElement(${componentName}));
  </script>
</body>
</html>`;
  }, [code]);

  if (!code) {
    return (
      <div className="h-full flex items-center justify-center bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
        <div className="text-center text-gray-400">
          <div className="text-4xl mb-2">🖼️</div>
          <p>预览区域</p>
          <p className="text-sm">生成代码后将在这里显示预览</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full rounded-lg overflow-hidden border border-gray-200 bg-white">
      <iframe
        srcDoc={iframeContent}
        className="w-full h-full"
        title="Live Preview"
        sandbox="allow-scripts"
      />
    </div>
  );
}
