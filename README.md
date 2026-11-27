# expo-file-system 58.0.15: iOS crash on the first background upload

Minimal reproduction for [expo/expo#54360](https://github.com/expo/expo/issues/54360).

A blank `create-expo-app` (TypeScript template) with `expo-file-system` added. Every change is in [`App.tsx`](./App.tsx).

| Package | Version |
|---|---|
| expo | 58.1.0 |
| expo-file-system | 58.0.15 |
| expo-modules-core | 58.2.0 |
| react-native | 0.88.1 |

## Steps

```bash
npm install
npx expo run:ios
```

A development build is needed: Expo Go doesn't ship this version of the native module.

In the app, tap one of the two buttons marked "crashes":

- `File.upload()` without `sessionType` (default `'background'`);
- legacy `uploadAsync()` from `expo-file-system/legacy` without `sessionType` (default `FileSystemSessionType.BACKGROUND`).

**Expected:** the upload runs (the URL is `https://httpbin.org/put`, but the crash happens before any request is sent).

**Actual:** the app quits at once, with no JS error. It happens on the first background upload of each launch: relaunch the app to try the other button.

The same uploads with a foreground session (the two buttons marked "works") succeed. With `expo-file-system` 58.0.14 (the version that `expo` 58.0.26 asks for) and nothing else changed (`npm install --save-exact expo-file-system@58.0.14`), both background uploads succeed.

Reproduced with this app on an iPhone 17 simulator (iOS 27.0, Debug build), and in the Release build of a production app on iOS 26.5.

## Cause

[#53454](https://github.com/expo/expo/pull/53454) (58.0.15) made the background session getters call `ExpoAppDelegateSubscriberRepository.getSubscriberOfType(FileSystemBackgroundSessionHandler.self)`. That repository is main-actor isolated, but the getters first run on `expo.modules.AsyncFunctionQueue`, where the upload function is called. The Swift runtime catches the isolation violation and traps (`dispatch_assert_queue`, `EXC_BREAKPOINT` / signal 5).

Faulting thread, legacy `uploadAsync()`:

```
libdispatch.dylib            _dispatch_assert_queue_fail
libdispatch.dylib            dispatch_assert_queue
libswift_Concurrency.dylib   _swift_task_checkIsolatedSwift
libswift_Concurrency.dylib   swift_task_isCurrentExecutorWithFlagsImpl
ExpoModulesCore              closure #1 in static ExpoAppDelegateSubscriberRepository.getSubscriberOfType<A>(_:)
ExpoModulesCore              static ExpoAppDelegateSubscriberRepository.getSubscriberOfType<A>(_:)
ExpoFileSystem               closure #1 () -> NSURLSession in FileSystemLegacyModule.backgroundSession.getter
ExpoFileSystem               FileSystemLegacyModule.backgroundSession.getter
ExpoFileSystem               closure #14 (URL, URL, UploadOptions, Promise) in FileSystemLegacyModule.definition()
```
