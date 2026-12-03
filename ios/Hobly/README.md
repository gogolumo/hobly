# Hobly for iPhone

Open [`Hobly.xcodeproj`](Hobly.xcodeproj) in Xcode. The iOS app uses the approved Hobly icon and displays the existing website in a native WebKit view.

## Run on your iPhone

1. In the repository root, start the website with `npm start` after `npm run build`. Keep the Mac running and connected to the same local network as the iPhone.
2. Connect the iPhone to the Mac. In Xcode, open the project, select the **Hobly** target, and check **Signing & Capabilities**. Sign in under **Xcode → Settings → Accounts** if your Apple Account is not listed. Choose your development team and let Xcode create its provisioning profile.
3. Select **iPhone Bogdan Dron** as the run destination and press **Run** (⌘R). Accept any device trust or local network prompts.

The app initially opens `http://MacBook-Air-Bogdan.local:3000`. If the Mac's name or network changes, use **Change server address** on the app's connection screen. An address such as `http://10.100.1.7:3000` works when that is the Mac's current local IP address.

This is a local preview app. The website's data and server run on the Mac; the app needs that server to remain available. It is not an offline build or a hosted production release.

The Xcode project is checked in. `project.yml` is its XcodeGen source and is only needed when regenerating the project.
