#!/usr/bin/env bash
# Maakt dist/De.Dungeon.Game-linux-x64-<versie>.AppImage van de jars in app/lib
# Nodig: JDK 21 met jlink (JAVA_HOME), curl
set -euo pipefail

version="$1"
repoDir="$(cd "$(dirname "$0")/.." && pwd)"
buildDir="$repoDir/target/appimage"
appDir="$buildDir/AppDir"
javaHome="${JAVA_HOME:-$(dirname "$(dirname "$(readlink -f "$(command -v java)")")")}"

rm -rf "$buildDir"
mkdir -p "$appDir/usr/lib/app" "$repoDir/dist"

"$javaHome/bin/jlink" \
  --add-modules java.se,jdk.unsupported,jdk.crypto.ec,jdk.zipfs \
  --strip-debug --no-header-files --no-man-pages \
  --output "$appDir/usr/lib/runtime"

cp "$repoDir"/app/lib/*.jar "$appDir/usr/lib/app/"
install -m 755 "$repoDir/appimage/AppRun" "$appDir/AppRun"
cp "$repoDir/app/icon.png" "$appDir/de-dungeon-game.png"
cat > "$appDir/de-dungeon-game.desktop" << 'EOF'
[Desktop Entry]
Type=Application
Name=De Dungeon Game
Comment=Een dungeon game in de terminal
Exec=de-dungeon-game
Icon=de-dungeon-game
Terminal=true
Categories=Game;
EOF

appimagetool="$(command -v appimagetool || true)"
if [ -z "$appimagetool" ]; then
  appimagetool="$buildDir/appimagetool"
  curl -fsSL -o "$appimagetool" \
    https://github.com/AppImage/appimagetool/releases/download/continuous/appimagetool-x86_64.AppImage
  chmod +x "$appimagetool"
fi

APPIMAGE_EXTRACT_AND_RUN=1 ARCH=x86_64 "$appimagetool" --no-appstream \
  "$appDir" "$repoDir/dist/De.Dungeon.Game-linux-x64-$version.AppImage"
