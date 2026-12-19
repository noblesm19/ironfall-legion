#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

# Auto-detect Homebrew OpenJDK 21 (required by Capacitor 7) & Android SDK
if [ -d "/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home" ]; then
  export JAVA_HOME="/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home"
  export PATH="$JAVA_HOME/bin:$PATH"
elif [ -d "/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home" ]; then
  export JAVA_HOME="/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home"
  export PATH="$JAVA_HOME/bin:$PATH"
fi
if [ -d "/opt/homebrew/share/android-commandlinetools" ]; then
  export ANDROID_SDK_ROOT="/opt/homebrew/share/android-commandlinetools"
  export ANDROID_HOME="$ANDROID_SDK_ROOT"
fi

echo "==> 1. Building production web bundle & syncing Capacitor Android..."
npm run cap:sync

KEYSTORE_PATH="$ROOT_DIR/android/ironfall-release.keystore"
if [ ! -f "$KEYSTORE_PATH" ]; then
  echo "==> 2. Generating release upload keystore at $KEYSTORE_PATH..."
  keytool -genkeypair -v \
    -storetype PKCS12 \
    -keystore "$KEYSTORE_PATH" \
    -alias ironfall \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000
fi

echo "==> 3. Building Release Android App Bundle (.aab)..."
cd "$ROOT_DIR/android"
./gradlew bundleRelease

echo ""
echo "SUCCESS! Upload this file to Google Play Console:"
echo "  $ROOT_DIR/android/app/build/outputs/bundle/release/app-release.aab"
