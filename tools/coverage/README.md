# Authored app coverage

With Node 24:

```sh
npm ci --prefix tools/coverage --ignore-scripts --no-audit --no-fund
npm run coverage
```

The report counts lines and branch alternatives in all six authored game
modules. It instruments TypeScript before emission, then runs the original
campaign, input, progress and simulation suites plus an app entry test.
The app test uses DOM, Canvas and storage doubles to exercise real game
handlers; it does not measure browser layout or captured pixels.

The static Pages build does not run local preview or capture tooling.
Styles, declarations, assets and tooling are not part of the app metric.
This is a report, not a coverage threshold gate.
