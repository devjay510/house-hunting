# Easy House Hunting - Code Documentation

## 1. Project Overview

Easy House Hunting is a static front-end web app for listing rental rooms. It includes:

- A public landing page (`index.html`)
- A listings page with filtering, posting, detail modal, map, media gallery, and lightbox (`rooms.html` + `script.js`)
- A local admin dashboard for managing JavaScript-created listings (`admin.html` + `admin.js`)

The app runs entirely in the browser. There is no backend API or database. Data persistence is handled with `localStorage` and temporary admin login state with `sessionStorage`.

## 2. Tech Stack

- HTML5 for structure
- CSS3 for layout, responsive UI, and effects
- Vanilla JavaScript (ES6 class + functions)
- Browser Web APIs:
  - `localStorage`, `sessionStorage`
  - Geolocation API
  - Fetch API
- Third-party libraries/services:
  - Leaflet (map rendering)
  - OpenStreetMap tile layer
  - Nominatim geocoding endpoint

## 3. File Structure and Responsibilities

- `index.html`
  - Public landing page
  - Shows static featured cards and shared detail modal markup
  - Includes footer admin shortcut link (hidden by default)
  - Loads `script.js`

- `rooms.html`
  - Main listings experience
  - Filter control, listing post form, static listing cards, and JS listings container
  - Includes detail modal and lightbox markup
  - Loads Leaflet CSS/JS and `script.js`

- `script.js`
  - Main client logic via `ListingManager` class
  - Handles listing persistence, rendering, filtering, post form, modal details, media gallery, lightbox, map, contact actions, and admin shortcut hotkey

- `admin.html`
  - Admin page UI
  - Client-side login form
  - Listings management table
  - Add/Edit inline form
  - Loads `admin.js`

- `admin.js`
  - Admin logic for CRUD operations on JS listings
  - Handles unlock/logout, render table, add/edit/delete, clear all, and JSON export

- `style.css`
  - Shared styles for all pages
  - Hero section, cards, forms, modal, lightbox, footer, responsive behavior
  - Includes admin link hidden/visible states

- `images/dillon-kydd-2keCPb73aQY-unsplash.jpg`
  - Primary image used across hero sections and fallback listing media

## 4. Core Data Model

Listings are stored as JSON objects in `localStorage` (`hh_listings_v1`).

Typical listing shape:

```json
{
  "id": "js-1",
  "title": "Cozy bedsitter near Mtwapa",
  "type": "bedsitter",
  "price": 8000,
  "description": "Compact, secure compound",
  "location": "Mtwapa",
  "lat": 3.9965,
  "lng": 39.718,
  "phone": "0769127791",
  "media": [
    { "type": "image", "src": "images/dillon-kydd-2keCPb73aQY-unsplash.jpg" },
    { "type": "video", "src": "https://.../video.mp4" }
  ]
}
```

Required by UI logic:

- `id`, `title`, `type`

Optional but supported:

- `price`, `description`, `location`, `lat`, `lng`, `phone`, `media`, `image` (legacy fallback)

`type` supports:

- `bedsitter`
- `single`
- `one`

## 5. Storage and Session Keys

### `localStorage`

- `hh_listings_v1`
  - Stores JS-managed listings array used by `rooms.html` and `admin.html`

### `sessionStorage`

- `hh_admin_unlocked`
  - Admin dashboard session unlock flag
- `hh_admin_link_visible`
  - Controls visibility of footer admin shortcut link during current browser session

## 6. Frontend Flow by Page

### 6.1 `index.html`

- Renders a marketing-style hero and static featured cards
- Cards include `data-id` and `data-type` used by modal handlers in `script.js`
- Detail modal and lightbox structures are included directly in page HTML
- Footer contains hidden admin link (`#adminShortcut`) toggled via keyboard shortcut

### 6.2 `rooms.html`

Main functional page with 3 key blocks:

1. Filter controls (`#filter`)
2. Post form (`#addListing`) for creating JS listings
3. Listings area (`#listings`) with:
   - Static cards
   - Dynamic JS card container (`#js-listings`)
   - Card template (`#listing-template`) present but not currently used by script rendering

Also includes detail modal (`#detailsModal`) and map container (`#map`).

### 6.3 `admin.html`

- Starts at login section (`#loginSection`)
- On successful password check, reveals dashboard (`#dashboard`)
- Dashboard tools:
  - Add listing
  - Clear all JS listings
  - Export JSON
  - Logout
- Table rows are rendered dynamically from `hh_listings_v1`

## 7. `script.js` Deep Dive

## 7.1 Global Toggle

- `ENABLE_JS_LISTINGS`
  - `true`: dynamic listings system active
  - `false`: clears JS listings, disables filter, preserves static cards

## 7.2 Class: `ListingManager`

### Constructor responsibilities

- Sets key elements and defaults
- Handles JS listing disable mode
- Runs migration for old location values
- Seeds sample data (if no storage exists)
- Binds listeners and renders listings

### Key methods

- `migrateStoredListings()`
  - Migrates legacy entries matching Nairobi to Mtwapa and normalizes media array

- `initializeSampleData()`
  - Adds starter JS listings on first run only

- `getListings()` / `saveListings(listings)`
  - JSON persistence wrapper

- `createListingCard(listing)`
  - Builds card HTML string from listing object

- `render(filterType = 'all')`
  - Filters static cards in-place
  - Rebuilds JS cards in `#js-listings`

- `addListing(event)`
  - Reads form values, parses media URLs, inserts new listing to storage, rerenders

- `deleteListing(id)`
  - Removes only JS-managed listing by id

- `setupModalListeners()`
  - Delegated click handling for both static and JS cards

- `findStaticListing(id)`
  - Hardcoded data source for static card modal details

- `openModal(listing)`
  - Populates modal text/media/map and shows contact actions

- `renderMediaArea(listing, index)` / `renderGallery(listing)`
  - Manages modal main media and thumbnails

- `showContactOptions(listing)`
  - Builds `Call` and `WhatsApp` action buttons

- `showMapForListing(listing)`
  - Loads map, geocodes if needed, places marker and popup

- `geocodeLocation(location)`
  - Calls Nominatim search endpoint

- Lightbox methods:
  - `openLightbox`, `renderLightbox`, `closeLightbox`, `nextLightbox`, `prevLightbox`

- `locateUserOnMap()`
  - Uses browser geolocation and marks user position

## 7.3 Admin Shortcut on Public Pages

IIFE at end of file listens for `Ctrl + Shift + A`.

Behavior:

- Toggles footer admin link visibility (`#adminShortcut`)
- Persists visibility for session using `hh_admin_link_visible`
- Shows browser alert feedback

## 8. `admin.js` Deep Dive

## 8.1 Security Model (Current)

- Uses client-side constant:
  - `const ADMIN_PASSWORD = 'change-this-password';`
- This is not secure for production because password is visible in source code.

## 8.2 Major Functions

- `getListings()` / `saveListings()`
  - Read/write `hh_listings_v1`

- `renderTable()`
  - Renders all listings into `#listingsBody`

- `showEditor(mode, id)` / `hideEditor()`
  - Controls add/edit form state

- `deleteListing(id)`
  - Confirmation + removal

- `clearAll()`
  - Deletes all JS listings from storage

- `exportJSON()`
  - Generates `listings-export.json` download via Blob URL

- Auth helpers:
  - `unlockAdmin(password)`
  - `isAdmin()`

- DOMContentLoaded init block
  - Wires all button handlers
  - Handles login and logout
  - Delegates edit/delete table actions

## 9. Styling Architecture (`style.css`)

Primary style domains:

- Hero layout and glassmorphism visual treatment
- Shared button system (`.btn`, `.btn-view-details`)
- Form styling (`.form-row`, controls)
- Responsive listing cards (`.listing-card`)
- Modal and detail sections
- Lightbox overlays and navigation
- Footer and hidden admin link states

Important responsive breakpoints:

- `900px`: hero/card adjustments
- `768px`: modal stacks to single column
- `700px`: listing cards switch to single-column mobile layout
- `600px`: smaller modal thumbs and lightbox scaling

## 10. Rendering and Interaction Lifecycle

1. Page loads and `DOMContentLoaded` runs `new ListingManager()`.
2. Listings are loaded from storage or seeded.
3. Static cards remain in DOM; JS cards render into `#js-listings`.
4. Filter changes call `render(filterType)`.
5. Clicking card image/button opens modal with details.
6. Modal may show media gallery, map marker, contact actions.
7. User can post listing via form; new listing saves to storage and appears instantly.

## 11. Known Constraints and Risks

- No backend; all data is browser-local and device-specific.
- Admin password is client-side and easily inspectable.
- Data can be lost when browser storage is cleared.
- Geocoding depends on external service availability.
- Some text/icons appear encoding-garbled in source (`?` style characters), likely due to file encoding mismatch.
- `#listing-template` exists but is currently unused.

## 12. Local Run Instructions

1. Open `index.html` directly in browser, or
2. Serve folder with a static server for cleaner local behavior:

```powershell
# Example (if Python is installed)
python -m http.server 8000
```

Then visit:

- `http://localhost:8000/index.html`
- `http://localhost:8000/rooms.html`
- `http://localhost:8000/admin.html`

## 13. Common Customizations

### Change admin password

- Edit `ADMIN_PASSWORD` in `admin.js`

### Disable dynamic JS listings

- Set `ENABLE_JS_LISTINGS = false` in `script.js`

### Change default contact number

- Update `this.defaultPhone` in `ListingManager` constructor (`script.js`)

### Adjust room types

- Update type options in:
  - `rooms.html` filter/form selects
  - `script.js` `getTypeLabel()`
  - `admin.html` editor select

### Replace hero/listing image

- Add new file under `images/`
- Update `src` references in HTML and `defaultImage` in `script.js`

## 14. Recommended Next Improvements

1. Add real backend (auth + persistent DB) and remove client-side admin password.
2. Replace alert-based UX with in-page toasts/messages.
3. Normalize file encoding to UTF-8 to fix garbled icon text.
4. Add form validation for URL formats and phone numbers.
5. Add automated tests for listing CRUD and render logic.
6. Refactor static listing details to load from unified data source instead of hardcoded map in `findStaticListing()`.

## 15. Quick Troubleshooting

- Listings not appearing:
  - Check if `ENABLE_JS_LISTINGS` is `false`
  - Verify `hh_listings_v1` exists and JSON is valid

- Admin dashboard empty:
  - Confirm listings were created on same browser profile/device

- Map not rendering:
  - Ensure Leaflet script loaded and internet available for tile/geocode requests

- WhatsApp button not working:
  - Check phone format and popup blocking behavior

---

Documentation generated for project in `c:\Users\ADMIN\Desktop\house-hunting`.
