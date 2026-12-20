# Quality audit 2.3

Player names are escaped at HTML text and quoted attribute sinks. This is a targeted DOM injection fix, not a comprehensive security audit. Competitive turns receive separate generated questions; random questions can coincide. All accepted answers count toward final scores, including partial rounds; unequal turn counts are disclosed.

Run `npm ci`, `npm test` and `npm run test:e2e` after installing Playwright and axe development dependencies. Browser checks do not prove full WCAG compliance. Local Lighthouse 13.9.1 audits on 20 December 2026 returned 100/100 in all five categories on both mobile and desktop for the setup page. These results are environment-dependent. No runtime dependencies are introduced.
