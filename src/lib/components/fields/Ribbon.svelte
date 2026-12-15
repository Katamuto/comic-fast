<!--
  Fila de controles compactos del inspector: se reparten en línea y saltan de renglón si no caben.
  Dentro se puede usar <span class="rsep"></span> como separador vertical.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  let { children }: { children: Snippet } = $props();
</script>

<div class="ribbon">{@render children()}</div>

<style>
  .ribbon {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--d-gap);
    min-width: 0;
  }
  .ribbon :global(.rsep) {
    flex: none;
    align-self: stretch;
    width: 1px;
    margin: 0 0.1rem;
    background: var(--border);
  }
</style>
