# Design Guidelines: Event Navigation Map Application

## Design Approach

**Selected Approach**: Design System (Material Design 3) with map-based interface inspiration from Google Maps and Airbnb's map view

**Justification**: This is a utility-focused navigation tool prioritizing efficiency, data density, and usability over visual storytelling. Users need quick access to events and seamless map interaction.

**Key Design Principles**:
- Information clarity over decoration
- Instant visual hierarchy between map and events
- Frictionless interaction patterns
- Mobile-first responsive design

## Core Design Elements

### A. Typography

**Primary Font**: Inter (via Google Fonts CDN)
**Secondary Font**: Inter (single font family for consistency)

**Type Scale**:
- Event titles: text-lg font-semibold (18px, 600 weight)
- Event metadata (date, location): text-sm font-normal (14px, 400 weight)
- Section headers: text-2xl font-bold (24px, 700 weight)
- Map labels/tooltips: text-xs font-medium (12px, 500 weight)
- Body text: text-base font-normal (16px, 400 weight)
- Button text: text-sm font-semibold (14px, 600 weight)

### B. Layout System

**Spacing Primitives**: Tailwind units of 2, 4, 6, and 8 (px-4, py-6, gap-8, etc.)

**Layout Structure**:
- Map container: Fixed height of 70vh on desktop, 60vh on mobile
- Event list section: Remaining height with overflow-y-auto
- Container max-width: Full width (w-full) for immersive map experience
- Event cards: p-4 padding, mb-2 spacing between cards
- Section padding: px-4 md:px-6 for consistent edge spacing

**Grid System**:
- Event list: Single column (stacked cards) for focused scanning
- Event card internal layout: Flexbox with space-between for metadata alignment
- Map controls: Absolute positioned with m-4 offset from edges

### C. Component Library

**Navigation Header**:
- Fixed position sticky top-0 with subtle shadow
- Height: h-16
- Contains: Logo/title (left), filter/sort controls (right)
- Padding: px-4 md:px-6, flex items-center justify-between

**Map Container**:
- Full-width section with relative positioning
- Custom markers for event locations (numbered pins)
- Zoom controls: Bottom-right corner with backdrop-blur
- User location button: Top-right with pulse animation for active state
- Cluster visualization for dense event areas

**Event Cards**:
- Rounded corners: rounded-lg
- Border: border with subtle weight
- Shadow: shadow-sm, shadow-md on hover
- Padding: p-4
- Layout: Title + distance badge (flex justify-between), date/time row, location row, brief description
- Interactive: Entire card clickable, centers map on event location
- Active state indicator: Subtle left border accent when selected

**Event Metadata Icons**:
- Icon library: Heroicons (outline style via CDN)
- Calendar icon for date/time
- Map pin icon for location
- Clock icon for duration
- Icons: w-4 h-4, inline with text-sm labels

**Filter/Sort Controls**:
- Dropdown menus: Compact, minimal design
- Filter pills: Rounded-full, dismissible with × icon
- Sort options: Date, Distance, Popularity
- Filter categories: Date range, Event type, Distance radius

**Empty States**:
- Centered messaging when no events in view
- Icon: Large map pin illustration (w-24 h-24)
- Suggestion text: "Try adjusting your filters or zoom out"

**Map Markers**:
- Custom SVG pins with event count numbers
- Cluster markers for grouped events
- Selected marker: Larger scale and distinct visual treatment
- Hover state: Tooltip preview with event title

**Loading States**:
- Map: Skeleton shimmer effect during tile loading
- Event list: Pulse animation on card skeletons
- Shimmer: 3-4 placeholder cards with animated gradients

### D. Responsive Behavior

**Desktop (lg: 1024px+)**:
- Map: 70vh height, full width
- Event list: Scrollable panel below map
- Side-by-side layout option: Consider 60/40 split (map/events) for wide screens (xl: 1280px+)

**Tablet (md: 768px)**:
- Map: 60vh height
- Event list: Scrollable below
- Touch-optimized controls (larger tap targets: min-height: h-12)

**Mobile (base)**:
- Map: 60vh height, full width
- Event list: Scrollable below with clear visual break
- Floating action button: Fixed bottom-right for "List view" toggle
- Card padding reduced to p-3 for compact display

## Images

**Map Placeholder**: Not applicable (Mapbox GL renders dynamically)

**Event Thumbnails**: Optional small square images (w-16 h-16) on left side of event cards for visual identification. Use rounded-md corners. If no image available, show icon placeholder with branded background.

**Empty State Illustration**: Simple line-art map pin icon (not photographic)

## Animations

**Minimal Animation Strategy**:
- Map panning: Smooth ease-in-out transitions (200ms) when clicking event cards
- Card selection: Subtle scale transform (scale-[1.02]) on active card
- Loading states: Gentle pulse animation
- Avoid: Scroll-triggered animations, parallax effects, complex page transitions

## Accessibility

- Map zoom controls: Keyboard navigable with +/- keys
- Event cards: Focus states with visible outline rings
- Screen reader announcements for map interactions and event selections
- ARIA labels for icon-only buttons
- Minimum touch target size: 44x44px for mobile controls