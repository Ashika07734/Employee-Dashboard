# Employee Insights Dashboard

This logic-heavy assignment showcases mastery over React's DOM rendering cycle, state synchronization, Custom Data Virtualization, and Canvas manipulation without relying on excessive third-party UI configurations like MUI or Chart.js.

## Features implemented
- **Secure Authentication**: Global contextual auth persisting via localStorage.
- **High-Performance Grid**: Calculates DOM node visibility manually via a custom virtualization implementation handling massive row counts gracefully.
- **Identity Verification**: Captures web stream photos to `<canvas>`, overlays user pointer events for a signature, and uses a 2D context to merge them into a single Base64 blob.
- **Data Analytics**: A mathematical approach to rendering dynamic SVG charts strictly using raw `<svg>`, `<rect>`, and `<text>` nodes without external libraries.
- **Geomapping**: Maps hardcoded city coordinates back utilizing React Leaflet.
- **Advanced Search & Filtering**: Real-time name/ID search and city-based filtering perfectly integrated with the virtualized scroll logic.
- **Micro-Animations & Polished UI**: Humanized the interface with letter-avatars, custom badges, and smooth transitions using standard Tailwind CSS.

## 🚨 INTENTIONAL BUG DOCUMENTATION 🚨

Per the assignment's explicit hard constraints, this repository contains **exactly one** intentionally introduced vulnerability / logic bug.

- **Vulnerability Type**: Resource / Memory Leak (Hardware level).
- **Location**: `src/pages/Details.jsx` inside the `useEffect` hook handling `navigator.mediaDevices.getUserMedia`.
- **Description**: 
  When the user accesses the "Identity Verification" details page, the application explicitly requests access to the user's camera to render a `mediaStream`. However, when the component unmounts (i.e. if the user clicks the "Back" button or navigates away via the Router), the cleanup function in the `useEffect` hook intentionally **DOES NOT** call `track.stop()` on the stream's tracks. 

- **Consequence**:
  The browser's memory and the user's hardware (webcam) remain continuously active in the background. The webcam indicator light stays on, leading to severe privacy regressions and memory bleeding over time.

- **How to verify**:
  1. Open the application and login.
  2. Navigate to an Employee Details screen (Camera turns on).
  3. Notice your hardware webcam light activates.
  4. Manually navigate back to `/list` or `/analytics`.
  5. The webcam light will remain distinctly powered on despite being unmounted from the DOM.

## Advanced Search & Filter Integration
The dashboard now includes a "Humanized" filtering layer. Even with Search and City filters active, the **Custom Virtualization** math remains efficient.
- **Unified Logic**: Filtering happens before virtualization, ensuring the scrollbar and row positions always match the current visible set.
- **Interactive UI**: Includes search clearing and polished empty states for no-match results.

## Virtualization Math Technical Explanation

The "List Page" utilizes hand-rolled virtualization to ensure high framerates regardless of mock data size. The logical flow operates by defining mathematical boundaries instead of manipulating actual DOM nodes off-screen.

1. **Height Calculation**: Total height is evaluated strictly as `totalItems * ROW_HEIGHT`. This tricks the browser into creating an appropriately sized scrollbar, without the DOM nodes actually existing yet.
2. **Positional Boundaries**: While scrolling, `Math.floor(scrollTop / ROW_HEIGHT)` yields the first visible index (`startIndex`).
3. **Viewport Size**: The container dynamically assesses the absolute visible lines via `Math.ceil(viewportHeight / ROW_HEIGHT)`.
4. **Windowing Technique**: The application slices the original massive array utilizing `data.slice(Math.max(0, startIndex - BUFFER), endIndex + BUFFER)`.
5. **Absolute Translating**: The elements that are rendered aren't physically appended to the end of a list. Rather, they are given an absolute positioning of `top: actualIndex * ROW_HEIGHTpx`. 

This mechanism enables seamless interaction simulating 10,000+ elements when only 15 exist in reality.

## Quick Start
```bash
npm install
npm run dev
```

### Note on City Mapping
Because no specific geospatial mapping API was mandated to convert standard city string names such as "Mumbai" or "Pune" into exact Longitude/Latitude pairs, an internal fallback Dictionary `CITY_COORDINATES` executes the translations instantly inside the Data Analytics page for quick testing. All assets rely strictly on raw utility CSS.
