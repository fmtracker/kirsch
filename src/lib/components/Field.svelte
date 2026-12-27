<script lang="ts">
  import type { Snippet } from "svelte";
  import type { ClassValue, HTMLInputAttributes } from "svelte/elements";

  type Props = {
    label: string;
    hint?: string;
    /** What to say when the text does not fit the pattern. */
    unfit?: string;
    value?: string;
    class?: ClassValue;
    /** What stands at the end of the input, inside of it. */
    end?: Snippet;
  } & Omit<HTMLInputAttributes, "value" | "class">;
  let {
    label,
    hint,
    unfit = "Check this again",
    value = $bindable(""),
    class: extra,
    end,
    ...rest
  }: Props = $props();

  const id = $props.id();
  // Of the value it was found in, so another one takes it away, also when a form is reset.
  let error = $derived.by(() => {
    void value;
    return "";
  });

  function complaint({ validity, minLength, validationMessage }: HTMLInputElement) {
    if (validity.valueMissing) return "Fill this in";
    if (validity.tooShort) return `At least ${minLength} characters`;
    if (validity.patternMismatch) return unfit;
    return validationMessage;
  }

  /** Says what is wrong under the input, in place of the browser's bubble. */
  function oninvalid(event: Event & { currentTarget: HTMLInputElement }) {
    event.preventDefault();
    const input = event.currentTarget;
    error = complaint(input);
    if (input.form?.querySelector("input:invalid, textarea:invalid") === input) input.focus();
  }
</script>

<div class="flex flex-col gap-1">
  <label for={id} class="text-small font-medium text-white">{label}</label>
  <div class="relative">
    <input
      {id}
      class={["input", end && "pr-12", extra]}
      bind:value
      aria-invalid={error ? "true" : undefined}
      aria-describedby={error || hint ? `${id}-hint` : undefined}
      {oninvalid}
      {...rest}
    />
    {@render end?.()}
  </div>
  {#if error}
    <span id="{id}-hint" class="text-caption text-fault" role="alert">{error}</span>
  {:else if hint}
    <span id="{id}-hint" class="text-caption text-smoke">{hint}</span>
  {/if}
</div>
