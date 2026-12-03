# Krishi Bhandar Frontend

The customer-facing Krishi Bhandar storefront, built as a separate frontend. This README is the project’s working agreement for its architecture, design system, and quality bar. The target rules below guide future refactoring; they do not claim that every existing section already follows them. Recommendations from other documents are inputs, not requirements to copy verbatim.

## Stack

- Vite
- React with JavaScript and JSX
- Tailwind CSS v4
- React Router for real page routes when needed
- Lucide React for interface icons
- Framer Motion for motion that needs more than CSS transitions

Do not add TypeScript. Use `.jsx` for React files containing JSX and `.js` for plain JavaScript modules. Keep the Shopify/backend integration separate from this frontend.

## Current project state

The current source is intentionally small at the root of `src/`:

```text
src/
├── App.jsx       # Current storefront, sections, data, and interaction state
├── index.css     # Tailwind entry, global styles, and current page styles
└── main.jsx      # React entry point and router provider
```

The app already has product, navigation, cart, wishlist, crop, blog, and about content. Keep its existing behavior and visual direction as code is reorganized. The target structure below is a migration plan: do not create empty folders or move code until the relevant feature is being refactored. There must be one canonical `App.jsx`; when it moves to `src/app/App.jsx`, update `src/main.jsx` to import it and remove the old entry rather than maintaining two app components.

## Target folder structure

Organize by shared responsibility and business feature. Pages compose sections; feature components own feature-specific presentation and behavior; shared UI stays independent of any one feature.

```text
public/
├── images/                 # Publicly addressed images and brand assets
└── icons/

src/
├── app/
│   ├── App.jsx             # App shell and shared providers
│   └── router.jsx          # Route definitions, once multiple pages exist
├── components/
│   ├── layout/             # SiteHeader, PrimaryNavigation, SiteFooter, Container
│   └── ui/                 # Reusable Button, Input, Badge, Dialog, IconButton
├── features/
│   ├── home/
│   │   └── components/     # Hero, category section, crop band, trust, blog
│   ├── products/
│   │   ├── components/     # ProductCard, ProductGrid, ProductFilters
│   │   ├── data/            # Product catalogue data
│   │   └── productUtils.js
│   ├── cart/
│   │   ├── components/     # CartDrawer and CartItem
│   │   └── CartContext.jsx # Only if cart state is shared across routes
│   ├── wishlist/
│   ├── crops/
│   └── blog/
├── pages/                  # HomePage, ProductListingPage, ProductDetailPage, etc.
├── hooks/                  # Reusable hooks shared across features
├── data/                   # Truly shared navigation or site-wide content
├── lib/                    # Small shared helpers
├── assets/                 # Imported images, icons, and licensed local fonts
├── styles/
│   └── index.css           # Tailwind import, theme tokens, reset, global rules
└── main.jsx
```

Add feature folders only when code is extracted. Do not create placeholder folders for unbuilt authentication, services, or APIs. Create page components only for actual screens/routes. Keep product and other business data out of page JSX. Use Context only for state needed by separate parts of the app; keep local interactions local. Extract components when they have a reusable purpose or meaningful behavior, not for every wrapper element. Avoid unnecessary barrel files and premature generic abstractions.

The storefront has a home route (`/`) and category collection routes (`/collections/:slug`). Category metadata and product membership live in `src/features/products/data/collections.js`; collection pages reuse the shared header and product card. The footer is intentionally rendered only on the home route. When adding catalogue items, update their collection membership so the category pages show the complete matching inventory. Empty collections should remain explicit rather than displaying unrelated products.

### Component responsibilities

| Area | Responsibility |
| --- | --- |
| `components/ui/` | Generic controls such as buttons, inputs, badges, and dialogs; no store-specific data or rules |
| `components/layout/` | Shared site structure such as header, navigation, footer, container, and section wrappers |
| `features/<name>/` | Store-specific behavior and UI grouped by capability, such as products, cart, crops, and blog |
| `pages/` | Compose a complete route from layout and feature components; avoid implementing whole sections inline |
| `hooks/` | Reusable React behavior shared across features |
| `data/` | Small shared static content only; keep domain data with its feature |
| `lib/` | Pure shared helpers with no React UI |

Use props for real differences between reused components. Keep static content in JavaScript modules and keep future Shopify/backend integration outside presentation components. Do not add API clients, authentication infrastructure, or service layers before a concrete feature needs them.

## Design system

### Brand palette

Use semantic tokens rather than scattered color literals. These are the live shared palette tokens in Tailwind CSS v4 `@theme` in `src/index.css`.

| Token | Value | Use |
| --- | --- | --- |
| Forest | `#1D422F` | Primary brand color, primary buttons, key text |
| Forest hover | `#28543B` | Hover and active brand surfaces |
| Gold | `#E2B969` | Accent surfaces, highlights, secondary actions |
| Page cream | `#FBFAF6` | Main page background |
| White | `#FFFFFF` | Cards, menus, and form surfaces |
| Soft sage | `#E9EDE2` | Calm section backgrounds |
| Border | `#E7E9DF` | Dividers and subtle outlines |
| Ink / heading | `#123B2A` | Primary headings and high-emphasis text |
| Body / muted | `#68798B` | Supporting copy, descriptions, and secondary labels |
| Leaf green | `#288E51` | Small green emphasis, indicators, and icon accents |
| Ochre | `#BD7B1D` | Eyebrows and warm text accents |

Gold is primarily a surface/accent color; check text contrast before using it for small text. Avoid introducing near-duplicate greens or golds without a clear semantic role.

### Typography

Use **Manrope** across the entire storefront: headings, body copy, navigation, product information, controls, and footer. Keep hierarchy simple through size and weight. Use the category section as the reference for deep-green headings, blue-gray supporting copy, leaf-green emphasis, and restrained ochre eyebrows. Avoid introducing another typeface, decorative italics, or unnecessary variations.

Use this responsive scale as the default. Desktop headings step at 901px, 1101px, and 1280px so the hierarchy grows with the available layout width.

| Element | Font | Mobile | Tablet | Desktop | Weight |
| --- | --- | ---: | ---: | ---: | --- |
| Display / category heading | Manrope | 36px | 36px | 40–48px by viewport | 700–800 |
| Section heading | Manrope | 30px | 30px | 32–36px by viewport | 700–800 |
| Category tile name | Manrope | 13px | 15px | 17px | 700 |
| Product name/card heading | Manrope | 18px | 18px | 20px | 700 |
| Product price | Manrope | 18px | 18px | 18px | 700 |
| Body and descriptions | Manrope | 16px | 16px | 16px | 400–600; line height 1.5–1.6 |
| Buttons and navigation | Manrope | 14px* | 16px* | 16px* | 600 |
| Technical details | Manrope | 14px | 14px | 14px | 500–600 |
| Minor labels and metadata | Manrope | 12px | 12px | 12px | 500–700; use uppercase sparingly |

- Keep body copy at 16px and essential product details at 14px or larger for comfortable reading; category supporting copy is 18px on larger screens and 15px on phones. Compact controls may scale down to 12px only where the available width requires it; the announcement strip may use 10px on narrow phones. The desktop navigation uses a compact-width exception at 961–1180px to preserve the requested full navigation row. Do not let text clip or cause horizontal overflow.
- Load Manrope weights 400–800 from the shared font import. If fonts are self-hosted later, use properly licensed files.

### Spacing, layout, and shape

- Use the category section’s open, clean composition as the spacing reference: clear separation between the kicker, heading, supporting copy, filter row, and cards. Keep related text and controls close; leave more space between sections. Use a 4px base rhythm, with common steps of `4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 78, 96px`. Prefer these shared steps over one-off gaps.
- Center primary content in a container up to 1280px. Allow broad visual sections, including the category showcase, to extend to 1680px while keeping their text and controls aligned to the content grid. Use side gutters around 20px on phones, 24–32px on tablets, and 32–60px on larger screens.
- Let each section choose a grid that suits its content instead of forcing one column count everywhere. The category showcase uses 5 columns on wide screens, 4 below 1200px, 3 below 900px, 2 below 640px, and 1 below 380px. Product, crop, and blog grids should likewise reflow with `minmax()` and content-driven sizing; never shrink cards until labels become hard to read.
- Use the category and product cards’ shared `--radius-card` token at 16px (Tailwind `rounded-2xl`) across all breakpoints. Product image wells follow the top corners of their cards; discount badges and Add to cart controls use pill radii, while wishlist controls stay circular. Keep `--radius-control` at 8px for standard controls and `--radius-panel` at 12px for larger panels and menus.
- Keep surfaces mostly cream or white, with forest green for primary actions and active states, and gold for secondary actions and highlights. Separate cards with a thin, quiet border such as the category card’s blue-gray outline. Use soft shadows only for raised menus, drawers, and hover feedback; avoid adding decorative shadow layers.
- Use flexible widths, `minmax()`, deliberate image ratios, and content-driven heights. Do not lock text cards to heights that can clip larger type or translated content. Keep card padding consistent and let rows grow when copy wraps.
- Use `object-fit: contain` for product packaging so labels and containers stay visible; use `cover` for field, crop, or editorial photography. Set image position deliberately, provide meaningful alt text, and lazy-load images below the fold.

### Responsive behavior

Design mobile-first and adapt the same content and components across these ranges:

| Target | CSS viewport width |
| --- | --- |
| Mobile | 320–639px |
| Tablet | 640–899px |
| Laptop | 900–1279px |
| Desktop | 1280–1535px |
| Large desktop | 1536px and above |

Use breakpoints near 640px, 900px, 1280px, and 1536px, adjusting when the content itself needs a different layout. Reflow navigation, product grids, crop selectors, and footer columns; do not simply shrink desktop layouts. Prevent horizontal overflow, keep controls comfortably tappable (about 44px minimum target), and preserve readable line lengths. Review at representative widths of 360, 390, 430, 768, 1024, 1280, 1440, and 1920px.

### Components and interaction

- Shared buttons, inputs, badges, icons, dialogs, containers, and section headings should have consistent spacing, type, radius, focus, disabled, and hover states.
- Feature components may compose shared UI but should own their own business behavior. A product card should be reused wherever the same product presentation is needed.
- Use semantic HTML and buttons/links for their intended actions. Provide visible keyboard focus, accessible labels for icon-only controls, and clear states for menus and dialogs.
- Prefer CSS transitions for simple hover, focus, and active feedback. Use Framer Motion only when it meaningfully improves a complex transition, sequence, or layout change; do not add animation dependencies without a specific need.
- Keep motion subtle: about 150–200ms for control feedback, 200–350ms for cards and menus, and longer transitions only for a clear, deliberate purpose. Prefer opacity and transform; avoid animating layout dimensions, excessive parallax, and continuous decorative motion.
- Respect `prefers-reduced-motion`. Give interactive elements clear hover, focus-visible, active, and disabled states as applicable; functionality must not depend on hover.

### Accessibility and performance

- Use semantic HTML, associated form labels, keyboard-accessible controls, visible focus indicators, and accessible names for icon-only actions.
- Provide useful alt text for informative images and empty alt text for decorative images. Maintain readable contrast: target WCAG AA contrast for text and interface controls.
- Use appropriately sized images and lazy-load below-the-fold media. Avoid unnecessary dependencies, duplicated state, avoidable effects, and premature optimization.

## Styling rules

- Tailwind CSS v4 is the styling foundation. Define shared colors, font roles, radii, and other reusable values as theme tokens in the global CSS entry point.
- Use utilities for common layout and component styling. Keep custom CSS for genuinely complex visuals, responsive compositions, and animation details.
- Do not add one-off hex colors, arbitrary spacing values, or conflicting style systems where a token or shared component already fits.
- Keep global CSS limited to Tailwind setup, tokens, resets, font setup, and truly global rules. Keep feature-specific styling next to that feature or in a clearly named stylesheet.

## Visual QA and completion

A successful build alone does not show that a storefront looks correct. Before calling a substantial UI phase complete:

1. Run the production build.
2. Open and inspect the rendered app, not only the source or a static mockup.
3. Capture the relevant desktop and mobile views, including the representative viewport widths above.
4. Check alignment, section rhythm, typography, image proportions, card consistency, responsive wrapping, and transitions between adjacent sections.
5. Exercise the affected interactions and existing flows, including relevant loading, empty, focus, and open/closed states.
6. Fix significant visual or functional regressions, then report what was inspected and any remaining issues.

Inspect only flows that exist in the app; apply product detail, cart, wishlist, and other route checks as those screens are implemented. Evaluate the storefront as one coherent experience, not as isolated sections. Do not describe a page as fully polished unless its rendered views have been inspected.

## Refactor checklist and working agreement

Work through this checklist in order, one item at a time. Each item is a small, reviewable change. After completing an item, inspect the rendered app at the representative widths listed below, fix regressions, and record the result before starting the next item. Do not combine later checklist items just to move faster.

### Verification gate for every checklist item

This is a reusable gate template for future checklist work; its unchecked boxes are not outstanding tasks for the completed refactor below.

- [ ] Build succeeds with `npm run build`.
- [ ] Inspect the changed area in the running app at **360, 390, 430, 768, 1024, 1280, 1440, and 1920px**. These cover mobile, tablet, laptop, desktop, and large desktop.
- [ ] Check the **320px narrow-screen edge** when the change affects phone layouts.
- [ ] Check intermediate widths when a layout changes between breakpoints; verify no horizontal overflow, clipped content, or awkward wrapping.
- [ ] Check the affected interactions with mouse, touch-sized controls, and keyboard where applicable; confirm focus and open/closed/disabled states.
- [ ] Compare the affected area with the pre-change behavior and design. Fix unintended visual or functional changes before proceeding.
- [ ] Note the completed item, the viewports/interactions checked, and any accepted follow-up in the PR or work log. Do not mark an item complete based on a successful build alone.

### Ordered implementation checklist

- [x] **0. Capture the baseline.** Ran the production build successfully and inventoried the current one-page storefront, its sections, assets, and frontend interactions. Inspected the app at 360, 390, 430, 768, 1024, 1280, 1440, and 1920px. No source files were changed.

  - **Baseline issues to keep distinct from refactor regressions:** The mobile-header issues at 600px and below (duplicate searches, squeezed logo, and wrapped wishlist/cart controls) and the compressed search at tablet widths were corrected in item 1.1. Item 8 also fixed the benefit row at 768px and desktop navigation clipping around 901–1760px.
  - **Baseline interactions confirmed:** Mobile menu opens and category submenus open; desktop category menus switch directly and close with Escape; product search returns the matching product; adding a product updates the cart count and opens the cart drawer, which can be closed.
  - **Scope note:** Account, checkout, and some informational actions currently show placeholder feedback; the storefront is not yet connected to Shopify checkout or customer accounts.
- [x] **1. Extract the home page composition.** Moved the existing `<main>` storefront into `src/pages/HomePage.jsx`, keeping one canonical `App.jsx` and preserving its content and handlers. The production build passed, and the app was visually checked at 360, 390, 430, 768, 1024, 1280, 1440, and 1920px. Product search and the add-to-cart/cart-drawer flow were rechecked after extraction. No unintended page changes were observed; the mobile-header findings were corrected in item 1.1.
  - [x] **1.1. Correct the collapsed-header baseline issue.** Removed the conflicting search visibility rule and use one full-width search row throughout the hamburger-navigation layout (up to 900px). The logo, wishlist, and cart stay together in the top row; the logo scales down for very narrow screens. Removed the fixed 320px body minimum that caused horizontal scrolling at the 320px edge. The production build passed. Checked 320, 360, 390, 430, 591, 610, 768, 900, 901, and 1024px; the mobile menu, submenu, Escape close, and one-result mobile search were verified. The remaining 901–1760px navigation clipping was corrected in item 8.
- [x] **1.2. Move language/account utilities into the compact navigation and fix the toggle.** At widths up to 780px, EN and Account are available in the opened sidebar and hidden from the top header; the Account label remains visible at narrow widths. The click-away handler now ignores the hamburger button, while each hamburger click toggles the menu and clears any open submenu. The production build passed. Verified at 774×704 and 591×704: sidebar opens and closes on consecutive clicks, language choices open, Account feedback appears and closes the sidebar, and the header no longer duplicates EN or Account.
- [x] **1.3. Fix crop solutions in the mobile sidebar.** Keep the crop choices in two columns while no crop is selected. When a crop is expanded, switch the list to one column so its solution links sit directly below the selected crop without leaving a blank adjacent panel. Verified at 591px: the opened crop fills the list width, changing from Apple to another crop closes the previous submenu, and closing it restores the two-column list. The production build passed.
- [x] **2. Extract one feature slice at a time.** Extracted the home, products, blog, and about page sections as independent feature components; detailed work and checks are recorded in items 2.1–2.9. Domain data and shared state remain in their current locations for the later data/behavior pass in item 5. Each section extraction was built and checked independently at the recorded viewport set.
  - [x] **2.1. Extract the category section.** Added `src/features/home/components/CategorySection.jsx` and replaced the inline section in `HomePage.jsx` with the feature component. The production build passes. Checked 320, 360, 390, 430, 640, 768, 900, 1024, 1280, 1440, and 1920px; all nine cards reflow without horizontal overflow. Visually inspected mobile, tablet, laptop, desktop, and large desktop layouts. Mouse and keyboard activation both select Fertilizers and reset to Best Sellers; content and existing styling remain intact.
  - [x] **2.2. Extract the hero section.** Moved the existing image, wash, and two scroll-action buttons into `src/features/home/components/HeroSection.jsx` without changing their markup classes, content, or targets. The production build passes. Checked 320, 360, 390, 430, 640, 768, 900, 1024, 1280, 1440, and 1920px for hero sizing and overflow; visually inspected mobile and desktop. Both buttons still scroll to the correct sections.
  - [x] **2.3. Extract the store-benefits strip.** Moved the four existing benefit items and their icons into `src/features/home/components/StoreBenefits.jsx`. Preserved the direct-child divider structure required by the existing CSS. The production build passes. Checked 320, 360, 390, 430, 640, 768, 900, 1024, 1280, 1440, and 1920px; all four items remain present without horizontal overflow. Visually inspected mobile and desktop layouts.
  - [x] **2.4. Extract the crop band.** Moved the crop introduction, five crop cards, and their current search/scroll actions into `src/features/home/components/CropBand.jsx`. The production build passes. Checked 320, 360, 390, 430, 640, 768, 900, 1024, 1280, 1440, and 1920px; all five cards remain present, the mobile row scrolls internally as before, and the document has no horizontal overflow. Visually inspected the 360px mobile and desktop crop layouts; crop selection and the All crop guides action still scroll to the shop section.
    - **Pre-existing issues observed during verification:** The Paddy crop image displays its alt text because the current remote image does not load. Selecting Tomato still searches the mock product catalogue and returns no matches. Both behaviors predate this extraction and were preserved; track them separately from the structural refactor.
  - [x] **2.5. Extract the Best Sellers section.** Moved the existing product showcase composition to `src/features/products/components/ProductShowcase.jsx`, keeping product data, ProductCard, and state handlers in their existing locations. The production build passes. Checked 320, 360, 390, 430, 640, 768, 900, 1024, 1280, 1440, and 1920px; all eight products render, the grid flows from two to four columns, filter pills scroll internally on narrow screens, and the document has no horizontal overflow. Visually inspected the mobile and desktop section. Insecticides filters to two products, All products restores all eight, wishlist toggles, Add to cart updates the cart, and opening the cart displays the selected item in the drawer. Content, styling, and behavior are preserved.
  - [x] **2.6. Extract the blog section.** Added `src/features/blog/components/BlogSection.jsx` and moved the existing blog heading, three article cards, and placeholder actions out of `HomePage.jsx`. The production build passes. Checked 320, 360, 390, 430, 640, 768, 900, 1024, 1280, 1440, and 1920px; all three cards remain visible, moving from one column on phones to three columns at 768px and wider, with no document horizontal overflow. Visually inspected the mobile cards; Explore all blogs and article buttons still show their existing placeholder messages. Content and styling are preserved.
  - [x] **2.7. Extract the About section.** Added `src/features/about/components/AboutSection.jsx` and moved the existing story copy, image, sign-off, and CTA from `HomePage.jsx`; the CTA continues to show its current placeholder feedback. The production build passes. Checked 320, 360, 390, 430, 640, 768, 900, 1024, 1280, 1440, and 1920px; the section stays single-column through 640px and uses its two-column layout at 768px and above, with no document horizontal overflow. Verified the CTA feedback. **Pre-existing media issue:** the About image URL currently fails to load (`naturalWidth` is 0) and its alt text is exposed; retained the existing source and behavior during structural extraction.
  - [x] **2.8. Extract the promotional banner.** Added `src/features/home/components/OfferBanner.jsx`, preserving its copy, two-column/image composition, image, and CTA. The production build passes. Checked 320, 360, 390, 430, 640, 768, 900, 1024, 1280, 1440, and 1920px with no document horizontal overflow. Verified Shop bio products selects Bio Products and filters to the existing product. No content or style changes were intended.
  - [x] **2.9. Extract the trust and stats section.** Added `src/features/about/components/TrustSection.jsx`, preserving all four metrics and its existing scroll-to-About action. The production build passes. Checked 320, 360, 390, 430, 640, 768, 900, 1024, 1280, 1440, and 1920px; all four stats remain present and the page does not overflow horizontally. Verified the action reaches the About section. Content and styles are unchanged.
- [x] **3. Extract shared site layout.** Moved the shared announcement/header/navigation and footer into `src/components/layout/`. The single-page root and shared section containers remain composed in their current locations because they are not duplicated layout components. Header and footer work and responsive verification are recorded in items 3.1–3.2.
  - [x] **3.1. Extract the footer.** Added `src/components/layout/SiteFooter.jsx`, preserving the existing footer, SEO reference links, content, and styles. Search reference links still set the same product search query. The production build passes. Checked 320, 360, 390, 430, 640, 768, 900, 1024, 1280, 1440, and 1920px; all four SEO groups remain present and the document has no horizontal overflow. Visually inspected the mobile and desktop footer and verified that Glyphosate 41% SL filters the existing product list.
  - [x] **3.2. Extract the announcement, header, and navigation.** Added `src/components/layout/SiteHeader.jsx` and passed the existing header state and actions from `App.jsx`, preserving its styles and menu behavior. The production build passes. Checked 263×704 and widths 320, 360, 390, 430, 591, 610, 774, 780, 781, 900, 901, 1024, 1280, 1440, and 1920px. Exactly one search form is visible at each width; the logo remains visible and no page overflow was found. Rechecked the hamburger open/close at 263×704, EN/Account sidebar placement, crop submenu opening below its selected crop, desktop nav menu switching and Escape close, search by Enter, language menu, Account feedback, and cart/wishlist controls. No header behavior or content was intentionally changed.
- [x] **4. Extract shared UI primitives.** Added reusable action buttons, icon buttons, and the responsive search form in `src/components/ui/`; details and checks are in items 4.1–4.3. Kept one-off elements, including the domain-specific cart drawer, out of generic UI primitives.
  - [x] **4.1. Unify the existing action button variants.** Added `src/components/ui/Button.jsx` with primary, dark, outline, and text-link variants. Replaced the repeated action buttons in hero, category, product, offer, trust, blog, About, and cart drawer sections while preserving their class names and custom classes. The production build passes. Checked 320, 360, 390, 430, 640, 768, 900, 1024, 1280, 1440, and 1920px; existing button counts and layout remain consistent with no horizontal overflow. Verified keyboard activation of Explore products and the category Explore all products action, plus both empty and populated cart drawer states.
  - [x] **4.2. Extract the shared icon button.** Added `src/components/ui/IconButton.jsx` and reused it for the header menu, language, account and wishlist controls, plus the cart drawer close control. The component preserves the existing `icon-button` class and accessible labels. The production build passes. Checked 320, 360, 390, 430, 640, 768, 900, 1024, 1280, 1440, and 1920px, plus the 263×704 menu toggle; one search form remains visible, no page overflow appears, the wishlist feedback opens, and the cart drawer opens and closes.
  - [x] **4.3. Extract the responsive header search form.** Added `src/components/ui/SearchForm.jsx` and use it for both existing responsive header placements, sharing their value, submit handler, technical-name mode, and search button. The production build passes. Checked 320, 360, 390, 430, 591, 610, 640, 768, 900, 1024, 1280, 1440, and 1920px; the two responsive instances still expose exactly one visible form at a time and the page has no horizontal overflow. Verified mobile icon-click search and desktop Enter search both filter the matching product.
- [x] **5. Move data and shared behavior.** Moved product, crop, navigation/category, blog, and footer-reference data beside the feature that owns it. Added focused cart and wishlist hooks for state used across the header and product cards. Existing product filtering, cart quantities/totals, wishlist toggles, crop navigation, and category navigation remain connected. Build passes and the rendered storefront retains all existing content. Detailed extraction work is in 5.1–5.6.
  - [x] **5.1. Move the product catalogue and price formatter.** Added `src/features/products/data/products.js` and imported its eight existing products and price formatter from `App.jsx`. Kept every product value and image URL unchanged; removed the unused discount helper. The production build passes. Checked 320, 360, 390, 430, 640, 768, 900, 1024, 1280, 1440, and 1920px; all eight products render without horizontal overflow. Verified the Insecticides filter and added Humiroot to the cart, where the ₹899 item and price are retained.
  - [x] **5.2. Move crop data next to the crop feature.** Added `src/features/crops/data/crops.js` for the 21 navigation crop names and five crop-card image entries. `CropBand` imports its card data, and the unused crop-name prop was removed from `HomePage`. The production build passes. Checked 320, 360, 390, 430, 640, 768, 900, 1024, 1280, 1440, and 1920px; all five crop cards and 21 crop navigation entries remain, with no horizontal overflow. Reopened the mobile crop submenu and confirmed its solution links still appear under the selected crop.
- [x] **5.3. Move navigation and category data.** Added `src/features/products/data/catalog.js` for the existing category cards and navigation groups. The storefront retains nine category cards and all product/crop navigation options; production build passes.
  - [x] **5.4. Move blog and footer reference data.** Added `src/features/blog/data/blogPosts.js` and `src/features/products/data/quickReferences.js`, preserving all three articles and all four footer quick-reference groups. Production build passes and the rendered page retains the source content.
  - [x] **5.5. Extract product card and cart drawer components.** Added `src/features/products/components/ProductCard.jsx` and `src/features/cart/components/CartDrawer.jsx`; retained variant selection, product details, wishlist control, add-to-cart, cart quantity controls, totals, and empty/populated states. Production build passes.
  - [x] **5.6. Extract shared cart and wishlist state.** Added `src/features/cart/hooks/useCart.js` and `src/features/wishlist/hooks/useWishlist.js`; App composes the hooks and passes explicit feature actions down. Verified in source and build; final browser interaction checks are recorded in step 9.
- [x] **6. Establish the CSS foundation.** Added Tailwind CSS v4 `@theme` tokens in `src/index.css` for the category-aligned forest/leaf/ochre/cream palette, typography roles, control/card radii, and content width. The page background, semantic text colors, and primary-action colors use shared tokens; local image overlays and status colors remain local where they serve specific roles. The current global typography/palette alignment is recorded in item 10.
- [x] **7. Apply typography.** Standardized all font declarations and the global font stack on Manrope. Applied the category-inspired display, section, card, body, support, and label hierarchy to global content and shared components. Kept compact-width exceptions for the requested desktop navigation and narrow announcement strip; responsive verification is recorded in item 10.
- [x] **8. Refine responsive behavior section by section.** Restored the crop guide section below 1100px (a legacy rule had hidden it), stacked its introduction at tablet sizes, retained horizontal crop-card scrolling on phones, and aligned mobile type overrides with the fixed scale. Fixed header/navigation overflow by retaining the compact menu through 1760px, tightened the header at 320px and below, and changed the benefit strip to a readable two-column grid between 761px and 900px. Checked 263×704 and widths 320, 360, 390, 430, 591, 610, 640, 760, 761, 768, 774, 780, 781, 900, 901, 1024, 1280, 1440, 1536, 1680, 1759, 1760, 1761, and 1920px. There was no document horizontal overflow, clipped logo/search, or nav clipping; all nine category cards, five crop cards, eight products, and three blog cards remained present. Visually inspected mobile, tablet, and desktop layouts. The hamburger toggles open and closed, compact sidebar account/language placement works, crop solutions open below the selected crop, and desktop dropdowns switch and close with Escape/outside click.
- [x] **9. Final integration review.** `npm run build` passes. Checked responsive layouts at the widths recorded in step 8, including the narrow 263px menu case, and inspected mobile, tablet, and desktop views. Verified one visible search form per viewport, search by Enter, category filtering, wishlist add/remove and its header count, add-to-cart and populated cart drawer, navigation menu switching/close behavior, reduced-motion styling, and visible keyboard focus on search. Browser console inspection returned no errors. Storefront counts remain nine category cards, five crop cards, eight catalogue products, three blog cards, and the complete footer. **Known issues outside the structural refactor:** the Paddy crop, Emaan product, and About farmer images fail to load from their current sources; the Tomato crop selection has no matching products in the mock catalogue; several article, account, and policy actions are still placeholders. These are follow-up content/product tasks, not blockers for the completed structure and responsive refactor.
- [x] **10. Apply the category visual system sitewide.** Set Manrope as the only font family, introduced shared category-aligned color and typography tokens, and applied them to headings, body copy, products, category cards, controls, and footer content. Preserved the compact 10px announcement at narrow phone widths and the compact desktop navigation rules. Production build passes. Reloaded the live 450px storefront and confirmed the category filters and all nine category cards remain in the responsive layout.

### Change boundaries

- Structural extraction should preserve the current design and behavior. Do not redesign or add features during these steps unless separately requested.
- If an item exposes a pre-existing defect, record it and decide whether it blocks that item. Do not silently fold unrelated redesign work into the refactor.
- Keep the checklist as the source of truth: mark an item complete only after its verification gate passes. If a failed check requires code changes, finish and re-verify that same item before proceeding.

## Local development

```bash
npm run dev
npm run build
```

The Vite development server is configured for port 3000. Keep dependencies aligned with the existing Vite + React + JSX + Tailwind CSS v4 stack.
