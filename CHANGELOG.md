# Changelog

## 2.3.0

- Escape player-controlled HTML in all score and results templates.
- Protect session configuration snapshots and validate challenge names.
- Generate a new challenge for each competitive turn.
- Disclose unequal turns at expiration or completion. All accepted answers count.
- Reduce repeated DOM rendering, improve focus and progress labels.
- Add regression tests and browser audit configuration.
- Add the ALEDEV SVG favicon and resolve the local missing-resource console error.
- Verify 171 native tests and 10 Chromium browser tests locally.
- Record local Lighthouse 100/100 results across all five categories on mobile and desktop.
- Add browser CI and document the minimum development Node.js version.
