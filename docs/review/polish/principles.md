# Principles study

## Technique

- Use [linear easing](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/easing-function/linear) for a restrained spring with a conventional easing fallback.
- [Balanced headings](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/text-wrap) and pretty body wrapping support short captions and longer reading passages.
- [View transitions](https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API) can preserve context during mode changes. Keep the existing fade and reduced-motion paths.
- [Scroll-driven animations](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll-driven_animations) can express decorative progress. The authored camera retains its single damping layer.
- [Containment](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/contain) and [content visibility](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/content-visibility) can isolate work. Paint containment requires enough room for labels and focus outlines.
- [OKLCH](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/oklch) and [color mixing](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/color-mix) offer perceptual interpolation choices. The established palette remains the source of colour.
- [Fluid type](https://web.dev/articles/min-max-clamp) can scale between bounded sizes with clamp.

## Reference principles

- [Apple iPhone](https://www.apple.com/iphone/) uses short headings and repeated product sections to establish a clear reading rhythm. Give the scene a similarly clear primary subject.
- [Linear](https://linear.app/) presents compact navigation alongside a larger headline. Keep controls subordinate to the experience.
- [Stripe](https://stripe.com/) separates feature explanations into distinct sections. Maintain clear boundaries between the acts and their supporting copy.
- [Vercel](https://vercel.com/) uses compact labels and a prominent heading. Reserve emphasis for the primary action.
- The [Awwwards gallery](https://www.awwwards.com/websites/) could not be opened directly in this session. Its gallery format was checked through indexed descriptions. Use it as a source of principles, with each interaction assessed for purpose.
- [Codrops on staggered text](https://tympanus.net/codrops/2020/06/17/making-stagger-reveal-animations-for-text/) illustrates how a short sequence can guide attention. Keep the existing word timing and avoid additional dependencies.

## Refinements

The spring easing now has a fallback for browsers without linear easing. The Gate spinner stops moving for reduced-motion users. Reading navigation has inline scroll padding to leave space around focused links.

Context7 was unavailable among the connected tools. The linked official documentation was used for technique. The site review used public page content and indexed gallery descriptions. Motion behavior on the reference sites was not independently measured.
