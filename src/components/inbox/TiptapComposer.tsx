"use client";

import { useEffect, useRef } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Italic, List, RotateCcw } from "lucide-react";

export function TiptapComposer({
  draftId,
  initialHtml,
  onChange,
}: {
  draftId: string;
  initialHtml: string;
  onChange: (html: string, text: string) => void;
}) {
  const lastDraftIdRef = useRef<string>(draftId);
  const lastAppliedPropHtmlRef = useRef<string>(initialHtml);
  const lastUserHtmlRef = useRef<string>(initialHtml);

  const editor = useEditor({
    extensions: [StarterKit],
    content: initialHtml,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class:
          "ns-email-typography min-h-[260px] w-full focus:outline-none text-[#14171c] dark:text-[#f5f5f5]",
      },
    },
    onUpdate: ({ editor: ed }) => {
      const html = ed.getHTML();
      lastUserHtmlRef.current = html;
      onChange(html, ed.getText({ blockSeparator: "\n\n" }));
    },
  });

  useEffect(() => {
    if (!editor) return;
    const draftSwitched = lastDraftIdRef.current !== draftId;
    const propChangedExternally =
      initialHtml !== lastAppliedPropHtmlRef.current &&
      initialHtml !== lastUserHtmlRef.current;

    if (draftSwitched || propChangedExternally) {
      lastDraftIdRef.current = draftId;
      lastAppliedPropHtmlRef.current = initialHtml;
      editor.commands.setContent(initialHtml || "<p></p>", { emitUpdate: false });
      lastUserHtmlRef.current = editor.getHTML();
    }
  }, [editor, draftId, initialHtml]);

  if (!editor) {
    return (
      <div className="ns-email-typography min-h-[260px] rounded-[10px] border border-[#e6e9ee] bg-white p-4 text-[#5f6672] dark:border-[#2a2a2a] dark:bg-[#111111]">
        Loading Aptos 12pt composer...
      </div>
    );
  }

  return (
    <div className="rounded-[12px] border border-[#e6e9ee] bg-white dark:border-[#2a2a2a] dark:bg-[#111111] overflow-hidden">
      <div className="flex items-center justify-between border-b border-[#e6e9ee] bg-[#f3f5f8]/70 px-3 py-2 dark:border-[#2a2a2a] dark:bg-[#1b1f2a]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={`rounded p-1.5 text-[#5f6672] hover:bg-white hover:text-[#14171c] dark:hover:bg-[#111111] cursor-pointer ${
              editor.isActive("bold") ? "bg-white text-[#0032ff] dark:bg-[#111111] dark:text-[#9db1ff]" : ""
            }`}
            title="Bold"
          >
            <Bold className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={`rounded p-1.5 text-[#5f6672] hover:bg-white hover:text-[#14171c] dark:hover:bg-[#111111] cursor-pointer ${
              editor.isActive("italic") ? "bg-white text-[#0032ff] dark:bg-[#111111] dark:text-[#9db1ff]" : ""
            }`}
            title="Italic"
          >
            <Italic className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={`rounded p-1.5 text-[#5f6672] hover:bg-white hover:text-[#14171c] dark:hover:bg-[#111111] cursor-pointer ${
              editor.isActive("bulletList") ? "bg-white text-[#0032ff] dark:bg-[#111111] dark:text-[#9db1ff]" : ""
            }`}
            title="Bullet List"
          >
            <List className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().undo().run()}
            className="rounded p-1.5 text-[#5f6672] hover:bg-white hover:text-[#14171c] dark:hover:bg-[#111111] cursor-pointer"
            title="Undo"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>

        <span className="font-mono text-[11px] font-medium text-[#5f6672] dark:text-[#a8a8a8]">
          Aptos · 12pt · WYSIWYG
        </span>
      </div>

      <div className="p-4">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
