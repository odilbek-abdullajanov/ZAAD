---
name: impeccable
description: Strict quality assurance and pixel-perfect design standards for UI polish, typography details, layout alignment, contrast, color harmony, and seamless UX interaction flows.
---

# Impeccable UI/UX Quality & Craftsmanship Skill

> Uncompromising precision, micro-details, contrast harmony, typography polish, and tactile interactions for luxury digital interfaces.

---

## 1. Typography & Micro-Kerning Perfection

1. **Fluid Type Hierarchy**: Implement balanced modular type scales (`h1` display down to `caption`) using modern Google / Custom variable fonts (e.g. *Outfit*, *Plus Jakarta Sans*, *Syne*, *Inter*, *Cabinet Grotesk*).
2. **Text Rendering & Anti-Aliasing**: Apply `-webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale;` across all body and display text.
3. **Letter Spacing & Line Height**:
   - High-impact headings: tighter tracking (`letter-spacing: -0.03em to -0.01em`) and compact line heights (`line-height: 1.05 to 1.15`).
   - Body copy: relaxed line height (`line-height: 1.6 to 1.7`) with natural tracking.
   - Small labels / Badges: all-caps with generous letter-spacing (`letter-spacing: 0.08em to 0.15em`, `text-transform: uppercase`).

---

## 2. Color Depth, Surfaces & Glow Geometry

1. **Layered Surfaces & Elevation**: Avoid flat single-color backgrounds. Build multi-layered depth using subtle glassmorphism (`backdrop-filter: blur(16px)`), translucent border highlights (`border: 1px solid rgba(255, 255, 255, 0.08)`), and ambient radial glows (`radial-gradient`).
2. **Dynamic Luminance & Dark Mode Excellence**:
   - Deep background base: rich dark obsidian (`#07090E`, `#0B0F17`) instead of flat black `#000000`.
   - Vibrant accent pops: amber gold, neon emerald, electric indigo, or warm copper gradients.
3. **Lighting & Border Highlights**: Top borders on card components receive a 1px bright inset shimmer gradient to simulate top-down natural light reflection.

---

## 3. Motion Precision & Tactile Feedback

1. **Spring-Inspired Easing Functions**: Use high-precision cubic-bezier curves for transitions:
   - Smooth enter: `cubic-bezier(0.16, 1, 0.3, 1)`
   - Snappy response: `cubic-bezier(0.34, 1.56, 0.64, 1)`
2. **Staggered Animations**: Entrance animations MUST cascade smoothly (e.g. `animation-delay: calc(var(--item-index) * 80ms)`).
3. **Tactile Hover Shimmer & Glows**: Cards and action buttons reflect cursor movement or mouse enter with glowing gradient outlines and subtle elevation lifts (`transform: translateY(-4px)`).

---

## 4. Zero-Defect Inspection Protocol

- **Alignment**: No misaligned icons, uneven flex padding, or wrapping anomalies.
- **Contrast**: High contrast for readability without harsh visual fatigue.
- **Responsiveness**: Flawless display across mobile screens (375px), tablets (768px), laptops (1440px), and ultrawide displays (1920px+).
