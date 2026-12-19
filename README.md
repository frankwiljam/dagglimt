# Dagglimt

A Swedish household calendar with event review, duplicate detection, birthdays and calendar export. The sample household uses fictional names. Some event rules depend on the two example child names. See [architecture](docs/ARCHITECTURE.md) before adapting them.

## Local setup

Use Node.js 22.12+ with npm. The SQLite dependency may require native build tools.

```sh
npm ci --install-links
npm run check
mkdir data
npm start
```

Open http://127.0.0.1:3001. Keep the SQLite database and backups private. The application has no built-in access control. Use an authenticated HTTPS reverse proxy on a trusted network for phone access. If using Docker, publish the port on loopback only and persist /data.

AI extraction is optional. Setting OPENAI_API_KEY allows submitted material to be sent to OpenAI for processing and may incur charges. Use synthetic material for testing. Leave OPENAI_ADMIN_KEY unset to keep organization billing access disabled. Review calendar entries before exporting them to an external calendar.

## Android

Open the android folder in Android Studio with JDK 17, Gradle 8.9 and Android SDK 35. With Gradle installed, run `gradle :app:assembleDebug` inside that folder. There is no bundled signing key or Gradle wrapper.

Enter the HTTPS origin of the server. The launcher saves the address privately and opens a Custom Tab or the default browser. Return to the app to change or forget the address. Browser history and cookies are managed separately by the browser.
