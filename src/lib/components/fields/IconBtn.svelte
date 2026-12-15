<!--
  Botón cuadrado de barra de herramientas (como los de un editor de texto): un icono o un glifo (B, I, U…),
  con el nombre en el tooltip. `active` lo deja pulsado. `keepFocus` evita quitarle el foco al cuadro de texto.
-->
<script lang="ts">
  import Icon from '../ui/Icon.svelte';

  interface Props {
    title: string;
    icon?: string;
    /** Texto corto en lugar de icono (p. ej. «B»). */
    glyph?: string;
    /** Estilo del glifo: negrita, cursiva, subrayado o tachado. */
    style?: 'b' | 'i' | 'u' | 's';
    active?: boolean;
    disabled?: boolean;
    keepFocus?: boolean;
    onclick: () => void;
  }
  let { title, icon, glyph, style, active = false, disabled = false, keepFocus = false, onclick }: Props = $props();
</script>

<button
  type="button"
  class="ib"
  class:on={active}
  {title}
  aria-label={title}
  aria-pressed={active}
  {disabled}
  onmousedown={keepFocus ? (e) => e.preventDefault() : undefined}
  {onclick}
>
  {#if icon}<Icon name={icon} size={15} />{:else}<span class={`g ${style ?? ''}`}>{glyph}</span>{/if}
</button>

<style>
  .ib {
    display: grid;
    place-items: center;
    flex: none;
    min-width: var(--d-ctl);
    height: var(--d-ctl);
    padding: 0 0.25rem;
    background: var(--panel-2);
    border: 1px solid var(--border);
    border-radius: 0.3077rem;
    color: var(--text);
  }
  .ib:hover:not(:disabled) {
    border-color: var(--sel);
  }
  .ib.on {
    background: var(--sel);
    border-color: var(--sel);
    color: #fff;
  }
  .g {
    font-size: 0.9231rem;
    line-height: 1;
  }
  .g.b {
    font-weight: 800;
  }
  .g.i {
    font-style: italic;
    font-family: Georgia, serif;
  }
  .g.u {
    text-decoration: underline;
  }
  .g.s {
    text-decoration: line-through;
  }
</style>
