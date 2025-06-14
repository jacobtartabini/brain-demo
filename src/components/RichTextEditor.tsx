import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import { Button } from "@/components/ui/button";
import { 
  Bold, Italic, List, ListOrdered, Heading1, Heading2, 
  Code, Quote, Undo, Redo, Link as LinkIcon, Image as ImageIcon 
} from 'lucide-react';
import { FileUploadButton } from "./RichTextEditor/FileUploadButton";
import React, { useRef } from "react";
import { toast } from "@/components/ui/sonner";
import { supabase } from "@/integrations/supabase/client";

interface RichTextEditorProps {
  content: string;
  onChange: (content: string) => void;
  className?: string;
  entryId?: string;
  userId?: string;
}

export const RichTextEditor = ({
  content,
  onChange,
  className,
  entryId,
  userId,
}: RichTextEditorProps) => {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Link.configure({
        openOnClick: true,
        HTMLAttributes: {
          class: 'text-primary underline',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
      }),
      Image.configure({
        HTMLAttributes: {
          class: 'rounded-md max-w-full',
        },
      }),
    ],
    content,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  // Drag and drop handler
  const editorRef = useRef<HTMLDivElement | null>(null);

  const onDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    for (const file of files) {
      await handleFileUpload(file);
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!userId || !entryId) {
      toast.error("Please save your entry before uploading files.");
      return;
    }
    try {
      const filePath = `${userId}/${entryId}/${file.name}`;
      // @ts-ignore
      const { error: uploadError } = await supabase.storage
        .from("entry_attachments")
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      // @ts-ignore
      const { error: dbError } = await supabase.from("files").insert({
        entry_id: entryId,
        storage_path: filePath,
        filename: file.name,
        mimetype: file.type,
        size: file.size,
      });
      if (dbError) throw dbError;
      toast.success("File uploaded!");

      const fileUrl = supabase.storage.from("entry_attachments").getPublicUrl(filePath).data.publicUrl;
      const fileExtension = file.name.split('.').pop()?.toLowerCase();
      let tag = "";
      if (fileExtension && ["png", "jpg", "jpeg", "gif", "webp"].includes(fileExtension)) {
        tag = `<img src="${fileUrl}" alt="${file.name}" />`;
      } else {
        tag = `<a href="${fileUrl}" target="_blank">${file.name}</a>`;
      }
      // Insert at current cursor position
      if (editor) {
        editor.chain().focus().insertContent(tag).run();
      }
    } catch (error: any) {
      toast.error("Error uploading file");
      console.error("File upload error:", error);
    }
  };

  if (!editor) {
    return null;
  }

  const addImageByUrl = () => {
    const url = window.prompt('Image URL');
    if (url) {
      editor.chain().focus().setImage({ src: url, alt: 'Image' }).run();
    }
  };

  const setLink = () => {
    const previousUrl = editor.getAttributes('link').href;
    const url = window.prompt('URL', previousUrl);

    if (url === null) {
      return;
    }

    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetMark('link').run();
      return;
    }

    editor.chain().focus().extendMarkRange('link').setMark('link', { href: url }).run();
  };

  return (
    <div
      ref={editorRef}
      onDrop={onDrop}
      onDragOver={e => e.preventDefault()}
      className={`flex flex-col border rounded-md overflow-hidden ${className}`}
    >
      <div className="flex flex-wrap gap-1 p-2 border-b bg-muted/20 items-center">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={editor.isActive('bold') ? 'bg-accent' : ''}
          type="button"
        >
          <Bold className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={editor.isActive('italic') ? 'bg-accent' : ''}
          type="button"
        >
          <Italic className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          className={editor.isActive('heading', { level: 1 }) ? 'bg-accent' : ''}
          type="button"
        >
          <Heading1 className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={editor.isActive('heading', { level: 2 }) ? 'bg-accent' : ''}
          type="button"
        >
          <Heading2 className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={editor.isActive('bulletList') ? 'bg-accent' : ''}
          type="button"
        >
          <List className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={editor.isActive('orderedList') ? 'bg-accent' : ''}
          type="button"
        >
          <ListOrdered className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          className={editor.isActive('codeBlock') ? 'bg-accent' : ''}
          type="button"
        >
          <Code className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={editor.isActive('blockquote') ? 'bg-accent' : ''}
          type="button"
        >
          <Quote className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={setLink}
          className={editor.isActive('link') ? 'bg-accent' : ''}
          type="button"
        >
          <LinkIcon className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={addImageByUrl}
          type="button"
        >
          <ImageIcon className="h-4 w-4" />
        </Button>
        {/* File/image upload button */}
        <FileUploadButton
          entryId={entryId}
          userId={userId}
          onFileInsert={tag => editor.chain().focus().insertContent(tag).run()}
          disabled={false}
        />
        {/* Undo/Redo */}
        <div className="ml-auto flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().undo()}
            type="button"
          >
            <Undo className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().redo()}
            type="button"
          >
            <Redo className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <EditorContent
        editor={editor}
        className="p-4 min-h-[400px] focus-within:outline-none prose dark:prose-invert max-w-none"
      />
    </div>
  );
};
