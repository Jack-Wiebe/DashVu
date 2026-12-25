"use client";

import { useCallback, useEffect, useRef, useState, type FocusEvent, type ReactNode } from "react";
import { EditorContent, useEditor, type Editor, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { useSortable } from "@dnd-kit/sortable";
import {
  Bold,
  ChevronDown,
  ChevronUp,
  Code,
  Code2,
  GripVertical,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link as LinkIcon,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Strikethrough,
  Trash2,
  Underline,
  Undo2,
} from "lucide-react";
import {
  buildNoteSectionPayload,
  docToText,
  filterSlashCommands,
  slashQueryFromBlockText,
  textToDoc,
  type NoteDoc,
} from "@dashvu/core";

import { cn, menuSurfaceClass } from "@/lib/utils";

import SendToMenu from "../SendToMenu";

export interface SectionData {
  id: string;
  pageId: string;
  content: Record<string, unknown> | null;
  text: string;
  source: string | null;
  url: string | null;
}

interface SectionEditorProps {
  section: SectionData;
  pageName: string;
  groupId: string;
  autoFocus?: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onSave: (id: string, payload: { content: NoteDoc; text: string }) => void;
  onRemove: (id: string) => void;
  onMoveUp: (id: string) => void;
  onMoveDown: (id: string) => void;
}

interface SlashCommand {
  id: string;
  label: string;
  keywords: readonly string[];
  run: (editor: Editor) => void;
}

const SLASH_COMMANDS: SlashCommand[] = [
  {
    id: "heading-1",
    label: "Heading 1",
    keywords: ["title", "h1"],
    run: (editor) => editor.chain().focus().toggleHeading({ level: 1 }).run(),
  },
  {
    id: "heading-2",
    label: "Heading 2",
    keywords: ["subtitle", "h2"],
    run: (editor) => editor.chain().focus().toggleHeading({ level: 2 }).run(),
  },
  {
    id: "heading-3",
    label: "Heading 3",
    keywords: ["h3"],
    run: (editor) => editor.chain().focus().toggleHeading({ level: 3 }).run(),
  },
  {
    id: "bullet-list",
    label: "Bullet list",
    keywords: ["ul", "unordered", "list"],
    run: (editor) => editor.chain().focus().toggleBulletList().run(),
  },
  {
    id: "ordered-list",
    label: "Numbered list",
    keywords: ["ol", "ordered", "todo", "plan"],
    run: (editor) => editor.chain().focus().toggleOrderedList().run(),
  },
  {
    id: "blockquote",
    label: "Blockquote",
    keywords: ["quote", "citation"],
    run: (editor) => editor.chain().focus().toggleBlockquote().run(),
  },
  {
    id: "code-block",
    label: "Code block",
    keywords: ["code", "pre"],
    run: (editor) => editor.chain().focus().toggleCodeBlock().run(),
  },
  {
    id: "divider",
    label: "Divider",
    keywords: ["hr", "rule", "separator"],
    run: (editor) => editor.chain().focus().setHorizontalRule().run(),
  },
];

const EDITOR_CLASS =
  "tiptap min-h-[1.5rem] text-sm leading-relaxed text-foreground outline-none " +
  "[&_p]:my-1 [&_h1]:mt-2 [&_h1]:text-lg [&_h1]:font-semibold " +
  "[&_h2]:mt-2 [&_h2]:text-base [&_h2]:font-semibold " +
  "[&_h3]:mt-1 [&_h3]:text-sm [&_h3]:font-semibold " +
  "[&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 " +
  "[&_blockquote]:my-1 [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-2 [&_blockquote]:text-muted-foreground " +
  "[&_pre]:my-1 [&_pre]:overflow-x-auto [&_pre]:rounded [&_pre]:bg-muted [&_pre]:p-2 [&_pre]:text-xs " +
  "[&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:text-xs " +
  "[&_hr]:my-2 [&_hr]:border-border [&_a]:text-primary [&_a]:underline";

function ToolButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={cn(
        "rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
        active && "bg-accent text-foreground"
      )}
    >
      {children}
    </button>
  );
}

function asNoteDoc(content: Record<string, unknown> | null, fallbackText: string): NoteDoc {
  if (content && content.type === "doc" && Array.isArray(content.content)) {
    return content as unknown as NoteDoc;
  }
  return textToDoc(fallbackText);
}

const SectionEditor = ({
  section,
  pageName,
  groupId,
  autoFocus,
  canMoveUp,
  canMoveDown,
  onSave,
  onRemove,
  onMoveUp,
  onMoveDown,
}: SectionEditorProps) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: section.id,
  });
  const setWrapperRef = useCallback(
    (node: HTMLDivElement | null) => {
      wrapperRef.current = node;
      setNodeRef(node);
    },
    [setNodeRef]
  );
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSave = useRef<{ content: NoteDoc; text: string } | null>(null);
  const removedRef = useRef(false);
  const onSaveRef = useRef(onSave);
  const onRemoveRef = useRef(onRemove);
  onSaveRef.current = onSave;
  onRemoveRef.current = onRemove;

  const initialDoc = asNoteDoc(section.content, section.text);
  const [draft, setDraft] = useState<{ content: NoteDoc; text: string }>({
    content: initialDoc,
    text: section.text,
  });
  const draftRef = useRef(draft);
  draftRef.current = draft;

  const [slash, setSlash] = useState<{
    query: string;
    index: number;
    top: number;
    left: number;
  } | null>(null);
  const slashRef = useRef<typeof slash>(null);
  const updateSlashState = (next: typeof slash) => {
    slashRef.current = next;
    setSlash(next);
  };
  const editorRef = useRef<Editor | null>(null);
  const [, setSelectionTick] = useState(0);

  const clearPendingTimer = () => {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
  };

  const flushPending = () => {
    const pending = pendingSave.current;
    pendingSave.current = null;
    if (!pending || removedRef.current) return;
    onSaveRef.current(section.id, pending);
  };

  const scheduleSave = (next: { content: NoteDoc; text: string }) => {
    pendingSave.current = next;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveTimer.current = null;
      flushPending();
    }, 600);
  };

  const updateSlash = (editor: Editor) => {
    const { $from } = editor.state.selection;
    if (!$from.parent.isTextblock) {
      updateSlashState(null);
      return;
    }
    const query = slashQueryFromBlockText($from.parent.textContent);
    if (query === null) {
      updateSlashState(null);
      return;
    }
    const commands = filterSlashCommands(SLASH_COMMANDS, query);
    if (commands.length === 0) {
      updateSlashState(null);
      return;
    }
    let top = 24;
    let left = 8;
    try {
      const coords = editor.view.coordsAtPos(editor.state.selection.from);
      const wrapper = wrapperRef.current?.getBoundingClientRect();
      if (wrapper) {
        top = coords.bottom - wrapper.top + 4;
        left = Math.max(4, coords.left - wrapper.left);
      }
    } catch {
      // Fallback position is fine when layout coordinates are unavailable.
    }
    const index = Math.min(slashRef.current?.index ?? 0, commands.length - 1);
    updateSlashState({ query, index, top, left });
  };

  const applySlashCommand = (editor: Editor, command: SlashCommand) => {
    const { selection } = editor.state;
    const start = selection.$from.start();
    if (start <= selection.from) {
      editor.chain().focus().deleteRange({ from: start, to: selection.from }).run();
    }
    updateSlashState(null);
    command.run(editor);
  };

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: { openOnClick: false, autolink: true },
      }),
      Placeholder.configure({
        placeholder: "Write something… Type '/' for blocks",
      }),
    ],
    content: initialDoc as unknown as JSONContent,
    editorProps: {
      attributes: { class: EDITOR_CLASS },
      handleKeyDown: (_view, event) => {
        const state = slashRef.current;
        const currentEditor = editorRef.current;
        if (!state || !currentEditor) return false;
        const commands = filterSlashCommands(SLASH_COMMANDS, state.query);
        if (commands.length === 0) return false;
        if (event.key === "ArrowDown") {
          event.preventDefault();
          updateSlashState({ ...state, index: (state.index + 1) % commands.length });
          return true;
        }
        if (event.key === "ArrowUp") {
          event.preventDefault();
          updateSlashState({
            ...state,
            index: (state.index - 1 + commands.length) % commands.length,
          });
          return true;
        }
        if (event.key === "Enter") {
          event.preventDefault();
          const command = commands[state.index] ?? commands[0];
          if (command) applySlashCommand(currentEditor, command);
          return true;
        }
        if (event.key === "Escape") {
          event.preventDefault();
          updateSlashState(null);
          return true;
        }
        return false;
      },
    },
    onUpdate: ({ editor: instance }) => {
      const content = instance.getJSON() as unknown as NoteDoc;
      const text = docToText(content);
      const next = { content, text };
      setDraft(next);
      scheduleSave(next);
      updateSlash(instance);
    },
    onSelectionUpdate: ({ editor: instance }) => {
      setSelectionTick((tick) => tick + 1);
      updateSlash(instance);
    },
  });

  editorRef.current = editor;

  useEffect(() => {
    if (!editor) return;
    if (autoFocus) editor.commands.focus("end");
  }, [autoFocus, editor]);

  useEffect(
    () => () => {
      clearPendingTimer();
      if (!removedRef.current) flushPending();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [section.id]
  );

  if (!editor) {
    return <div className="min-h-[1.5rem]" />;
  }

  const commands = slash ? filterSlashCommands(SLASH_COMMANDS, slash.query) : [];
  const hasText = draft.text.trim().length > 0;
  const showChrome = focused || shareOpen;

  const handleBlurCapture = (event: FocusEvent<HTMLDivElement>) => {
    const next = event.relatedTarget as Node | null;
    if (next && event.currentTarget.contains(next)) return;
    setFocused(false);
    updateSlashState(null);
    clearPendingTimer();
    const latest = draftRef.current;
    if (!latest.text.trim()) {
      pendingSave.current = null;
      removedRef.current = true;
      onRemoveRef.current(section.id);
      return;
    }
    flushPending();
  };

  const setLink = () => {
    if (editor.isActive("link")) {
      editor.chain().focus().unsetLink().run();
      return;
    }
    const href = window.prompt("Link URL");
    const trimmed = href?.trim();
    if (!trimmed || !/^https?:\/\//i.test(trimmed)) return;
    editor.chain().focus().extendMarkRange("link").setLink({ href: trimmed }).run();
  };

  return (
    <div
      ref={setWrapperRef}
      style={{
        transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
        transition,
      }}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={handleBlurCapture}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) editor.commands.focus();
      }}
      className={cn(
        "group/section relative rounded-md border px-2 py-1.5 transition-colors",
        showChrome ? "border-border" : "border-transparent",
        isDragging && "z-10 opacity-60"
      )}
    >
      {showChrome ? (
        <div className="mb-1 flex items-start gap-1">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-0.5">
            <ToolButton
              label="Bold"
              active={editor.isActive("bold")}
              onClick={() => editor.chain().focus().toggleBold().run()}
            >
              <Bold className="h-3.5 w-3.5" />
            </ToolButton>
            <ToolButton
              label="Italic"
              active={editor.isActive("italic")}
              onClick={() => editor.chain().focus().toggleItalic().run()}
            >
              <Italic className="h-3.5 w-3.5" />
            </ToolButton>
            <ToolButton
              label="Strikethrough"
              active={editor.isActive("strike")}
              onClick={() => editor.chain().focus().toggleStrike().run()}
            >
              <Strikethrough className="h-3.5 w-3.5" />
            </ToolButton>
            <ToolButton
              label="Underline"
              active={editor.isActive("underline")}
              onClick={() => editor.chain().focus().toggleUnderline().run()}
            >
              <Underline className="h-3.5 w-3.5" />
            </ToolButton>
            <ToolButton
              label="Inline code"
              active={editor.isActive("code")}
              onClick={() => editor.chain().focus().toggleCode().run()}
            >
              <Code className="h-3.5 w-3.5" />
            </ToolButton>
            <ToolButton
              label="Heading 1"
              active={editor.isActive("heading", { level: 1 })}
              onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
            >
              <Heading1 className="h-3.5 w-3.5" />
            </ToolButton>
            <ToolButton
              label="Heading 2"
              active={editor.isActive("heading", { level: 2 })}
              onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            >
              <Heading2 className="h-3.5 w-3.5" />
            </ToolButton>
            <ToolButton
              label="Heading 3"
              active={editor.isActive("heading", { level: 3 })}
              onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            >
              <Heading3 className="h-3.5 w-3.5" />
            </ToolButton>
            <ToolButton
              label="Bullet list"
              active={editor.isActive("bulletList")}
              onClick={() => editor.chain().focus().toggleBulletList().run()}
            >
              <List className="h-3.5 w-3.5" />
            </ToolButton>
            <ToolButton
              label="Numbered list"
              active={editor.isActive("orderedList")}
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
            >
              <ListOrdered className="h-3.5 w-3.5" />
            </ToolButton>
            <ToolButton
              label="Blockquote"
              active={editor.isActive("blockquote")}
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
            >
              <Quote className="h-3.5 w-3.5" />
            </ToolButton>
            <ToolButton
              label="Code block"
              active={editor.isActive("codeBlock")}
              onClick={() => editor.chain().focus().toggleCodeBlock().run()}
            >
              <Code2 className="h-3.5 w-3.5" />
            </ToolButton>
            <ToolButton
              label="Divider"
              onClick={() => editor.chain().focus().setHorizontalRule().run()}
            >
              <Minus className="h-3.5 w-3.5" />
            </ToolButton>
            <ToolButton label="Link" active={editor.isActive("link")} onClick={setLink}>
              <LinkIcon className="h-3.5 w-3.5" />
            </ToolButton>
            <ToolButton label="Undo" onClick={() => editor.chain().focus().undo().run()}>
              <Undo2 className="h-3.5 w-3.5" />
            </ToolButton>
            <ToolButton label="Redo" onClick={() => editor.chain().focus().redo().run()}>
              <Redo2 className="h-3.5 w-3.5" />
            </ToolButton>
          </div>

          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              aria-label="Drag section"
              title="Drag section"
              className="cursor-grab touch-none rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground active:cursor-grabbing"
              {...attributes}
              {...listeners}
            >
              <GripVertical className="h-3.5 w-3.5" />
            </button>
            {hasText ? (
              <SendToMenu
                payload={buildNoteSectionPayload({
                  pageName,
                  content: draft.content,
                  text: draft.text,
                })}
                sourceGroupId={groupId}
                onOpenChange={setShareOpen}
              />
            ) : null}
            <button
              type="button"
              aria-label="Move section up"
              title="Move section up"
              disabled={!canMoveUp}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onMoveUp(section.id)}
              className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-30"
            >
              <ChevronUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Move section down"
              title="Move section down"
              disabled={!canMoveDown}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onMoveDown(section.id)}
              className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-30"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Delete section"
              title="Delete section"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                clearPendingTimer();
                pendingSave.current = null;
                removedRef.current = true;
                onRemove(section.id);
              }}
              className="rounded p-1 text-muted-foreground transition-colors hover:bg-red-600/20 hover:text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : null}

      <div className="relative">
        <EditorContent editor={editor} />
      </div>

      {section.source ? (
        <p className="mt-1 text-[10px] text-muted-foreground">
          {section.url ? (
            <a
              href={section.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex max-w-full items-center gap-1 hover:text-foreground"
            >
              <Link2 className="h-3 w-3 shrink-0" />
              <span className="truncate">{section.source}</span>
            </a>
          ) : (
            <span className="block truncate">{section.source}</span>
          )}
        </p>
      ) : null}

      {slash && commands.length > 0 ? (
        <div
          role="listbox"
          aria-label="Insert block"
          style={{ top: slash.top, left: slash.left }}
          className={cn("absolute z-30 w-52 p-1", menuSurfaceClass)}
        >
          {commands.map((command, index) => (
            <button
              key={command.id}
              type="button"
              role="option"
              aria-selected={index === slash.index}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => updateSlashState({ ...slash, index })}
              onClick={() => applySlashCommand(editor, command)}
              className={cn(
                "flex w-full items-center rounded-sm px-2 py-1 text-left text-xs text-foreground transition-colors",
                index === slash.index ? "bg-accent" : "hover:bg-accent"
              )}
            >
              {command.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
};

export default SectionEditor;
