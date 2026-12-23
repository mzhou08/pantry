# Sambal

Enter a dish name and type a recipe or paste a link. Add a photo or notes if you like, then tap **Save dish**. Each cooking session keeps its own recipe, notes and optional photo. A standalone HTTP or HTTPS recipe link opens when tapped. Sessions share a dish only when the names match exactly, including capitalization and spaces. The cookbook shows the latest 20 sessions.

## Local development

Sambal uses Expo SDK 58. Use Expo Go for SDK 58 and Node 22.13 or newer in the Node 22 series. Run the following from the repository root.

```sh
nvm install
npm ci
npm run backend
```

For a new checkout, select local development if prompted. Convex writes the client URL to the ignored `.env.local` file. Keep the backend running. In a second terminal in the same directory, run `nvm use` and then `npm start`. Press **w** for a browser or **i** for the iOS simulator. Use a library image when no camera is available.

## Phone setup

Expo serves the app and Convex receives the uploads. A phone's loopback address points to the phone itself.

- For Android with USB debugging or an Android emulator, run `adb reverse tcp:3210 tcp:3210` for the default local Convex port. Open the app in a compatible Expo Go client or development build.
- For an iPhone or Android over Wi-Fi, use a reachable Convex development deployment. Stop the local backend and run `npx convex dev --configure --dev-deployment cloud` to select a development project. Restart Expo after the client URL changes, then scan its QR code. Local and cloud data are separate.

The first saved dish creates an account and its user profile. The cookbook shows dishes and cooking sessions owned directly by that account.

This prototype uses a random account key kept in SecureStore on mobile and local storage on web. There is no sign-in or recovery. Losing the key loses access. Anyone with a photo URL can view that photo. The backend accepts anonymous uploads, so use test photos and add authentication, quotas and upload restrictions before public release.

## Checks

Run `npm run typecheck` and `npm test`. To verify the camera on hardware, capture a photo, add a recipe, save, and reopen the app. Confirm the image loads and the link opens. Upload a second photo with the same dish name and a different link and confirm both sessions remain.
