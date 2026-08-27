![alt text](image.png)---
name: frontend-design
description: Comprehensive guidelines for creating high-performance, accessible, responsive, and visually stunning frontend web applications and components.
---

# Frontend Design Skill

> High-performance, pixel-perfect, accessible, and responsive web frontend engineering guidelines.

---

## 1. Core Principles

1. **Semantic HTML First**: Use appropriate HTML tags (`<main>`, `<nav>`, `<header>`, `<footer>`, `<section>`, `<article>`, `<aside>`, `<button>`) to ensure accessibility, SEO, and structural clarity.
2. **Mobile-First Responsive Design**: Build layouts starting from small viewports (`<640px`), scaling gracefully through tablets (`768px - 1024px`) to wide desktops (`>1280px`).
3. **Design Tokens & CSS Variables**: Define a unified theme system with CSS custom properties for colors, typography scale, spacing units, shadow elevations, border radii, and transition curves.
4. **Performance & Smooth Rendering**: Avoid heavy layout shifts (CLS), leverage GPU acceleration for transitions (`transform`, `opacity`), and optimize media assets.

---

## 2. Spatial System & Layout Engine

- **Grid & Flexbox**: Use CSS Grid for overall page scaffolding and 2D component layouts; use Flexbox for 1D content positioning and alignment.
- **8px Spacing Scale**: Consistently use standard multiples (4px, 8px, 16px, 24px, 32px, 48px, 64px, 96px, 128px) for paddings, margins, and gap properties.
- **Fluid Typography & Containers**: Use `clamp()` for dynamic typography and responsive container widths to eliminate abrupt breakpoint jumps.

---

## 3. Interactive States & Micro-interactions

- **Full State Coverage**: Every interactive element (`<button>`, `<a>`, `<input>`, `<card>`) MUST have explicit CSS states for:
  - `Default`
  - `Hover` (smooth transform, shadow lift, subtle lighting change)
  - `Focus-Visible` (high contrast focus rings for keyboard navigation)
  - `Active/Pressed` (tactile depressed scale down `scale(0.98)`)
  - `Disabled` (reduced opacity, cursor not-allowed)
  - `Loading` (spinners or pulse skeletons)

---

## 4. Accessibility (WCAG 2.1 AA)

- Minimum contrast ratio of 4.5:1 for normal text and 3:1 for large headings.
- Explicit `aria-label`, `aria-expanded`, and `aria-controls` attributes for non-text interactive triggers and modal dialogs.
- Reduced motion support: `@media (prefers-reduced-motion: reduce)` to disable heavy keyframe animations for sensitive users.
