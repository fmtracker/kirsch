<script lang="ts">
  import Quote from "phosphor-svelte/lib/QuotesIcon";
  import Redo from "phosphor-svelte/lib/ArrowUUpRightIcon";
  import Undo from "phosphor-svelte/lib/ArrowUUpLeftIcon";
  import Code from "phosphor-svelte/lib/CodeIcon";
  import Picture from "phosphor-svelte/lib/ImageIcon";
  import Link from "phosphor-svelte/lib/LinkIcon";
  import List from "phosphor-svelte/lib/ListBulletsIcon";
  import Numbers from "phosphor-svelte/lib/ListNumbersIcon";
  import Line from "phosphor-svelte/lib/MinusIcon";
  import Bold from "phosphor-svelte/lib/TextBIcon";
  import Large from "phosphor-svelte/lib/TextHOneIcon";
  import Small from "phosphor-svelte/lib/TextHTwoIcon";
  import Italic from "phosphor-svelte/lib/TextItalicIcon";
  import Strike from "phosphor-svelte/lib/TextStrikethroughIcon";
  import { untrack } from "svelte";
  import { embeds } from "#lib/embeds.ts";
  import type { Icon } from "#lib/icon.ts";
  import { imageHosts } from "#lib/image-hosts.ts";
  import type { Editor } from "#lib/rich.ts";
  import { toast } from "#lib/toast.ts";
  import Button from "./Button.svelte";

  /** The text about someone, as Markdown. It is edited as it will look, or as the Markdown itself. */
  let { value = $bindable(), most }: { value: string; most: number } = $props();

  const id = $props.id();
  let rich = $state(true);
  /** Once it shows the text. Until then, and without scripts, there is the Markdown. */
  let editor = $state.raw<Editor>();
  /** Counts what happened in the editor, which tells nobody by itself. */
  let moves = $state(0);
  let asking = $state<"link" | "picture" | null>(null);
  let address = $state("");
  let preview = $state("");
  /** The text as the editor has it, to tell when someone else changes it. */
  let known = "";

  async function rendered(source: string, signal?: AbortSignal): Promise<string> {
    const response = await fetch("/api/about", {
      method: "POST",
      headers: { "content-type": "application/octet-stream" },
      body: source,
      ...(signal && { signal }),
    });
    const answer = (await response.json()) as { html?: string; message?: string };
    if (answer.message) throw new Error(answer.message);
    return answer.html ?? "";
  }

  /** Whether a text still looks the same after the editor wrote it anew. */
  async function keeps(before: string, after: string) {
    if (before.trim() === after.trim()) return true;
    const [one, other] = await Promise.all([rendered(before), rendered(after)]);
    const plain = (html: string) => html.replace(/\s+/g, " ").replaceAll("> <", "><").trim();
    return plain(one) === plain(other);
  }

  function mount(element: HTMLElement) {
    let made: Editor | undefined;
    let gone = false;
    const open = async () => {
      const { edit } = await import("#lib/rich.ts");
      if (gone) return;
      const source = untrack(() => value);
      made = edit(element, source, "About me", {
        change: (markdown) => (value = known = markdown),
        move: () => (moves += 1),
      });
      // Tables, HTML and styles have no place in it, and would be lost with the next letter.
      if (!(await keeps(source, made.getMarkdown()))) {
        rich = false;
        toast("This text uses HTML or tables, which only the Markdown editor keeps");
      } else if (!gone) {
        known = source;
        editor = made;
      }
    };
    // It is at the end of the page. Until it shows, `element` itself has no place to observe.
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        near.disconnect();
        open().catch(() => (rich = false));
      },
      { rootMargin: "300px" },
    );
    near.observe(element.parentElement!);
    return () => {
      gone = true;
      near.disconnect();
      made?.destroy();
      editor = undefined;
      asking = null;
    };
  }

  $effect(() => {
    if (!editor || value === known) return;
    known = value;
    editor.commands.setContent(value, { contentType: "markdown", emitUpdate: false });
  });

  // The server makes the preview, so it is exactly what others will see.
  $effect(() => {
    if (rich) return;
    const source = value;
    const stop = new AbortController();
    const timer = setTimeout(() => {
      rendered(source, stop.signal).then(
        (html) => (preview = html),
        (cause: unknown) => {
          if (stop.signal.aborted) return;
          toast(
            cause instanceof Error ? cause.message : "The preview could not be loaded",
            "error",
          );
        },
      );
    }, 300);
    return () => {
      clearTimeout(timer);
      stop.abort();
    };
  });

  type Tool = {
    name: string;
    icon: Icon;
    run: (editor: Editor) => unknown;
    on?: (editor: Editor) => boolean;
    can?: (editor: Editor) => boolean;
  };
  const ask = (what: "link" | "picture") => (editor: Editor) => {
    asking = asking === what ? null : what;
    address = what === "link" ? String(editor.getAttributes("link").href ?? "") : "";
  };
  const tools: Tool[] = [
    {
      name: "Bold",
      icon: Bold,
      run: (e) => e.chain().focus().toggleBold().run(),
      on: (e) => e.isActive("bold"),
    },
    {
      name: "Italic",
      icon: Italic,
      run: (e) => e.chain().focus().toggleItalic().run(),
      on: (e) => e.isActive("italic"),
    },
    {
      name: "Strikethrough",
      icon: Strike,
      run: (e) => e.chain().focus().toggleStrike().run(),
      on: (e) => e.isActive("strike"),
    },
    {
      name: "Large heading",
      icon: Large,
      run: (e) => e.chain().focus().toggleHeading({ level: 1 }).run(),
      on: (e) => e.isActive("heading", { level: 1 }),
    },
    {
      name: "Small heading",
      icon: Small,
      run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run(),
      on: (e) => e.isActive("heading", { level: 2 }),
    },
    {
      name: "List",
      icon: List,
      run: (e) => e.chain().focus().toggleBulletList().run(),
      on: (e) => e.isActive("bulletList"),
    },
    {
      name: "Numbered list",
      icon: Numbers,
      run: (e) => e.chain().focus().toggleOrderedList().run(),
      on: (e) => e.isActive("orderedList"),
    },
    {
      name: "Quote",
      icon: Quote,
      run: (e) => e.chain().focus().toggleBlockquote().run(),
      on: (e) => e.isActive("blockquote"),
    },
    {
      name: "Code",
      icon: Code,
      run: (e) => e.chain().focus().toggleCode().run(),
      on: (e) => e.isActive("code"),
    },
    {
      name: "Line",
      icon: Line,
      run: (e) => e.chain().focus().setHorizontalRule().run(),
    },
    { name: "Link", icon: Link, run: ask("link"), on: (e) => e.isActive("link") },
    { name: "Picture", icon: Picture, run: ask("picture") },
    {
      name: "Undo",
      icon: Undo,
      run: (e) => e.chain().focus().undo().run(),
      can: (e) => e.can().undo(),
    },
    {
      name: "Redo",
      icon: Redo,
      run: (e) => e.chain().focus().redo().run(),
      can: (e) => e.can().redo(),
    },
  ];

  /** What the editor says of itself, again after each thing that happens in it. */
  const now = (say?: (editor: Editor) => boolean) =>
    moves >= 0 && editor ? say?.(editor) : undefined;

  function insert() {
    if (!editor) return;
    const typed = address.trim();
    const chain = editor.chain().focus();
    if (!typed) {
      if (asking === "link") chain.extendMarkRange("link").unsetLink().run();
      asking = null;
      return;
    }
    const full = /^(https?:|mailto:)/i.test(typed) ? typed : `https://${typed}`;
    if (!URL.canParse(full)) return toast("That is not an address", "error");
    if (asking === "picture") {
      if (!imageHosts.some((host) => host === new URL(full).origin))
        return toast("Pictures from there do not show. See the list below the text.", "error");
      chain.setImage({ src: full }).run();
    } else if (editor.state.selection.empty && !editor.isActive("link")) {
      chain
        .insertContent({
          type: "text",
          text: typed,
          marks: [{ type: "link", attrs: { href: full } }],
        })
        .run();
    } else chain.extendMarkRange("link").setLink({ href: full }).run();
    asking = null;
  }
</script>

<div class="flex w-full flex-col gap-2">
  {#if editor}
    <div class="flex flex-wrap gap-1" role="toolbar" aria-label="Formatting">
      {#each tools as { name, icon: Mark, run, on, can } (name)}
        {const active = $derived(now(on))}
        <button
          type="button"
          title={name}
          aria-label={name}
          aria-pressed={active}
          disabled={now(can) === false}
          class={[
            "inline-flex size-9 items-center justify-center rounded-lg disabled:opacity-30",
            active
              ? "bg-ash text-white"
              : "text-smoke enabled:hover:bg-ash enabled:hover:text-white",
          ]}
          onmousedown={(event) => event.preventDefault()}
          onclick={() => editor && run(editor)}
        >
          <Mark size={18} aria-hidden="true" />
        </button>
      {/each}
    </div>
    {#if asking}
      <div class="flex flex-wrap gap-2">
        <!-- svelte-ignore a11y_autofocus -- it opens by a button, for typing into -->
        <input
          class="input min-w-0 flex-1"
          aria-label={asking === "link" ? "Address of the link" : "Address of the picture"}
          placeholder="https://"
          inputmode="url"
          autocomplete="off"
          autofocus
          bind:value={address}
          onkeydown={(event) => {
            if (event.key === "Escape") asking = null;
            if (event.key !== "Enter") return;
            // The form around it would be sent.
            event.preventDefault();
            insert();
          }}
        />
        <Button onclick={insert}>
          {asking === "link" ? (address.trim() ? "Set link" : "Remove link") : "Add picture"}
        </Button>
      </div>
    {/if}
  {/if}
  {#if rich}<div hidden={!editor} {@attach mount}></div>{/if}
  <textarea
    name="about"
    aria-label="About me as Markdown"
    class="input min-h-48 font-mono text-small"
    maxlength={most}
    spellcheck="false"
    hidden={editor !== undefined}
    bind:value
    placeholder={"# Hello\n\n**Shoegaze** and *trip hop*, mostly at night."}
  ></textarea>
  <div class="flex flex-wrap items-center justify-between gap-2 text-small text-cloud">
    <button type="button" class="link" aria-describedby="{id}-hint" onclick={() => (rich = !rich)}>
      {rich ? "Write Markdown and HTML instead" : "Back to the editor"}
    </button>
    {#if value.length > most}
      <span class="text-fault" role="status">{value.length - most} characters too long</span>
    {/if}
  </div>
  <p id="{id}-hint" class="text-small text-cloud">
    In Markdown there is more: tables, columns, colours, gradients, and hidden parts with
    <code>&lt;details&gt;</code>. An <code>&lt;iframe&gt;</code> with an <code>https</code> address
    shows a button that loads that page in a sandbox. Scripts and forms are taken out.
  </p>
  {#if !rich && preview}
    <h3 class="mt-3 text-small font-medium">Preview</h3>
    <div class="about w-full rounded-lg bg-void p-4" dir="auto" {@attach embeds}>
      <!-- eslint-disable-next-line svelte/no-at-html-tags -- the server made it safe -->
      {@html preview}
    </div>
  {/if}
</div>
