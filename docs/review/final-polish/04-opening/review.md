Item 4 removes the central dark scrim and the footer card. The Gate now keeps its soft full-viewport gradient after warm-up, with small text controls and the explanatory note placed directly on the page. Both Gate screenshots were inspected. Contrast remains readable on the dark palette and there is no box behind the footer.

Verification passed with 64 tests, lint, and production build. The first test run caught a stale forced-colors selector for the removed scrim. That selector was removed and the full check then passed.
