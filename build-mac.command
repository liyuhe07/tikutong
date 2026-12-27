#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p "$PWD/dist"
build="$(mktemp -d "${TMPDIR:-/tmp}/tikutong.XXXXXX")"
trap 'rm -rf "$build"' EXIT
app="$build/题库通.app"
contents="$app/Contents"
res="$contents/Resources"
mkdir -p "$contents/MacOS" "$res" "$build/AppIcon.iconset"
cp -X Desktop/Info.plist "$contents/"
mkdir -p "$res/site"
cp -X site/{index.html,engine.js,import.js,sample.js,study.js,style.css} "$res/site/"
icon=Desktop/DoubleCheck.png
for n in 16 32 128 256 512; do
    for m in 1 2; do
        size=$((n*m))
        suffix=""
        if [ "$m" = 2 ]; then suffix="@2x"; fi
        sips -z "$size" "$size" "$icon" --out "$build/AppIcon.iconset/icon_${n}x${n}${suffix}.png" >/dev/null
    done
done
iconutil -c icns "$build/AppIcon.iconset" -o "$res/AppIcon.icns"
if command -v node >/dev/null; then
    node --check site/study.js
    node Tests/quiz.cjs
    node Tests/import.cjs
fi
echo "正在编译题库通桌面版…"
for arch in arm64 x86_64; do
    xcrun swiftc -swift-version 5 -O -target "${arch}-apple-macosx14.0" Desktop/main.swift -o "$build/$arch"
done
xcrun lipo -create "$build/arm64" "$build/x86_64" -output "$contents/MacOS/TiKuTongDesktop"
xattr -cr "$app"
codesign --force --sign - "$app"
codesign --verify --strict "$app"
for f in "$res/site/"*; do cmp "site/$(basename "$f")" "$f"; done
# Package before copying into a cloud-managed project directory.
ditto -c -k --norsrc --noextattr --keepParent "$app" "$build/TiKuTong-macOS.zip"
mv "$build/TiKuTong-macOS.zip" "$PWD/dist/"
target="$PWD/dist/题库通.app"
if [[ -e "$target" ]]; then
    [[ ! -L "$target" && "$(plutil -extract CFBundleIdentifier raw "$target/Contents/Info.plist")" == com.liyuhe07.tikutong.desktop ]] || exit 1
    mv "$target" "$build/previous.app"
fi
mv "$app" "$target"
echo "构建完成 $target"
