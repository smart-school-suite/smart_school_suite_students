# Push notifications (Firebase Cloud Messaging)

The SSS Student app receives push notifications through Firebase Cloud
Messaging (FCM) on Android and iOS (FCM delivers to iOS through APNs). This
document covers the mobile side. The Laravel side (device tokens, sending,
preferences) is described in the API repo's `docs/notifications.md`; how
the two connect is under [Server connection](#server-connection).

- Firebase project: `smartschoolsuite-60e0b`
- Android package / iOS bundle id: `com.schoolsmartsuite.student`
- Android notification channel: `sss-general` ("School updates")

## How it fits together

```
index.js                      registers the FCM background handler, then starts Expo Router
app/appContent.jsx            mounts <PushNotificationsBridge />
components/PushNotificationsBridge.jsx
    sign-in   -> registerForPushNotifications()  (permission + token)
    sign-out  -> unregisterPushNotifications()   (remove token)
    message   -> refresh the notifications list (react-query ["notifications"])
    tap       -> router.push(route) once signed in and navigation is ready
services/push/
    index.js                  public interface (import from "services/push")
    pushService.js            permission, token, incoming notifications, taps
    background.js             FCM messages while the app is in the background or quit
    payload.js                one shape for every source, duplicate key, tap route  (pure)
    dedupe.js                 "already shown?" memory, persisted                     (pure)
    tokenSync.js              token storage + the adapter that sends it to the API
    deviceApi.js              that adapter: POST student/devices, student/devices/unregister
    firebase.native.js        the only file using @react-native-firebase/messaging
    firebase.js               web stub
    localNotifications.native.js  expo-notifications: channel, permission, showing, taps
    localNotifications.js     web stub
scripts/push-tests/           npm run test:push
```

The web build (used for development and the browser tests) gets the stubs.
Push needs native code, so it does nothing there. Expo Go has no React Native Firebase native code.
The service detects that and turns itself off, so use a development build (below).

### Public interface (`services/push`)

| Function | What it does |
|---|---|
| `registerForPushNotifications({ prompt })` | Asks for permission (unless `prompt: false`), gets the FCM token, stores it, and syncs it when an adapter is set. Returns `{ permission, token }`. |
| `unregisterPushNotifications()` | Sign-out. Unregisters on the server (once connected), deletes the FCM token so the next student gets a new one, and clears local state. |
| `startPushNotifications({ onReceive, onOpen })` | Starts the message and tap listeners. The bridge calls this once. |
| `receiveRealtimeNotification(payload)` | Entry point for a Laravel broadcast notification received over Ably. It shares duplicate detection with FCM. |
| `startRealtimeNotifications({ http, studentId, onResync })` | Connects to Ably and listens on the student's notification channel (see [Realtime in-app notifications](#realtime-in-app-notifications-ably)). Returns a function that disconnects. The bridge calls it while a student is signed in. |
| `handleIncomingNotification(n)` | The shared path every source goes through. |
| `getPushState()` / `subscribePushState(fn)` | `{ available, permission, token }`, for a future settings row. |
| `setPushTokenSyncAdapter({ register, unregister })` | Connects token sync to the API. The bridge sets it to `createDeviceApiAdapter(authAxios)`. |
| `buildDeviceRegistration(token)` | The payload the server will receive (see below). |
| `routeForNotification(data)` | The screen a notification opens. |

## Dependencies

| Package | Version | Why |
|---|---|---|
| `@react-native-firebase/app` | 27.2.0 | Firebase core and its config plugin. It copies the Google service files and adds `FirebaseApp.configure()` and the `google-services` Gradle plugin. |
| `@react-native-firebase/messaging` | 27.2.0 | FCM: token, foreground, background, taps. It was already installed but was missing its required `app` package. |
| `expo-notifications` | ~58.1.6 | Permission (including Android 13+), Android channel, foreground display, local notifications, tap events. It was already installed but not used. |
| `expo-build-properties` | ~58.0.11 | iOS `useFrameworks: "dynamic"`, which Firebase iOS SDK 13+ (Swift Package Manager only) requires. |
| `expo-device` | ~58.0.5 | Device name, model and OS version for the token registration. |
| `expo-dev-client` | ~58.0.15 | Development builds, because Expo Go cannot load React Native Firebase. |
| `@ably/pubsub-device` | ^3.4.0 | Ably's realtime client for apps on users' devices (it replaces `new Ably.Realtime` from the `ably` package with `createClient`). Pure JavaScript: no native code or config plugin. Metro picks its React Native build. |

Versions follow the Expo SDK 58 list (`expo/bundledNativeModules.json`).

## Native configuration

Native folders are not committed. `expo prebuild` (run by EAS Build) generates them from:

- **`app.json`**
  - Plugins: `@react-native-firebase/app`, `@react-native-firebase/messaging`, `expo-notifications` and `expo-build-properties`.
  - `expo-notifications` settings: icon `assets/images/notification-icon.png`, colour `#0EA7E9`, `mode: development`, `enableBackgroundRemoteNotifications: true`.
  - `expo-build-properties` sets `ios.useFrameworks: "dynamic"`.
- **`app.config.js`**: lets a build override the following with environment variables:
  - `GOOGLE_SERVICES_JSON`: path to `google-services.json`
  - `GOOGLE_SERVICE_INFO_PLIST`: path to `GoogleService-Info.plist`
  - `APS_ENVIRONMENT`: the APNs environment in the entitlements
- **`firebase.json`**: React Native Firebase settings, read at build time:
  - `messaging_android_notification_channel_id: "sss-general"`: notifications that FCM displays use the app's channel.
  - `messaging_android_notification_color: "@color/notification_icon_color"`: the same value the `expo-notifications` plugin writes. Without it, Android's manifest merger fails with a conflict on `com.google.firebase.messaging.default_notification_color` (RNFirebase defaults to `@color/white`).
  - `messaging_ios_foreground_presentation_options: []`: the app decides foreground display itself (see duplicates).
  - Auto-init and iOS auto-registration on; 30 s headless timeout on Android.
- **`eas.json`**: three build profiles:
  - `development`: dev client, internal distribution, APNs `development`
  - `preview`: internal, Android APK, APNs `production`
  - `production`: store, APNs `production`

### Android: validated with `expo prebuild`

The Android SDK is not available in the environment where this was set up, so no Gradle build was run. The generated project was checked:

- `android/build.gradle` has `classpath 'com.google.gms:google-services:4.4.4'`. `app/build.gradle` applies `com.google.gms.google-services`, and `app/google-services.json` is identical to the repository copy.
- `applicationId` / `namespace` are `com.schoolsmartsuite.student`, which matches `package_name` in `google-services.json`.
- Manifest meta-data `com.google.firebase.messaging.default_notification_icon = @drawable/notification_icon` and `default_notification_color = @color/notification_icon_color`. Notification icon drawables are generated for every density, and `notification_icon_color = #0EA7E9`.
- Default channel `sss-general` comes from `firebase.json` through the messaging library's manifest.
- `POST_NOTIFICATIONS` (Android 13+) comes from the `expo-notifications` library manifest.
- `minSdk` is 24 and `targetSdk` is 36. React Native Firebase needs at least 24.
- Meta-data merge check: comparing the app manifest with every library manifest found no conflicts. The same check reports the colour conflict when the `firebase.json` colour is removed.
- FCM service: React Native Firebase's `MESSAGING_EVENT` service (priority 0) receives messages. The `expo-notifications` service is registered at priority -1, so it does not compete.

### iOS: validated with `expo prebuild`

No macOS was available, so `pod install` and Xcode builds were not run. The generated project was checked:

- `Podfile.properties.json` has `"ios.useFrameworks": "dynamic"`. Static linkage is rejected by React Native Firebase's SPM integration at `pod install`.
- `AppDelegate.swift` imports `FirebaseCore` and calls `FirebaseApp.configure()` in `didFinishLaunchingWithOptions`, before React Native starts.
- `GoogleService-Info.plist` is copied into the app target as a resource, identical to the repository copy. Its `BUNDLE_ID` is `com.schoolsmartsuite.student`, and `IS_GCM_ENABLED` is true.
- `PRODUCT_BUNDLE_IDENTIFIER` is `com.schoolsmartsuite.student`, and the deployment target is 16.4. Firebase needs 15.0 or later.
- Entitlements contain `aps-environment` (`development`, or the value of `APS_ENVIRONMENT`).
- `Info.plist` `UIBackgroundModes` contains `remote-notification`.
- Both React Native Firebase and `expo-notifications` install a `UNUserNotificationCenter` delegate and chain to the other's. Both therefore see every notification, which the duplicate handling below accounts for.

The JavaScript bundles for both platforms were exported (`npx expo export`). The Android bundle contains React Native Firebase messaging. It also registers the background handler before Expo Router starts.

## Token

- `registerForPushNotifications()` runs after sign-in, and at start-up when a saved session exists. On iOS it waits up to 5 s for the APNs token before calling `getToken()`.
- The token is stored in AsyncStorage (`push.fcmToken`). `onTokenRefresh` replaces it.
- A random installation id (`push.deviceId`) lets the server tell the student's devices apart.
- In development builds the token is logged as `[push] FCM token ready: …`, so you can send test messages to it.
- The token is fetched even if permission is denied. It identifies the device, and the server can start sending as soon as the student allows notifications in Settings.
- The token is sent to the API (`POST student/devices`) when it is new, refreshed, for another signed-in student, or the app version changes. It is also re-sent at least once a day, checked whenever the app returns to the foreground, because the server may drop a device without telling the app (FCM called the token invalid, repeated failures, a database restore).
- A failed send is retried at the next return to the app, start-up or token refresh. Settings → Notifications shows "Not connected for alerts" with **Try again** while the server doesn't have the token, and "Can't connect for alerts" when FCM gave no token (no internet, or Google Play services missing or outdated).
- On sign-out, logout first calls `forgetDeviceOnServer()` (`POST student/devices/unregister`) while the session is still valid, then the token is deleted (`deleteToken`), so a different student on the same phone gets a new one.

## Notification lifecycle

| App state | Message type | What happens |
|---|---|---|
| Foreground | notification or data | `onMessage` → duplicate check → the app shows its own copy (`expo-notifications`) and refreshes the notifications list. The system's own foreground display of remote notifications is turned off, so each notification shows once. |
| Foreground | data with no text, or `silent: "true"` | The list is refreshed; nothing is shown. |
| Background / quit | notification (+data) | The system shows it, on Android in channel `sss-general`. The background handler records it, so a later Ably copy is not shown again. |
| Background / quit | data-only with title/body | The background handler shows it (Android runs this headless). |
| Tap, app in background | — | `onNotificationOpenedApp` (system notifications) or the `expo-notifications` response listener (the app's own copies) → `router.push(route)` |
| Tap, app quit | — | `getInitialNotification` / `getLastNotificationResponseAsync` at start-up → the route opens once navigation is ready |
| Tap while signed out | — | The route is kept and opened right after sign-in, on top of Home. |

iOS only delivers data-only messages to a suspended app when they set `content-available` (and even then not reliably). The server should therefore send notification messages, with data attached, for anything the student must see.

### Where a tap leads

`payload.js → routeForNotification(data)`:

1. `data.route` (or `deep_link` / `link`, `sssstudent://…` accepted) is used only if it is one of the app's screens. The allowed prefixes are `/Home`, `/Schedule`, `/Exam`, `/Resit`, `/Course`, `/exam/…`, `/election/…`, `/setting…`, `/notification/…` and `/profile/…`. Anything else is ignored, including other hosts, `..` and the sign-in screens.
2. Otherwise the route is picked from `data.type`. The table matches the types Laravel already uses:

| Type contains | Opens |
|---|---|
| `resit` | `/Resit` |
| `result`, `score`, `grade`, `gpa` | `/exam/exam-result/{exam_id}`, or `/Exam` |
| `standing`, `rank` | `/exam/exam-standings/{exam_id}`, or `/Exam` |
| `exam_timetable` | `/exam/exam-timetable/{exam_id}`, or `/Exam` |
| `exam` | `/Exam` |
| `additional_fee` | `/setting/finances/AdditionalFee` |
| `registration_fee` | `/setting/finances/RegistrationFee` |
| `payment`, `paid`, `transaction`, `receipt` | `/setting/finances/Transaction` |
| `fee`, `tuition`, `installment` | `/setting/finances/TuitionFeeStructure` |
| `announcement`, `event` | `/notification/Notification` |
| `timetable`, `schedule`, `semester` | `/Schedule` |
| `winner`, `concluded`, `election_result` | `/setting/election/ElectionResult` |
| `vot…` | `/election/ElectionVoting` |
| `candidacy`, `application` | `/setting/election/Application` |
| `election` | `/election/ElectionRole` |
| `course` | `/Course` |
| anything else | `/notification/Notification` |

## Duplicates (FCM and Ably)

While the app is open, a notification can arrive over Ably and over FCM (see [Realtime in-app notifications](#realtime-in-app-notifications-ably)). Both go through `handleIncomingNotification`, so the student sees it once.

How duplicates are detected:

- **Key.** Every notification gets a key:
  1. `n:<id>` when the sender gives the Laravel notification id. FCM sends it as `data.notification_id`; Laravel's broadcast includes it as `id`.
  2. Otherwise `m:<FCM message id>`.
  3. Otherwise the text, which is only remembered for 2 minutes.
- **Where keys are kept.** `dedupe.js` remembers keys for 48 hours (up to 300) in AsyncStorage. A message handled by the background handler, possibly in Android's separate headless JavaScript context, therefore still counts when the app reopens.
- **First copy wins.** The first copy is shown; later copies, from either source, only refresh data. Tapping a notification also marks it as shown.
- **Taps.** A tap reported twice (iOS reports it to both Firebase and `expo-notifications`, and a cold start through both launch APIs) opens the screen once.

This works across FCM and Ably because the API puts the same notification id in both: broadcasts carry it as `id`, FCM messages as `data.notification_id`.

## Realtime in-app notifications (Ably)

`services/push/realtime.js`, started by `PushNotificationsBridge` while a student is signed in.

- **Channel.** `private:App.Models.Student.{id}`. Laravel broadcasts every notification there. The message name is `Illuminate\Notifications\Events\BroadcastNotificationCreated`, and the data is the notification's fields plus `id` (the same id as the in-app list and FCM's `data.notification_id`) and `type` (the PHP class; the notification's own type is in the data). Other messages are ignored.
- **What happens to a notification.** It goes to `receiveRealtimeNotification`. The first copy shows a banner and refreshes the bell and the list; an FCM copy of the same notification shows nothing.
- **Authentication.** The app holds no Ably key. Ably's `authCallback` calls `GET auth/ably-token` with the student's session; the API returns a token request for that student only (`clientId` = student id), allowed to subscribe to their own channels and nothing else. Ably asks again before the token expires. If the API refuses (for example the session expired), Ably retries later, and the app's 401 handling signs the student out, which closes the connection.
- **Background.** The connection is closed when the app goes to the background (FCM covers that time) and reopened when it comes back.
- **Missed notifications.** After a reconnection, or a return to the foreground, the notifications list is refetched (`onResync`), since Ably only replays the last two minutes.
- **Sign-out or another student.** The connection closes; a new one is opened for the next student.

To check it on a device: sign in, keep the app open, and trigger something that notifies the student (a payment, or `POST student/notifications/test`). A banner appears within a second or two, and the bell count goes up. The API needs `BROADCAST_CONNECTION=ably` and `ABLY_KEY` set, and a queue worker running. In development, `[realtime]` lines in the Metro log show connection problems.

## Manual Firebase and Apple configuration still required

1. **APNs key in Firebase.** This is required for any iOS delivery.
   - In the Apple Developer portal, go to Certificates, IDs & Profiles → Keys and create a key with Apple Push Notifications service (APNs). Download the `.p8` file (it can only be downloaded once) and note the Key ID and Team ID.
   - In the Firebase console, go to Project settings → Cloud Messaging → Apple app configuration, and upload it for `com.schoolsmartsuite.student`.
2. **Push capability on the App ID** `com.schoolsmartsuite.student`. EAS enables it when it manages credentials and sees `aps-environment`; otherwise tick Push Notifications on the identifier yourself. Then regenerate the provisioning profiles.
3. **Firebase Cloud Messaging API (V1)** must be enabled. Check it in Firebase console → Project settings → Cloud Messaging. The legacy API is gone; the API sends with V1 and a service account.
4. **EAS project.** Run `eas init` once. It adds `extra.eas.projectId` to `app.json`.
5. **Notification icon.** `assets/images/notification-icon.png` is generated from `android-icon-monochrome.png`, which is still Expo's template glyph. Replace both with the SSS logo as a 96×96, white-on-transparent PNG (Android uses only the alpha channel).
6. **Google service files.** `google-services.json` and `GoogleService-Info.plist` are committed. Firebase client config isn't secret, but if you'd rather not commit them, delete them and supply them as EAS file variables (see CI). After adding an Android SHA-1/SHA-256 in Firebase (only needed for other Firebase features, not for FCM), download a new `google-services.json`.

## Expo Go is not a push test

In Expo Go, `@react-native-firebase` has no native code, so `services/push/firebase.native.js` turns FCM off. No token is created or sent to the server, and the server never pushes to Expo Go.

The notifications seen there are the Ably realtime path: while the app's JavaScript is running, `receiveRealtimeNotification` shows a local notification. Ably is closed whenever the app leaves the foreground (`realtime.js`). So once the app is in the background or closed, only FCM can deliver, and FCM needs all of the following:

1. A build with the native Firebase modules: a release or development build, not Expo Go.
2. The token registered on the server: Settings → Notifications says "Allowed on this phone".
3. On the server, `FCM_ENABLED=true` and a `FIREBASE_CREDENTIALS` service account from `smartschoolsuite-60e0b`.
4. A queue worker on `push`.

On the server, `php artisan push:diagnose --student=<e-mail> --send` checks steps 2–4 and pushes a test to the phone.

## Testing on physical devices

Push does not work in Expo Go (see above), and it does not work on the Android emulator without Google Play.

1. Build a development client:
   - `eas build --profile development --platform android` (an APK; install from the link)
   - `eas build --profile development --platform ios`. Register the iPhone first with `eas device:create`.

   Or, on a machine with the SDKs: `npx expo run:android --device` / `npx expo run:ios --device`.
2. Start Metro with `npx expo start --dev-client` and open the app on the device. Sign in and allow notifications. Copy the token from the Metro log line `[push] FCM token ready: …`.
3. **Quick test:** in the Firebase console, go to Messaging → New campaign → Notifications → Send test message, paste the token, and send.
4. **Full test, with data:** send through the FCM HTTP v1 API, using an account with `cloudmessaging.messages.create` on the project:

```bash
curl -X POST "https://fcm.googleapis.com/v1/projects/smartschoolsuite-60e0b/messages:send" \
  -H "Authorization: Bearer $(gcloud auth print-access-token)" \
  -H "Content-Type: application/json" \
  -d '{"message":{"token":"<FCM_TOKEN>","notification":{"title":"Results available","body":"Your First Semester results are out."},"data":{"notification_id":"test-1","type":"exam_results_available","exam_id":"<EXAM_ID>"},"android":{"notification":{"channel_id":"sss-general"}},"apns":{"payload":{"aps":{"sound":"default"}}}}}'
```

Check each case:

| # | Do | Expect |
|---|---|---|
| 1 | Send with the app open | One banner. The bell count updates. Tapping opens the exam's results. |
| 2 | Send with the app in the background | The system notification appears. Tapping opens the results screen. |
| 3 | Swipe the app away (quit) and send | Tapping launches the app straight onto the results screen, above Home. |
| 4 | Send the same `notification_id` twice with the app open | One banner. |
| 5 | Send data-only (remove `notification`; put `title`/`body` in `data`) in the background on Android | The app shows it, in channel "School updates". |
| 6 | Send `type: "fee_schedule_available"` and tap | Opens Tuition fee. |
| 7 | Sign out, then send to the old token | FCM answers `UNREGISTERED` (the token was deleted). |
| 8 | Deny the permission, then enable it in system Settings | The token was already issued; notifications appear once enabled. |
| 9 | Android 13+ fresh install | The permission prompt appears after sign-in. |
| 10 | Reinstall, sign in again | A new token is logged. |

## Server connection

`components/PushNotificationsBridge.jsx` sets the token sync adapter once at start-up:

```js
setPushTokenSyncAdapter(createDeviceApiAdapter(authAxios));
```

| Step | App | API |
|---|---|---|
| Sign-in, start-up, token refresh | `POST student/devices` with `{token, provider, platform, device_id, device_name, device_model, os_version, app_version, app_build}` | Stores or refreshes the device for the signed-in student; a token used by another student moves to this one |
| Sign-out | `POST student/devices/unregister` with `{token, device_id}`, before `auth/student/logout` | Removes the device; pushes still queued for it are not sent |
| Notification sent | — | FCM v1 message with `data.notification_id` (= in-app id = Ably `id`), `data.type`, `data.category`, ids such as `data.exam_id`; Android channel `sss-general` |
| Token rejected by FCM | — | The device is removed; the app registers its new token on the next start or refresh |

If the session expires (a 401), the app signs out without the unregister call; the API removes the old token the first time FCM rejects it.

To test end to end: sign in on a physical device with a development build, background the app, and call `POST student/notifications/test` with the student's bearer token (or use the API's staging steps in its `docs/notifications.md`).

## CI/CD

**Android is set up** with GitHub Actions alone (no EAS, no Firebase App Distribution): signed beta APKs from `dev` and GitHub Releases from `v*` tags on `master`. See [ANDROID_CICD.md](ANDROID_CICD.md). The committed `google-services.json` is used as is, and nothing there needs the EAS or App Distribution entries below.

The table below is the earlier plan, kept for a possible EAS / iOS pipeline. None of it is set up.

| Name | Where | Used for |
|---|---|---|
| `EXPO_TOKEN` | GitHub secret | Running `eas build` in Actions (robot user access token). |
| `extra.eas.projectId` | `app.json` (from `eas init`) | Linking builds to the EAS project. |
| `GOOGLE_SERVICES_JSON` | EAS file environment variable, optional | Android Firebase config, if it is not committed. |
| `GOOGLE_SERVICE_INFO_PLIST` | EAS file environment variable, optional | iOS Firebase config, if it is not committed. |
| `APS_ENVIRONMENT` | Set per profile in `eas.json` | `development` for dev-client builds, `production` for ad hoc, App Store and TestFlight. Ad hoc builds also use production APNs. |
| Android keystore | EAS-managed credentials | Signing. Keep a backup with `eas credentials`. |
| Apple distribution certificate and provisioning profiles (with Push) | EAS-managed credentials | iOS signing. |
| App Store Connect API key (`.p8`, Key ID, Issuer ID) | EAS credentials / GitHub secret | Non-interactive iOS credential management and `eas submit`. |
| APNs auth key (`.p8`) | Firebase console (manual step 1) | FCM → APNs delivery. Not needed by the build itself. |
| `FIREBASE_ANDROID_APP_ID` | GitHub variable | App Distribution. The value is `client[0].client_info.mobilesdk_app_id` in `google-services.json`. |
| `FIREBASE_IOS_APP_ID` | GitHub variable | App Distribution. The value is `GOOGLE_APP_ID` in `GoogleService-Info.plist`. |
| `FIREBASE_SERVICE_ACCOUNT` | GitHub secret (JSON) | A service account with the Firebase App Distribution Admin role, for uploading builds. |
| Tester groups | Firebase console | App Distribution recipients. iOS testers' device UDIDs must be in the ad hoc profile. |

Run `npm run test:push` in CI: it needs only Node.
