# Multi View Browser - Troubleshooting Guide

## 🔧 URL Loading Issues

### ✅ **Quick Fixes for URL Problems:**

1. **Try These Working URLs First:**
   - `google.com` (simple domain)
   - `https://www.google.com` (full URL)
   - `youtube.com`
   - `github.com`

2. **URL Format Tips:**
   - ✅ **Works:** `google.com`, `www.google.com`, `https://google.com`
   - ❌ **Doesn't work:** `google`, `http://localhost`, `file://`

3. **Use Quick Suggestions:**
   - Tap the URL input field to see quick suggestions
   - Tap any suggestion to auto-load it

### 🐛 **Common Issues & Solutions:**

#### Issue: "Cannot resolve domain name"
**Solutions:**
- Check your internet connection (WiFi/mobile data)
- Try `google.com` to test basic connectivity
- Switch between WiFi and mobile data
- Restart your network connection

#### Issue: "Connection timed out"
**Solutions:**
- The website might be slow or down
- Try a different website like `google.com`
- Wait a few seconds and tap "Retry"
- Check if the website works in your regular browser

#### Issue: "URL validation error"
**Solutions:**
- Make sure the URL doesn't have typos
- Try without `www.` (e.g., `google.com` instead of `www.google.com`)
- Use the quick suggestions for reliable URLs

#### Issue: WebView shows blank/loading forever
**Solutions:**
- Tap the "Retry" button in the WebView
- Try a simpler URL like `google.com`
- Check if JavaScript is enabled (it should be by default)
- Clear the app data and restart

### 📱 **Testing Steps:**

1. **Basic Test:**
   ```
   1. Open the app
   2. Tap the URL input field
   3. Type "google.com"
   4. Tap "Load" or press Enter
   5. Should load Google in all WebViews
   ```

2. **Multiple Views Test:**
   ```
   1. Go to Settings (gear icon)
   2. Change view count to 4
   3. Go back to Browser
   4. Load "youtube.com"
   5. Should show YouTube in 4 WebViews
   ```

3. **Error Recovery Test:**
   ```
   1. Try loading "invalid-url-test"
   2. Should show error message
   3. Tap "Retry" button
   4. Change URL to "google.com"
   5. Should load successfully
   ```

### 🔍 **Debug Information:**

In development mode, you'll see debug info showing:
- Current URL being loaded
- WebView loading states
- Console logs for each WebView

### 📞 **Still Having Issues?**

If URLs still won't load:

1. **Check Device Storage:** Make sure you have enough free space
2. **Restart App:** Force close and reopen the app
3. **Restart Device:** Sometimes a device restart helps
4. **Check Network:** Try loading the same URL in your device's browser
5. **Clear App Data:** Go to Settings > Apps > Multi View Browser > Storage > Clear Data

### 🌐 **Recommended Test URLs:**

**Always Work:**
- `google.com`
- `youtube.com`
- `github.com`

**Good for Testing:**
- `example.com`
- `httpbin.org`
- `jsonplaceholder.typicode.com`

**Avoid for Testing:**
- `localhost` URLs
- Internal network addresses
- URLs requiring authentication
- Very heavy websites (may be slow)