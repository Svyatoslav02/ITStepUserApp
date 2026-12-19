# ITStepUserApp

React Native app built with Expo. To run it from a fresh clone:

1. Install Git and Node.js (npm is included with Node.js).
2. Clone the repository and open the client folder:

   ```bash
   git clone https://github.com/Svyatoslav02/ITStepUserApp.git
   cd ITStepUserApp/Client
   ```

3. Install the locked dependencies:

   ```bash
   npm ci
   ```

4. `npm ci` creates `.env` from `.env.example` automatically when `.env` is missing, and keeps an existing `.env` untouched. Set `EXPO_PUBLIC_CITY_API_URL` to the Django server address ending in `/api` (for example, `http://10.0.2.2:8000/api` in an Android emulator). On a physical phone, use your computer's LAN IP and allow that IP in `server/.env`. The app uses this API for both the catalog and optional live weather.

5. Start Expo and scan the QR code with Expo Go:

   ```bash
   npx expo start
   ```

## Languages and place photos

After updating an existing **local development** database, run `python manage.py seed_city_data` from `server/` with the server's virtual environment active. This syncs the sample catalog with `server/data/city_data.json`, including English descriptions and gallery URLs. It replaces catalog edits and removes places missing from the sample data.

Use **EN** or **UA** in the header to switch languages. The app remembers the choice on this device. The same place IDs are used in both languages, so saved places, plans and reviews stay linked. Reviews and custom plan names retain their original text.

Tap a place photo to view it full screen. Use the arrows or swipe to browse, then pinch, double-tap or use the zoom buttons to enlarge it. Drag a zoomed photo to pan. Photos load from external sources. If only one photo is available, the viewer hides the arrows.

## OpenWeather key rotation and setup

The OpenWeather account owner must revoke the key exposed in Git history. The server rejects its SHA-256 fingerprint locally. That check cannot invalidate the key at OpenWeather.

1. In [OpenWeather API keys](https://home.openweathermap.org/api_keys), identify the exposed key (SHA-256 prefix `832065bfa6a7`). Create a replacement if needed, then delete the exposed key and confirm it is gone. [OpenWeather requires one active key](https://openweathermap.org/faq).
2. Set `OPENWEATHER_API_KEY` only in the server environment or the ignored `server/.env` file and restart Django. Leave the tracked example blank. Never paste a key into a pull request or issue.
3. Remove the old weather variable from local client environments and rebuild any distributed clients. [Expo embeds public variables in the app](https://docs.expo.dev/guides/environment-variables/).

`GET /api/weather/?city=Київ` uses the catalog coordinates for that city. Django caches successful results for ten minutes. Without a usable key, the endpoint returns HTTP 503 and the catalog remains available.

## Automated tests

Use Node.js 22, as in CI. From `Client`, install dependencies with `npm ci`, then run:

```bash
npm test
```

`npm run test:watch` reruns tests while editing. `npm run test:ci` runs once in CI mode and writes coverage to `Client/coverage/` (ignored by Git). Neither command starts Expo or requires an API key, emulator, or network connection during tests.

Tests live in `Client/__tests__/`, grouped into `services/`, `utils/`, and `components/`; `App.test.js` covers startup and favorite persistence through app state. Use `*.test.js` for new tests. The `jest-expo` preset matches Expo SDK 53, and React Native Testing Library tests component behavior. AsyncStorage uses its official in-memory mock; service requests in hook tests use Jest mocks. Tests do not read or change the device's saved data.

The initial suite checks saving/loading/removing favorites, duplicate prevention, malformed data and storage errors, city service results, place request errors and retry, stale responses, map/share actions, distances, and shared loading/error/empty views. Navigation and unrelated screens are mocked in the App tests; these are unit/component tests, not end-to-end device tests. Coverage reports the selected services, utilities and shared state components configured in `Client/jest.config.js`, not the entire application.

## Pull request checks and merge protection

`.github/workflows/ci.yml` runs the **Unit tests** job for PRs targeting `main` when opened, reopened, updated, or marked ready. It also supports merge queues. CI installs the lockfile with `npm ci`, runs `npm run test:ci`, and uploads coverage as the `test-coverage` artifact. Failures propagate to the PR's **Checks** tab; there is no `continue-on-error` or empty-suite bypass.

Repository settings are separate from the workflow file. A repository administrator must finish the following after pushing this branch:

1. Open a PR targeting `main` and confirm **CI / Unit tests** passes in **Checks**.
2. In **Settings → Branches**, edit the existing protection rule for `main` (or its existing ruleset under **Settings → Rules → Rulesets**).
3. Enable **Require status checks to pass before merging** and select **Unit tests**, provided by GitHub Actions. Keep existing review, code owner, and other protection requirements. Optionally require the branch to be up to date. Save the rule.
4. On a temporary PR branch, make one assertion fail and push it. Confirm that **Unit tests** fails and merge is blocked by that required check. Fix the assertion, push again, and confirm the check passes. Do not merge the intentional failure.

Until the actual PR run and required-check rule are verified on GitHub, the CI/merge-protection acceptance criteria are not fully validated. Do not close issue #46 based only on a local passing run.

## City catalog API

The Django API and PostgreSQL setup live in `server/`. Install Python 3.12 or newer, then from that folder copy `.env.example` to `.env`, start PostgreSQL, and initialize the catalog:

```bash
docker compose up -d db
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py seed_city_data
python manage.py createsuperuser
python manage.py runserver 0.0.0.0:8000
```

The admin panel is at `http://127.0.0.1:8000/admin/`; the public catalog API is under `/api/` (`cities/`, `categories/`, `places/?city=Київ`, `hotels/?city=Київ`, `history/?city=Київ`, and `city-content/?city=Київ`). `python manage.py seed_city_data` imports the current app catalog and can be rerun to refresh it. SQLite is used if `DB_HOST` is unset; set the variables in `server/.env` to use the bundled PostgreSQL service. To use the API from an Android emulator, set `EXPO_PUBLIC_CITY_API_URL=http://10.0.2.2:8000/api` in `Client/.env`; on a physical phone, use the computer's LAN IP and add that IP to `DJANGO_ALLOWED_HOSTS` in `server/.env`.

### City guides and appearance

After pulling the updated catalog, run `python manage.py migrate` and `python manage.py seed_city_data` from `server/` and reload the app. It refreshes the managed places, lodging, history and event data. The picker includes Ivano-Frankivsk, Kyiv, Lviv, Odesa and Chernivtsi. City and theme selections are local to each device. The header sun or moon switches the palette. The initial choice follows the system.

Ivano-Frankivsk listings include material from the [city tourist portal](https://iftravel.com.ua/places/what-to-see/), [Ivano-Frankivsk Atlas](https://ivanofrankivskatlas.com/uk/mistsia/), [city parks service](https://recreation.if.ua/) and [IFCity calendar](https://www.ifcity.if.ua/events/2027-01/). Details link to individual sources. Photos load over the network. Check opening hours with venues before a visit.

Other new place entries link to their photo sources on the [Kyiv](https://guide.kyivcity.gov.ua/places), [Visit Kyiv](https://visitkyiv.com/uk/), [Lviv](https://lviv.travel/ua/places), [Odesa](https://odesa365.omr.gov.ua/locations/map) and [Chernivtsi](https://travel.chernivtsi.ua/map) tourism portals and the [Odesa Opera](https://operahouse.od.ua/). Event dates come from the linked programs. The app hides expired events, so refresh the seed for later dates.

### Reviews in the app

Apply the Django migrations before opening a place or a hotel. Use **Написати відгук** to give it 1–5 stars and leave a comment. The name is optional. Everyone using the same Django database sees published comments. Catalog cards show the average, count and most recent excerpt. The full text appears on the details screen. Running the seed again preserves reviews for entries with the same city, type and ID.

The guest endpoint `/api/community-reviews/?city=Київ&id=201` supports GET (including an optional `offset`), POST (publish or edit) and DELETE (remove your review). The client saves a random per-entry edit key locally before the first write. Only its digest is kept in Django. Clearing app data or changing browsers loses editing access. There is no account recovery or guarantee of one review per person. Staff can remove reviews in Django admin. Use HTTPS outside local development.

### Google Maps reviews

The place screen always offers a Google Maps link. To also display reviews from Google inside the app, configure a server key for [Places API (New)](https://developers.google.com/maps/documentation/places/web-service/get-api-key). Check [billing and quotas](https://developers.google.com/maps/documentation/places/web-service/usage-and-billing) before enabling it. Restrict the key to that API and, where supported, your server's egress IPs. Set `GOOGLE_PLACES_API_KEY` in the ignored `server/.env`, then restart Django and reopen the place. Keep this key out of Expo and Git.

The client calls `GET /api/place-reviews/?city=Одеса&id=401` only when someone requests reviews. The server uses a verified `googlePlaceId` from the entry's extra fields when available. Otherwise it searches by name and address and checks the result against the catalog coordinates. Uncertain matches use the Maps link. The endpoint limits requests to 30 per minute per Django cache instance. Set provider-side quotas for the deployment.

The app shows up to five relevant reviews with Google Maps and author attribution. Reviews and ratings from Google are never seeded or cached by the server. Before public distribution, review the [Google attribution, terms and privacy requirements](https://developers.google.com/maps/documentation/places/web-service/policies).

## Feedback submissions

Run `python manage.py migrate` after updating the server. The contact form uses the same `EXPO_PUBLIC_CITY_API_URL` as the catalog and sends JSON to `POST /api/feedback/`. Successful delivery means the submission was saved in the database; it does not send email. There is no public list or detail endpoint.

Staff with feedback permissions can open **Зворотний зв’язок → Звернення** in `/admin/`. Submissions contain the topic, message, reply contact (except anonymous app reviews), rating or suggested place details, and timestamps. Staff can filter/search them, update their processing status, and keep internal notes. Submitted content is read-only.

The endpoint accepts `submissionId` (UUID), `topic` (`bug`, `place`, `review`, or `other`), and a 10–1000 character `message`. Non-review topics require `replyContact` (email or phone, up to 254 characters). Reviews require an integer `rating` from 1 to 5 and do not retain a reply contact. Place suggestions require `place.name` and `place.city`; `place.address` and bug `screen` are optional (up to 200 characters). Unknown fields and invalid types are rejected.

The API returns `201 {"id": "..."}` when saved or `200` with the same receipt for an unchanged retry. The client reuses the same UUID after a connection error or timeout to prevent duplicate submissions. Changing the draft creates a new UUID. Other responses are `400` (invalid data), `403` (unapproved browser origin), `409` (UUID reused for different content), `413` (body over 16 KiB), `415` (non-JSON), `429` (rate limited), or `503` (storage unavailable).

This is a stateless anonymous endpoint: the client omits cookies, the endpoint does not use session authentication, and only this JSON endpoint is CSRF-exempt. Django admin retains its authentication, permissions and CSRF protection. Browser origins must be same-origin or explicitly allowed in `CORS_ALLOWED_ORIGINS`; native clients may omit `Origin`. Submitted strings are stored through the ORM and rendered as escaped text in admin, never as HTML or SQL.

The default limit is five new submissions per client address per ten-minute window. Counters live in the shared database and use a salted client-address hash, not raw IP addresses; stale counters are removed as new submissions arrive. Production deployments should use PostgreSQL, HTTPS, a private `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=false`, explicit allowed hosts/origins, and gateway request limits. If a reverse proxy is used, configure it to supply the real trusted `REMOTE_ADDR`; arbitrary `X-Forwarded-For` headers are not trusted by the app. Application throttling is not a substitute for gateway-level abuse protection.

Run server checks with `python manage.py test`; client tests with `cd Client` and `npm test`. Both suites are included in CI. Test the contact form locally with a running backend, then verify the saved row in admin. No `error@example.com` demo behaviour remains.
