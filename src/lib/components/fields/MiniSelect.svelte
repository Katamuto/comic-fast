<!--
  Selector compacto en línea con icono (el nombre va en el tooltip). Las <option> se pasan como contenido.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from '../ui/Icon.svelte';

  interface Props {
    title: string;
    icon?: string;
    glyph?: string;
    value: string;
    onchange: (v: string) => void;
    children: Snippet;
    /** Ancho mínimo (rem) antes de saltar de renglón. */
    min?: number;
  }
  let { title, icon, glyph, value, onchange, children, min = 7 }: Props = $props();
</script>

<label class="ms" {title} style:min-width="{min}rem">
  <span class="lead">{#if icon}<Icon name={icon} size={14} />{:else}{glyph}{/if}</span>
  <select aria-label={title} {value} onchange={(e) => onchange(e.currentTarget.value)}>{@render children()}</select>
</label>

<style>
  .ms {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    flex: 1 1 7rem;
    color: var(--muted);
    font-size: 0.8462rem;
    font-weight: 700;
  }
  .lead {
    display: inline-grid;
    place-items: center;
    min-width: 0.9rem;
  }
  select {
    flex: 1;
    min-width: 0;
    height: var(--d-ctl);
    padding: 0 0.25rem;
    box-sizing: border-box;
    color: var(--text);
    font-size: 0.9231rem;
    font-weight: 400;
  }
</style>
