<script lang="ts">
  import AuthForm from "#lib/components/AuthForm.svelte";

  let { form } = $props();
</script>

<AuthForm kind="login" form={form ?? null} />
