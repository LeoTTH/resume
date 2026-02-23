# Design guideline
Author: Tsung-Hao Tseng

## Overall Vibe

- Style: clean, modern, professional
- Color mood: grayscale, lowkey
- Focus: readability + interaction
- First impression: “It's a quietly confident resume.”

## Fonts & Text

- Main font: Google Sans (everywhere)
- Line height: 1.5 (comfortable reading)
- Headings
    - Main title (```h1```): big & bold (4rem, 900)
    - Section titles (```h2```)
    - Sub titles (```h3–h5```): Clear structure, follow the semantic and hierachy

## Rule
Only one ```h1``` for hero title, ```h2``` for sections, smaller headings sub sections and lists.

## Colors (Simple, lowkey)

- Background: light gray ```#f4f4f4```
- Text: dark gray / almost black
- Buttons: dark gray → light gray on hover
- No accent colors but add **shadows** for the interaction

## Layout Basics

- Everything lives inside .content
- Add wide margins to desktop → easier to  read
- Mobile stacks vertically, desktop uses flex rows
- Two main section types:
    - .word-card → Pure text sections
    - .image-card → Experience + image
    - Make sure stick to these two for consistency

## Navigation & Buttons

- Navigation (```nav```)
    - Mobile: vertical list
    - Desktop: sticky horizontal bar

- Buttons (```.btn```)
    - Dark background
    - Lift when hover
    - Rounded when hover

## Interaction Rules

- Hover = move 
    - lift up + shadow → Clickable links
    - move right + slightly bolder→ interactive

## Lists (Interactive)

- No bullets
- List items slide right on hover

## Images

- Always rounded
- Always hover zoom
- Always meaningful to support the content(not decoration)

## Responsive Rule (Multi-devices layout)

- < 900px: stacked, simple
- ≥ 900px: side-by-side, structured in mostly flex boxes
