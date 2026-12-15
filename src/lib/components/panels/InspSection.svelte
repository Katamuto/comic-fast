<script lang="ts">
  /** Sección plegable y compacta del Inspector. Recuerda si estaba abierta (por id, entre sesiones). */
  import type { Snippet } from 'svelte';
  import { isOpen, setOpen } from '../../app/collapse.svelte';
  import Icon from '../ui/Icon.svelte';

  interface Props {
    id: string;
    title: string;
    /** Icono de la sección (en densidad mínima se muestra solo el icono). */
    icon?: string;
    open?: boolean;
    children: Snippet;
  }
  let { id, title, icon, open = true, children }: Props = $props();
  const key = $derived(`insp/${id}`);
  const expanded = $derived(isOpen(key, open));
</script>

<section class="isec">
  <button type="button" class="ihead" aria-expanded={expanded} {title} onclick={() => setOpen(key, !expanded)}>
    <span class="chev" aria-hidden="true"><Icon name={expanded ? 'chevDown' : 'chevRight'} size={12} /></span>
    {#if icon}<span class="sico" aria-hidden="true"><Icon name={icon} size={14} /></span>{/if}
    <span class="ttl">{title}</span>
  </button>
  {#if expanded}
    <div class="ibody">{@render children()}</div>
  {/if}
</section>

<style>
  .isec {
    border-top: 1px solid var(--border);
  }
  .ihead {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    width: 100%;
    padding: calc(var(--d-gap) * 0.8) 0;
    border: 0;
    background: none;
    color: var(--muted);
    font-size: 0.8462rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    text-align: left;
    cursor: pointer;
  }
  .ihead:hover {
    color: var(--text);
  }
  .chev,
  .sico {
    display: inline-grid;
    place-items: center;
    width: 0.9rem;
  }
  :global(:root[data-density='minimal']) .ttl {
    display: none;
  }
  .ibody {
    display: flex;
    flex-direction: column;
    gap: calc(var(--d-gap) * 1.2);
    padding: 0.1rem 0 calc(var(--d-gap) * 1.4);
  }
</style>
