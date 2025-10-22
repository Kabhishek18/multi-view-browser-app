# Multi View Browser

A React Native application for simultaneous multi-WebView browsing with proxy configuration capabilities.

## 🚀 Features

- **Multi-View Browsing**: View up to 10 websites simultaneously in a responsive grid layout
- **Proxy Support**: Configure individual proxy servers for each WebView
- **Smart Error Handling**: User-friendly error messages and automatic retry functionality
- **Website Suggestions**: Quick access to popular websites
- **Responsive Design**: Adaptive grid layout that works on different screen sizes
- **Dark Theme**: Modern dark UI design

## 🛠️ Troubleshooting

### Icons Not Loading
If icons are not displaying properly:
1. Clean and rebuild: `cd android && ./gradlew clean && cd .. && npx react-native run-android`
2. Ensure vector icons are properly configured in `android/app/build.gradle`

### Website Loading Issues
If websites fail to load with "ERR_NAME_NOT_RESOLVED":
1. ✅ Check your internet connection
2. ✅ Try using https://www.google.com as a test URL
3. ✅ Ensure URLs include protocol (http:// or https://)
4. ✅ Switch between WiFi and mobile data
5. ✅ Use the website suggestions for reliable URLs

### Common Error Messages & Solutions
- **Cannot resolve domain name**: Check internet connection and URL spelling
- **Connection timed out**: Website may be slow, try again later
- **Connection refused**: Website may be down or blocking connections
- **SSL/TLS error**: Website has security certificate issues

## Project Structure

```
src/
├── components/     # Reusable UI components
├── screens/        # Screen components (Browser, Settings)
├── context/        # React Context for state management
├── services/       # Business logic and external services
└── utils/          # Utility functions, constants, and types
```

## Dependencies

### Core Dependencies
- **react-native**: Core React Native framework
- **@react-navigation/native**: Navigation library
- **@react-navigation/stack**: Stack navigator
- **react-native-webview**: WebView component
- **react-native-vector-icons**: Icon library
- **@react-native-async-storage/async-storage**: Local storage

### Development Dependencies
- **typescript**: TypeScript support
- **jest**: Testing framework
- **eslint**: Code linting
- **@typescript-eslint**: TypeScript ESLint rules

## Available Scripts

- `npm start`: Start the Metro bundler
- `npm run android`: Run on Android device/emulator
- `npm run ios`: Run on iOS device/simulator
- `npm run type-check`: Run TypeScript type checking
- `npm run lint`: Run ESLint
- `npm test`: Run Jest tests

## Development Setup

1. Install dependencies: `npm install`
2. For iOS: `cd ios && pod install` (if iOS folder exists)
3. Start Metro bundler: `npm start`
4. Run on device: `npm run android` or `npm run ios`

## Features (To be implemented)

- Multi-WebView grid layout
- Proxy configuration per WebView
- Persistent settings storage
- Dark theme UI
- Responsive design

## Architecture

The app follows a modular architecture with:
- Context-based state management
- Service layer for business logic
- Utility functions for common operations
- TypeScript for type safety
- Component-based UI structure# multi-view-browser-app
