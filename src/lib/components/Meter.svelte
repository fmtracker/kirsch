<!-- Bars that move while something plays. -->
<span class="bars flex h-3 gap-0.5" aria-hidden="true">
  <span class="w-0.5 bg-accent"></span>
  <span class="w-0.5 bg-accent"></span>
  <span class="w-0.5 bg-accent"></span>
</span>

<style>
  /* Scaled and not made higher, which would lay the whole page out again for every frame. */
  .bars > span {
    transform-origin: bottom;
  }
  .bars > span:nth-child(2) {
    transform: scaleY(calc(2 / 3));
  }
  .bars > span:nth-child(3) {
    transform: scaleY(0.5);
  }
  @media (prefers-reduced-motion: no-preference) {
    .bars > span {
      animation: move 900ms ease-in-out infinite alternate;
    }
    .bars > span:nth-child(2) {
      animation-delay: -600ms;
    }
    .bars > span:nth-child(3) {
      animation-delay: -300ms;
    }
  }
  @keyframes move {
    from {
      transform: scaleY(0.25);
    }
    to {
      transform: none;
    }
  }
</style>
