# Application test report · issue #89

**Run on 18 December 2026** with Node.js 24.21, Expo SDK 53, Python 3.14 and Django 6.1.4 on Windows. The three pull requests share base `16c52b3`. The combined run used an isolated local checkout. No changes were merged into `main`.

## Automated checks

| Checkout | Jest | Django | Client line coverage |
| --- | ---: | ---: | ---: |
| #89 on the base commit | 106 passed in 18 suites | 27 passed | 61.74% |
| #89 with [catalog #90](https://github.com/Svyatoslav02/ITStepUserApp/pull/90) and [review #91](https://github.com/Svyatoslav02/ITStepUserApp/pull/91) | 112 passed in 20 suites | 28 passed | 68.62% |

Coverage includes `App.js` and all JavaScript under `src`. Earlier reports counted only eight selected files. Django system checks passed and no model changes were missing migrations. Expo exported web assets and Hermes bundles for Android and iOS from the reviewed client.

New tests cover permission changes, GPS timeout, delayed responses, event dates and filtering, place details, retries, saved places, sharing, suggestion submission, city-specific IDs, empty results and language fallback. Network and device functions in the client tests use mocks.

## Manual checks with the combined app

Expo Web ran against a local Django test database. Screen widths included 320, 360 and 1280 pixels.

| Area | Observed result |
| --- | --- |
| Launch and navigation | Selected Ivano-Frankivsk, Kyiv and Lviv. The last city reopened on reload. Visited all six tabs and returned from details and forms. |
| Catalog | Compared all 39 places and 13 lodging records with their detail responses. All 52 first-photo URLs returned image data during the check. Spot-checked the rendered cards. |
| Search and favorites | A mixed-case search in Lviv returned two cathedrals. An unmatched query showed an empty state. Clearing restored five places. Saved two lodgings, filtered by hostel, opened details and removed both. |
| History, events and weather | Kyiv displayed its history and an empty event schedule. The weather endpoint returned numeric temperatures for all three cities. |
| Day plans | Created an empty plan, added Golden Gate and Saint Sophia Cathedral, changed order and duration, and reloaded. The two stops retained 95 minutes in total and a straight-line distance of about 439 m. Removed a stop and deleted the test plan. |
| Missing coordinates | Found an incorrect 800 m fallback. After the fix in #91, a route with a missing coordinate showed an unknown distance. Added regressions for missing, offline and recovered positions. |
| Offline and retry | Stopped the local API, reloaded with a saved city, created a plan offline and reopened it after another reload. Restarted the API and recovered the catalog with the retry button. |
| Feedback | Verified required rating and a successful synthetic review in the local UI. API checks returned 400 for invalid data, 201 on creation, 200 with the same receipt on retry and 409 for conflicting reuse of the ID. |
| Suggestions | Checked required fields and the demo confirmation. The optional standalone suggestion endpoint was unset. Its network path was tested with mocked responses. |

## Reproduce

After installing the [project prerequisites](../README.md), run the following in `Client`.

```sh
npm ci
npm run test:ci
npx expo export --platform all --max-workers 2
```

Run these checks in `server` with the project virtual environment active. Django creates its own test database.

```sh
python manage.py check
python manage.py makemigrations --check --dry-run
python manage.py test
```

For manual testing use a separate local database, apply migrations and run `python manage.py seed_city_data`. A new import can replace manually edited catalog data. Start Django and point `EXPO_PUBLIC_CITY_API_URL` at its `/api` path before running `npx expo start --web`. Live weather requires the server-side weather key.

## Remaining checks

- On Android and iOS, verify safe areas, system Back where supported, GPS permission prompts and recovery through Settings, Maps handoff and the native share sheet. No physical device or emulator was used.
- External image availability can change. Legacy lodging entries 104 and 109 still lack confirmed coordinates. Check those addresses with the venues.
- Expo Web emitted a non-blocking `pointerEvents` deprecation warning during navigation.
