# Decisions Log

## 2026-12-09
### Refactor Panel Layout Logic into Custom Hook

- **Context**: `App.tsx` contained significant logic for managing the resizable sidebar (ORBAT tree) and bottom panel, including state, mouse event listeners, and manual Cesium resize triggers. This made `App.tsx` harder to maintain and focused less on top-level composition.
- **Decision**: Extract resizing state and mouse event logic into a dedicated `usePanelLayout` hook.
- **Implementation**:
    - Created `src/hooks/usePanelLayout.ts` to encapsulate:
        - `treeWidth` and `telemetryHeight` state.
        - `isResizingTree` and `isResizingTelemetry` flags.
        - `handleMouseMove` and `handleMouseUp` event listeners.
        - `triggerCesiumResize` logic to ensure the globe remains responsive during layout changes.
    - Refactored `src/App.tsx` to use the new hook.
    - Maintained all existing behavior, including width/height constraints and the `userSelect: none` optimization during resize.
- **Consequences**:
    - `App.tsx` is cleaner and focused on component composition.
    - Panel layout logic is now reusable if other top-level layouts are needed.
    - Improved readability and separation of concerns.
