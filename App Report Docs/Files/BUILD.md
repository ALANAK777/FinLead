# 🚀 FinLead - Production Build Commands

## Prerequisites
1. Install EAS CLI: `npm install -g eas-cli`
2. Login to Expo: `eas login`

## Build Commands

### Android APK (For Direct Installation)
```bash
eas build --platform android --profile production
```

### Android AAB (For Google Play Store)
```bash
eas build --platform android --profile production-aab
```

### iOS (For App Store)
```bash
eas build --platform ios --profile production
```

### Both Platforms
```bash
eas build --platform all --profile production
```

## After Build
1. Wait 10-15 minutes for build to complete
2. Download from: https://expo.dev/accounts/alan77744/projects/finlead/builds
3. Install and test the APK/IPA

## Troubleshooting
If build fails, try clearing cache:
```bash
eas build --platform android --profile production --clear-cache
```

---

**That's it!** Simple and straightforward. 🎉
