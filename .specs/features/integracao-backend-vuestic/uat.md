# Manual UI Acceptance Checks

These checks cover browser-rendered properties that Vitest + Vue Test Utils cannot measure reliably. Per `.specs/STATE.md` AD-001, they are manual acceptance checks and are not automated gates.

## 375 px responsive geometry

1. Start the app and authenticate, then set the browser viewport to exactly 375 px wide.
2. Visit the dashboard and each create/lookup route.
3. Confirm that only the compact header/navigation is visible and that all five destinations remain readable and keyboard reachable.
4. Confirm that every create/lookup form is one column, content stays inside the viewport, and the document has no horizontal overflow (`document.documentElement.scrollWidth <= document.documentElement.clientWidth`).

## Accessibility rendering

1. Traverse login, navigation and every form using only Tab and Shift+Tab; confirm the focused control always has a visible outline.
2. Trigger validation and pending states; confirm alert/status text remains visible independently of color and disabled actions remain recognizable.
3. In browser accessibility tooling, confirm accessible names for all inputs, textareas, selects and buttons.
4. With browser contrast tooling, inspect normal, error, disabled and focused states against their actual computed backgrounds and confirm the applicable WCAG contrast thresholds.

Automated component coverage verifies the responsive state exposed in the DOM, accessible names, focus movement, alert/status roles and native disabled semantics. Actual geometry, overflow and computed contrast remain the manual checks above.
