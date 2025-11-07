# KeepMe Emergency Safety App - Design Guidelines

## Design Approach
**Material Design 3** with safety-critical adaptations - prioritizing clarity, immediate comprehension, and accessible interactions during high-stress situations.

## Core Design Principles
1. **Instant Recognition**: Every element's purpose must be clear within 1 second
2. **Touch-First Safety**: Enlarged critical touch targets (emergency button minimum 120px)
3. **Stress-Optimized**: High contrast, simple layouts, clear hierarchy
4. **Trust Through Professionalism**: Clean, modern aesthetic that conveys reliability

---

## Typography

**Primary Font**: Inter (Google Fonts) - exceptional clarity and legibility
**Korean Font**: Noto Sans KR (Google Fonts) - pairs perfectly with Inter

### Type Scale
- **Hero/Emergency Text**: 48px bold (mobile: 36px)
- **Page Headers**: 32px semibold (mobile: 24px)
- **Section Titles**: 24px semibold (mobile: 20px)
- **Body Text**: 16px regular (mobile: 15px)
- **Small Text/Labels**: 14px regular

### Weight Usage
- Bold (700): Emergency button, critical actions
- Semibold (600): Headers, feature titles
- Regular (400): Body text, descriptions

---

## Layout System

**Spacing Primitives**: Tailwind units of **2, 4, 6, 8, 12, 16, 20**
- Micro spacing: p-2, m-2 (buttons, badges)
- Standard spacing: p-4, gap-4 (cards, containers)
- Section spacing: py-12, py-16 (vertical rhythm)
- Large spacing: py-20 (major section breaks)

**Container Strategy**:
- App container: max-w-md (mobile-first, centered on desktop)
- Feature cards: full-width with p-6 internal padding
- Emergency button: dedicated section with py-8

---

## Component Library

### Header
- Fixed top bar, shadow-sm for depth
- Logo/app name (left), optional settings icon (right)
- Subtitle centered below logo
- Total height: 120px with py-6

### Emergency Button (Critical Component)
- Centered, full-width container with max-w-sm
- Minimum height: 120px, rounded-2xl
- Extra-large text (24px) with icon
- Shadow-lg for prominence
- Isolated with generous surrounding whitespace (my-12)

### Feature Cards
- 3-column grid on desktop (grid-cols-3), single column mobile
- Rounded-xl borders
- p-6 internal padding
- Text-center alignment
- Icon (48px) → Title (20px) → Description (15px)
- gap-6 between cards

### Contact Management Section
- List layout with dividers
- Each contact: Avatar/Icon (left) + Name/Number (center) + Actions (right)
- p-4 per item, hover state for interactivity
- Add contact button: prominent, rounded-full, fixed bottom-right (FAB pattern)

### Footer
- Simple centered text
- py-8, text-sm
- Minimal distraction from main content

---

## Images

**Hero Section**: NO large hero image - app prioritizes immediate functionality over marketing imagery

**Supporting Visuals**:
- **App Icon/Logo**: Simple shield or guardian symbol (emoji acceptable for MVP)
- **Feature Icons**: Use Material Icons CDN - `phone`, `location_on`, `volume_off` for respective features
- **Contact Avatars**: Placeholder circles with initials or default person icon

---

## Interaction Patterns

### Navigation
- Bottom tab bar (mobile): Home, Contacts, Settings
- Material Design icons, active state indication
- Fixed position, backdrop-blur

### Emergency Flow
1. Large emergency button (primary screen)
2. Confirmation modal with countdown (3-second cancel window)
3. Activation state with visual feedback

### Stealth Mode Toggle
- Subtle switch in header or settings
- When active: muted visual indicators, no sound
- Small badge or icon to show current mode

---

## Animations
**Minimal and Purposeful**:
- Emergency button: Subtle pulse animation when armed (2s cycle)
- Modal entry/exit: Scale + fade (150ms)
- List item interactions: Simple fade (100ms)
- NO scroll animations, NO complex transitions

---

## Accessibility

- Minimum 4.5:1 contrast ratios throughout
- Touch targets minimum 44x44px (emergency button much larger)
- Focus indicators on all interactive elements (ring-2 ring-offset-2)
- ARIA labels for icon-only buttons
- Screen reader announcements for emergency activation

---

## Mobile-First Responsive Breakpoints

- **Base (mobile)**: Single column, full-width components
- **md (768px+)**: Feature cards to 2-column grid
- **lg (1024px+)**: Feature cards to 3-column grid, max-w-md app container centered

---

## Key Layout Structure

```
Header (fixed top)
  ↓
Emergency Button Section (py-12)
  ↓
Feature Cards Grid (py-8, gap-6)
  ↓
Recent Alerts/Status (if applicable)
  ↓
Footer

Bottom Navigation (fixed, mobile only)
```

**Critical Note**: All spacing must feel generous - emergency apps need breathing room to prevent accidental activations and reduce cognitive load during stress.