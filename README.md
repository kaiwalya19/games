# Kaiwalya Games — Snake

A responsive, offline-friendly Snake game for browsers, plus an Android WebView wrapper.

## Play in a browser

Open the GitHub Pages site after enabling Pages:

`https://kaiwalya19.github.io/games/`

In the repository, go to **Settings → Pages → Deploy from a branch**, select `main` and `/(root)`.

## Game controls

- Browser: Arrow keys or WASD on desktop; the on-screen direction pad or swipes on mobile.
- Android app: Tap the board to start, pause, resume or retry; swipe on the board to steer.
- The browser version includes Easy, Normal and Fast difficulty settings.
- Best score is stored locally on the device/browser.

## Android app

The native Android shell loads the same Snake game from local app assets. Gameplay works offline and the app requests no network permissions.

- Package name: `com.kaiwalyaai.games.snake`
- App name: Snake by Kaiwalya
- Minimum Android: 7.0 (API 24)
- Target Android: 16 (API 36)
- Main source: `app/src/main/java/com/kaiwalyaai/games/snake/MainActivity.java`
- Bundled game: `app/src/main/assets/game/`

### Build locally

Use the checked-in Gradle Wrapper so local and CI builds use the same Gradle version. Requires JDK 17 and Android SDK Platform 36.

Windows PowerShell:

```powershell
.\\gradlew.bat :app:assembleDebug :app:assembleRelease :app:bundleRelease
```

macOS/Linux:

```bash
./gradlew :app:assembleDebug :app:assembleRelease :app:bundleRelease
```

### Build APK and AAB with GitHub Actions

Every push to the Android project starts the workflow **Build Snake Android app**.

1. Open the repository's **Actions** tab.
2. Select the latest **Build Snake Android app** run.
3. Download the `snake-android-build-...` artifact.
4. The debug APK is for device testing. It is signed with the standard Android debug key.
5. The release APK and AAB are unsigned unless an upload keystore is configured. An unsigned AAB is not accepted by Google Play.

The workflow targets API 36, the current target required for new Google Play submissions as of August 31, 2026.

### Configure a private Play upload key

Do not commit a keystore or passwords to this repository.

Generate an upload key on a trusted computer:

```bash
keytool -genkeypair -v -keystore snake-upload-key.jks -alias snakeupload -keyalg RSA -keysize 2048 -validity 10000
```

Add these four repository Actions secrets under **Settings → Secrets and variables → Actions**:

- `ANDROID_KEYSTORE_BASE64`: base64-encoded contents of the JKS file (`base64 -w 0 snake-upload-key.jks` on Linux; use `[Convert]::ToBase64String([IO.File]::ReadAllBytes("snake-upload-key.jks"))` in PowerShell).
- `ANDROID_KEYSTORE_PASSWORD`: keystore password.
- `ANDROID_KEY_ALIAS`: `snakeupload` (or the alias you chose).
- `ANDROID_KEY_PASSWORD`: key password.

After these secrets are configured, run the workflow manually from **Actions → Build Snake Android app → Run workflow**. It will create a release-signed APK and AAB. Back up the keystore and passwords securely; they are needed for future updates.

### Install the debug APK

Download the debug APK artifact, transfer `app-debug.apk` to your Android phone, allow installation from that source, and install it. The debug package ID has the `.debug` suffix so it can coexist with a future Play Store release.

## Privacy

Snake does not use ads, analytics, accounts or third-party tracking SDKs. It does not request the Internet permission. The best score is saved locally on the device using WebView local storage and is not sent to a server.

Privacy policy: `privacy.html`

## Play Store checklist

Before submission:
- Configure a private upload key and generate a signed AAB.
- Create the game in Play Console using package name `com.kaiwalyaai.games.snake`.
- Complete the Store listing, content rating and Data safety declarations.
- Add the hosted privacy policy URL: `https://kaiwalya19.github.io/games/privacy.html`.
- Supply the required 512×512 high-resolution icon and at least two gameplay screenshots.
- Test the signed release on real Android devices before production rollout.
