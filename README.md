# Gamyam

Set a goal, finish it with proof, earn stars and climb the leaderboard. An Android app.

**[Download the APK](https://github.com/sivarammarpu/gamyam/raw/main/release/Gamyam-1.0.apk)** (3.7 MB, Android 7 or newer). Open it on your phone and allow installs from your browser when Android asks.

<img src="docs/home.png" width="200" alt="Home feed with goal circles"> <img src="docs/leaderboard.png" width="200" alt="Leaderboard"> <img src="docs/profile.png" width="200" alt="Profile grid"> <img src="docs/sky.png" width="200" alt="Sky of earned stars">

## How it works

| Goal length | Stars |
| --- | --- |
| Up to a week | 1 |
| Up to a month | 3 |
| Longer | 10 |
| Finished before the deadline | +1 |

- Add your own goals or join one from the feed.
- A finished goal needs a photo or a note as proof. Stars count after 3 members approve it.
- Rank by world, country or friends, for all time or the last 7 days.
- Every finished goal lights a star in your sky.
- Light and dark mode. Telugu text works everywhere.

## Status

This is a preview version. There is no server yet, so the other people, their goals and their approvals are sample data. Your own goals, stars and photos are real and stay on your phone.

## Build it

Needs Node 22, JDK 21 and the Android SDK (platform 36).

```bash
npm install
npm test            # rules for stars, ranks and streaks
npm run sync        # bundle the app and copy it into android/
cd android && ./gradlew assembleDebug
```

For a signed release, put `keystore.properties` and your keystore in `android/`, then run `./gradlew assembleRelease`.

## Code

- `src/store.js` goals, stars, ranks, streaks, storage
- `src/app.js` screens and actions
- `src/sky.js` the filling star and the sky
- `src/data.js` countries and sample people
- `android/` the Android project (Capacitor 8)

Font: Anek Telugu (SIL Open Font License). Icons: Lucide (ISC).
