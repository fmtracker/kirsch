<!-- Phosphor has none. The shape is from github.com/metabrainz/metabrainz-logos. -->
<script lang="ts">
  import type { IconComponentProps } from "phosphor-svelte";

  let { size, class: extra }: IconComponentProps = $props();
</script>

<svg
  viewBox="-1.5 0 30 30"
  width={size}
  height={size}
  fill="currentColor"
  class={extra}
  aria-hidden="true"
>
  <path d="M13 1 1 8v14l12 7zM14 1l12 7v14l-12 7z" />
</svg>
