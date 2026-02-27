import React, { useEffect, useRef, useState } from 'react';
import { Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight, Type, List, ListOrdered, ChevronDown } from 'lucide-react';

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export default function RichTextEditor({ value, onChange, className = '' }: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [isFocused, setIsFocused] = useState(false);
  const [showFontMenu, setShowFontMenu] = useState(false);

  // Sync external value changes to editor content
  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value && !isFocused) {
      editorRef.current.innerHTML = value;
    }
  }, [value, isFocused]);

  const execCommand = (command: string, value: string | undefined = undefined) => {
    document.execCommand(command, false, value);
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
      editorRef.current.focus();
    }
  };

  const handleInput = () => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const ToolbarButton = ({ icon: Icon, command, arg, title }: { icon: any, command: string, arg?: string, title: string }) => (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        execCommand(command, arg);
      }}
      className="p-1.5 text-zinc-600 hover:text-indigo-600 hover:bg-zinc-100 rounded transition-colors"
      title={title}
    >
      <Icon className="w-4 h-4" />
    </button>
  );

  const fonts = [
    { name: 'Default', value: 'inherit' },
    { name: 'Arial', value: 'Arial' },
    { name: 'Courier New', value: 'Courier New' },
    { name: 'Georgia', value: 'Georgia' },
    { name: 'Times New Roman', value: 'Times New Roman' },
    { name: 'Verdana', value: 'Verdana' },
  ];

  return (
    <div className={`border border-zinc-300 rounded-md overflow-hidden bg-white ${className} focus-within:ring-1 focus-within:ring-indigo-500 focus-within:border-indigo-500`}>
      <div className="flex items-center gap-1 p-2 border-b border-zinc-200 bg-zinc-50 flex-wrap">
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowFontMenu(!showFontMenu)}
            className="flex items-center gap-1 p-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 rounded border border-transparent hover:border-zinc-200"
            title="Font Family"
          >
            <Type className="w-4 h-4" />
            <ChevronDown className="w-3 h-3" />
          </button>
          {showFontMenu && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowFontMenu(false)} />
              <div className="absolute top-full left-0 mt-1 w-32 bg-white rounded-md shadow-lg border border-zinc-200 py-1 z-20">
                {fonts.map((font) => (
                  <button
                    key={font.name}
                    type="button"
                    onClick={() => {
                      execCommand('fontName', font.value);
                      setShowFontMenu(false);
                    }}
                    className="block w-full text-left px-3 py-1.5 text-sm text-zinc-700 hover:bg-zinc-50"
                    style={{ fontFamily: font.value }}
                  >
                    {font.name}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        <div className="w-px h-4 bg-zinc-300 mx-1" />
        <ToolbarButton icon={Bold} command="bold" title="Bold" />
        <ToolbarButton icon={Italic} command="italic" title="Italic" />
        <ToolbarButton icon={Underline} command="underline" title="Underline" />
        <div className="w-px h-4 bg-zinc-300 mx-1" />
        <ToolbarButton icon={AlignLeft} command="justifyLeft" title="Align Left" />
        <ToolbarButton icon={AlignCenter} command="justifyCenter" title="Align Center" />
        <ToolbarButton icon={AlignRight} command="justifyRight" title="Align Right" />
        <div className="w-px h-4 bg-zinc-300 mx-1" />
        <ToolbarButton icon={List} command="insertUnorderedList" title="Bullet List" />
        <ToolbarButton icon={ListOrdered} command="insertOrderedList" title="Numbered List" />
      </div>
      <div
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        className="p-3 min-h-[200px] outline-none prose prose-sm max-w-none"
        dangerouslySetInnerHTML={{ __html: value }}
      />
    </div>
  );
}
