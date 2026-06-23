import { useState } from 'react';
import Editor from '@monaco-editor/react';

interface CodeEditorProps {
  htmlTemplate: string;
  cssTemplate: string;
  onHtmlChange: (value: string) => void;
  onCssChange: (value: string) => void;
}

export function CodeEditor({
  htmlTemplate,
  cssTemplate,
  onHtmlChange,
  onCssChange,
}: CodeEditorProps) {
  const [tab, setTab] = useState<'html' | 'css'>('html');

  return (
    <div className="flex flex-1 flex-col min-h-0 overflow-hidden">
      <div className="flex shrink-0 border-b border-[#313244] bg-[#181825]">
        <button
          onClick={() => setTab('html')}
          className={`px-4 py-1.5 text-[12px] font-medium transition-colors ${
            tab === 'html'
              ? 'border-b-2 border-[#6C5CE7] text-[#CDD6F4]'
              : 'text-[#6C7086] hover:text-[#CDD6F4]'
          }`}
        >
          HTML (Handlebars)
        </button>
        <button
          onClick={() => setTab('css')}
          className={`px-4 py-1.5 text-[12px] font-medium transition-colors ${
            tab === 'css'
              ? 'border-b-2 border-[#6C5CE7] text-[#CDD6F4]'
              : 'text-[#6C7086] hover:text-[#CDD6F4]'
          }`}
        >
          CSS
        </button>
      </div>
      <div className="flex-1 min-h-0">
        {tab === 'html' ? (
          <Editor
            language="handlebars"
            value={htmlTemplate}
            onChange={(v) => onHtmlChange(v ?? '')}
            theme="vs-dark"
            options={{ minimap: { enabled: false }, fontSize: 13, wordWrap: 'on' }}
          />
        ) : (
          <Editor
            language="css"
            value={cssTemplate}
            onChange={(v) => onCssChange(v ?? '')}
            theme="vs-dark"
            options={{ minimap: { enabled: false }, fontSize: 13, wordWrap: 'on' }}
          />
        )}
      </div>
    </div>
  );
}
