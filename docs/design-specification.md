# Design Specification - CarryMate

## 1. Direction & Rationale

**Style:** **Dark Glass Functional** (Custom Hybrid).
**Rationale:**
Combines the premium, immersive feel of **Dark Glassmorphism** (Ref 1) with the high-utility **Functional Layouts** (Ref 2) required for logistics.
-   **Aesthetic:** Dark slate backgrounds with vibrant gradient "orbs" (Purple/Blue/Orange) provide depth and a modern "Night Mode" vibe.
-   **Function:** Teal/Green accents from Ref 2 are repurposed for "Trust/Success" states (Verified, Matched), ensuring the app feels secure despite the edgy dark look.
-   **Reference:** Similar to linear.app (dark mode) or wealth-management dashboards, but with consumer-friendly vibrancy.

## 2. Design Tokens

### 2.1 Colors
| Token | Value | Role |
| :--- | :--- | :--- |
| **Background** | `#0F172A` (Slate 900) | Main app background (behind glass) |
| **Glass Surface** | `rgba(30, 41, 59, 0.6)` | Card background (blur 20px) |
| **Glass Border** | `rgba(255, 255, 255, 0.1)` | 1px border for definition |
| **Primary Gradient** | `linear-gradient(135deg, #7C3AED, #F97316)` | Primary CTA (Purple to Orange) |
| **Trust Accent** | `#14B8A6` (Teal 500) | Verified badges, "Matched" status, Safe elements |
| **Text Primary** | `#F8FAFC` (Slate 50) | Headings, main data |
| **Text Secondary** | `#94A3B8` (Slate 400) | Metadata, labels |
| **Error** | `#EF4444` (Red 500) | Alerts, cancellations |

**WCAG Compliance:**
-   Text Primary (`#F8FAFC`) on Glass Surface passes AAA.
-   Trust Accent (`#14B8A6`) on Dark Background (`#0F172A`) passes AA (5.0:1).

### 2.2 Typography
**Family:** `Inter` (Functional, clean) or `Outfit` (Modern, rounded).
| Role | Size | Weight | Line Height |
| :--- | :--- | :--- | :--- |
| **H1 (Hero)** | 32px | Bold (700) | 1.2 |
| **H2 (Section)** | 24px | Semibold (600) | 1.3 |
| **H3 (Card Title)**| 18px | Medium (500) | 1.4 |
| **Body** | 16px | Regular (400) | 1.5 |
| **Caption** | 14px | Regular (400) | 1.4 |
| **Tiny/Label** | 12px | Medium (500) | 1.2 |

### 2.3 Spacing (4pt Grid)
-   **Xs:** 4px (Tight)
-   **Sm:** 8px (Inline)
-   **Md:** 16px (Standard gap)
-   **Lg:** 24px (Section gap)
-   **Xl:** 32px (Card padding)
-   **2Xl:** 48px (Screen padding)

### 2.4 Effects
-   **Glass Blur:** `backdrop-filter: blur(16px)`
-   **Card Shadow:** `0 8px 32px rgba(0, 0, 0, 0.4)` (Deep shadow for dark mode)
-   **Glow:** `box-shadow: 0 0 20px rgba(124, 58, 237, 0.3)` (Purple ambient glow)
-   **Radius:** 20px (Cards), 12px (Buttons/Inputs)

## 3. Components

### 3.1 Glass Card (Container)
**Structure:**
-   Bg: `rgba(30, 41, 59, 0.6)` + Blur 16px
-   Border: 1px solid `rgba(255, 255, 255, 0.1)`
-   Radius: 20px
**Usage:** Holds Trip details, User profiles, Recent Activity map.
**Note:** Use stronger opacity (`0.8`) for content requiring higher readability.

### 3.2 Gradient Button (Primary Action)
**Structure:**
-   Bg: `linear-gradient(135deg, #7C3AED, #F97316)` (Ref 1 style)
-   Text: White, Bold (700)
-   Radius: 12px
-   Height: 48px (Touch target)
**States:**
-   Hover: Opacity 0.9 + Scale 1.02
-   Disabled: Greyed out opacity 0.5

### 3.3 Status Badge (Trust/Functional)
**Structure:**
-   Bg: `rgba(20, 184, 166, 0.2)` (Teal transparent)
-   Text: `#2DD4BF` (Teal 400)
-   Icon: Checkmark or Shield (12px)
-   Radius: Full (Pill shape)
**Usage:** "Verified User", "Trip Matched", "Payment Secure".

### 3.4 Bottom Navigation (Glass)
**Structure:**
-   Fixed at bottom.
-   Bg: `rgba(15, 23, 42, 0.8)` + Blur 20px.
-   Border-top: 1px solid `rgba(255, 255, 255, 0.05)`.
-   Icons: 24px (`Home`, `Search`, `Add`, `Chat`, `Profile`).
-   Active State: Icon fills with Primary Gradient.

### 3.5 Trip List Item
**Structure:**
-   Row layout inside Glass Card.
-   Left: Date stack (Month/Day).
-   Center: Route (Origin Code -> Arrow -> Dest Code).
-   Right: Price/Status.
-   **Visual:** Teal line connecting origin/dest dots (Ref 2).

### 3.6 Mode Toggle (Sender/Traveler)
**Structure:**
-   Pill container: `rgba(0,0,0,0.3)`.
-   Active Segment: Glass overlay `rgba(255,255,255,0.1)` + Border.
-   Text: Active = White, Inactive = Slate 400.

## 4. Layout & Responsive

### 4.1 Mobile-First Strategy
-   **Base:** Single column stack.
-   **Touch Targets:** All interactive elements ≥44px.
-   **Thumb Zone:** Primary actions (Search, Book) in bottom 30% of screen.
-   **Navigation:** Bottom bar for primary, Top bar for context (Back, Settings).

### 4.2 Page Patterns (Ref `content-structure-plan.md`)

**Home Pattern (`/home`)**
-   **Header:** Sticky glass top bar with User Avatar (Left) and Notification Bell (Right).
-   **Hero Area:** "Recent Activity" map card (height 200px) showcasing live routes with glowing pulses.
-   **List Section:** "Upcoming Trips" header + vertical stack of Trip List Items.
-   **FAB (Floating Action Button):** "New Request" (+) button, fixed bottom-right, Gradient Bg.

**Search Pattern (`/search`)**
-   **Sticky Header:** Search input field (Glass) + Filter chips (Horizontal scroll).
-   **Results:** Infinite scroll of Trip Cards.
-   **Map Toggle:** Floating button to switch List/Map view.

**Chat Pattern (`/chat`)**
-   **List:** Full-width rows with Avatar (Left), Name/Preview (Middle), Time (Right).
-   **Detail:** Fixed bottom input bar (Glass). Message bubbles:
    -   Me: Gradient Bg (Purple/Orange).
    -   Them: Glass Bg (`rgba(255,255,255,0.1)`).

### 4.3 Breakpoints
-   **Mobile:** < 768px (1 col, Bottom Nav).
-   **Tablet/Desktop:** ≥ 768px (Max-width 480px centered "App Container" OR 2-col layout: Nav Left, Content Right).
    -   *Constraint:* Since this is "Mobile-First" P2P, optimize for Mobile view centered on Desktop (App Shell approach).

## 5. Interaction

### 5.1 Transitions
-   **Page Transition:** Slide Left/Right (300ms `ease-out`).
-   **Modal:** Slide Up from bottom (Sheet) with dimming backdrop.
-   **Tab Switch:** Fade in/out (200ms).

### 5.2 Micro-interactions
-   **Like/Save:** Heart icon bursts with gradient particles.
-   **Refresh:** Pull-to-refresh with spinning orb loader.
-   **Loading:** Skeleton screens with "shimmer" effect (white opacity sweep).

### 5.3 Performance
-   **Blur:** Disable `backdrop-filter` on low-power devices; fallback to solid Slate 800 (`#1E293B`).
-   **Orbs:** Use CSS radial-gradients or static PNGs, not heavy WebGL/Canvas animations.
