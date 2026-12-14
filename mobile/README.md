# Yakında — mobile

Expo SDK 58 (expo-router) app for the Yakında dashboard: locations, grid rankings, review approvals and monthly posts. It talks to the web app's API with a Bearer token, which is stored in SecureStore on the phone and in localStorage on the web.

```powershell
. .\scripts\dev-env.ps1   # Node >= 22.13 (project .tools\node or %USERPROFILE%\.tools\node22)
npm install
npm run web               # http://localhost:8088 (API default: http://localhost:3900)
npm run check             # typecheck + lint + unit tests
```

- **Phone testing**: run `EXPO-GO-BASLAT.bat`. It opens a cloudflared tunnel and shows a QR code for Expo Go. The phone cannot reach `localhost`, so set the server address on the login screen (or `EXPO_PUBLIC_API_URL`) to the deployed web URL.
- **Builds**: `eas build -p android --profile preview` makes an APK. The package is `com.axyusuf.yakinda`.
