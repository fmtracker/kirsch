/** The editor of formatted text. Imported when it is needed, as it is large. */
import { Editor } from "@tiptap/core";
import Image from "@tiptap/extension-image";
import { Markdown } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";

export type { Editor };

/** Markdown has no underline. */
const extensions = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3] },
    link: { openOnClick: false, protocols: ["mailto"] },
    underline: false,
    gapcursor: false,
  }),
  Image.configure({ inline: true }),
  // As the server reads it.
  Markdown.configure({ markedOptions: { gfm: true, breaks: true } }),
];

export const edit = (
  element: HTMLElement,
  markdown: string,
  label: string,
  on: { change: (markdown: string) => void; move: () => void },
) =>
  new Editor({
    element,
    extensions,
    content: markdown,
    contentType: "markdown",
    injectCSS: false,
    editorProps: {
      attributes: {
        class: "about about-write input",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": label,
        dir: "auto",
      },
    },
    onUpdate: ({ editor }) => on.change(editor.isEmpty ? "" : editor.getMarkdown()),
    onTransaction: on.move,
  });
