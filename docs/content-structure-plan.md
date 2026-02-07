# Content Structure Plan - CarryMate

## 1. Material Inventory

**Core Features (Mobile-First):**
- Auth, Trip Posting, Discovery (Search/Filter), Matching, Chat, Payments, Reviews.

**Visual Assets:**
- `imgs/avatars/` (User profiles)
- `imgs/maps/` (Route visualizations)
- `imgs/badges/` (Trust/Verification icons)
- `imgs/ui/` (Abstract gradient orbs for background)

## 2. Website Structure

**Type:** MPA (Multi-Page Application)
**Reasoning:**
- **Complexity:** Distinct user flows for Travelers vs. Senders require dedicated views.
- **Deep Content:** Detailed trip listings, chat history, and profile management need separate URLs for deep linking.
- **Navigation:** Bottom navigation pattern (Home, Search, Post, Chat, Profile) implies distinct views.

## 3. Page/Section Breakdown

**Visual Asset Column Rules:**

| [OK] Content Images (SPECIFY) | [X] Decorative Images (DON'T specify) |
| ----------------------------- | ------------------------------------- |
| User avatars, map routes      | Background gradient orbs, textures    |
| Verification badges           | Glass reflection overlays             |
| Item photos (luggage)         | Atmospheric blurs                     |

### Page 1: Home / Dashboard (`/home`)
**Purpose:** personalized landing for logged-in users. Toggle between "Sender" and "Traveler" modes.
**Content Mapping:**
| Section | Component Pattern | Data File Path | Content to Extract | Visual Asset |
| :--- | :--- | :--- | :--- | :--- |
| Header | Glass Header | `user_session.json` | Greeting + Notification badge | `imgs/avatars/user_me.jpg` |
| Mode Toggle | Segmented Control | - | "Send Package" / "Carry Package" | - |
| Recent Activity | Map Card | `data/recent_trips.json` | Active routes visualization | `imgs/maps/live_routes.png` |
| Upcoming Trips | List View | `data/trips.json` | Date, Route (NYC->LAX), Status | - |
| Trust Indicators | Badge Row | - | "Identity Verified", "Super Traveler" | `imgs/badges/verified.svg` |

### Page 2: Discovery / Search (`/search`)
**Purpose:** Find active trips to send packages.
**Content Mapping:**
| Section | Component Pattern | Data File Path | Content to Extract | Visual Asset |
| :--- | :--- | :--- | :--- | :--- |
| Search Bar | Glass Input | - | Origin, Destination, Date | - |
| Filter Bar | Horizontal Scroll | - | "Price", "Weight", "Trusted" | - |
| Results Grid | Trip Card | `data/trips.json` | Traveler Name, Rating, Price/kg, Route | `imgs/avatars/traveler_1.jpg` |
| Map View | Floating Action | - | Toggle List/Map view | - |

### Page 3: Trip Details (`/trip/:id`)
**Purpose:** View specific trip info and request booking.
**Content Mapping:**
| Section | Component Pattern | Data File Path | Content to Extract | Visual Asset |
| :--- | :--- | :--- | :--- | :--- |
| Traveler Info | Profile Card | `data/users.json` | Name, Rating, Reviews, Verification | `imgs/avatars/traveler_detail.jpg` |
| Trip Logistics | Info Grid | `data/trips.json` | Flight #, Drop-off time, Max Weight | - |
| Pricing | Price Summary | `data/trips.json` | Price per kg, Insurance fee | - |
| Action | Sticky Bottom Bar | - | "Request to Book" CTA | - |

### Page 4: Chat / Messages (`/chat`)
**Purpose:** Coordinate logistics securely.
**Content Mapping:**
| Section | Component Pattern | Data File Path | Content to Extract | Visual Asset |
| :--- | :--- | :--- | :--- | :--- |
| Conversation List | List Item | `data/chats.json` | Last message, timestamp, user name | `imgs/avatars/contact_1.jpg` |
| Message View | Chat Bubble | `data/messages.json` | Text, Photo attachments, System alerts | `imgs/attachments/luggage_photo.jpg` |

### Page 5: Post Trip (`/post`)
**Purpose:** Travelers list their availability.
**Content Mapping:**
| Section | Component Pattern | Data File Path | Content to Extract | Visual Asset |
| :--- | :--- | :--- | :--- | :--- |
| Flight Input | Form Step | - | Origin, Destination, Date | - |
| Capacity | Slider | - | Available kg (5-30kg) | - |
| Pricing | Input | - | Price per kg | - |

## 4. Content Analysis

**Information Density:** Medium
- Balances key data (routes, prices) with clean visual separation.
**Content Balance:**
- **Text:** 40% (Trip details, reviews, chat)
- **Visuals:** 30% (Maps, Avatars, UI elements)
- **Data:** 30% (Pricing, Weights, Dates)
