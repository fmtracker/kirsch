import { useLocale } from "#lib/format.ts";

// The server's choice, so that both write the same numbers.
const locale = document.documentElement.dataset.numbers ?? "en";
useLocale(() => locale);
