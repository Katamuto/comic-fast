<!--
  Grupo de botones pegados (segmentado), como las opciones de alineación de un procesador de texto.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  let { label, children }: { label: string; children: Snippet } = $props();
</script>

<div class="ig" role="group" aria-label={label}>{@render children()}</div>

<style>
  .ig {
    display: inline-flex;
    flex: none;
  }
  .ig :global(.ib) {
    border-radius: 0;
    margin-left: -1px;
  }
  .ig :global(.ib:first-child) {
    border-radius: 0.3077rem 0 0 0.3077rem;
    margin-left: 0;
  }
  .ig :global(.ib:last-child) {
    border-radius: 0 0.3077rem 0.3077rem 0;
  }
  .ig :global(.ib.on),
  .ig :global(.ib:hover:not(:disabled)) {
    position: relative;
    z-index: 1;
  }
</style>
