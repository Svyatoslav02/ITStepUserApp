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

4. `npm ci` creates `.env` from `.env.example` automatically when `.env` is missing, and keeps an existing `.env` untouched. Set `EXPO_PUBLIC_CITY_API_URL` to the Django server address ending in `/api` (for example, `http://10.0.2.2:8000/api` in an Android emulator). On a physical phone, use your computer's LAN IP and allow that IP in `server/.env`. Add your own OpenWeather API key only if you want live weather; city and place data come from the API.

5. Start Expo and scan the QR code with Expo Go:

   ```bash
   npx expo start
   ```

## Environment variable note

`.env` is local and must not be committed. Expo embeds `EXPO_PUBLIC_` values in the client bundle, so these values are visible to app users; do not use this mechanism for private credentials. A weather API key was previously committed in the repository history. Revoke that key and use a new one.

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
