# Xentro by Nottin

Xentro is a one-to-one messaging Progressive Web App built with HTML, CSS, JavaScript, Firebase Authentication and Cloud Firestore.

## App files
The web app is inside this `XENTRO/` directory. Configure your static host to publish this directory as its site root, or move its contents to the repository root if your host cannot set a publish directory.

## Firebase setup
1. The web configuration is in `js/firebase.js`.
2. Enable Email/Password under Firebase Authentication.
3. Create a Cloud Firestore database.
4. Publish the rules in `firestore.rules` to Firestore.
5. Add your deployed website's domain under Firebase Authentication > Settings > Authorized domains.

Do not upload service-account credentials or private admin keys to this frontend repository.

## Deploy
Deploy the `XENTRO/` directory to an HTTPS static host such as Netlify. Open the deployed URL in Chrome on Android to install the PWA.

## Current capabilities
- Email/password account creation and login.
- Search for another registered user by exact email address.
- One-to-one conversations stored in Firestore.
- Live conversation and message updates using Firestore listeners.
- Basic installable PWA support.

Messages are not end-to-end encrypted. Browser push notifications are not implemented yet. A secure server-side sender (for example, Firebase Cloud Functions) is needed for reliable push notifications.
