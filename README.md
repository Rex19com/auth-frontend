AuthFrontend

An Angular frontend for the JWT authentication, email verification and password reset API (see the backend repository, professional-boilerplate). It was generated with Angular CLI version 22.3.0.

Author: Rex Hipolito

Live Deployment
Frontend (Vercel): https://auth-frontend-weld-five.vercel.app
Backend API (Render): https://professional-boilerplate-njrk.onrender.com

The backend runs on Render's free plan, so the first request after a period of inactivity can take up to a minute.

Features
Register, login and logout
Email verification through a link sent to the user's inbox
Forgot password and reset password through a link sent by email
Login is blocked until the email is verified
Clear success and error messages from the API
How the Email Flow Works
Register. The user fills in the form. The page shows a success message telling them to check their email, including the Spam folder. The API no longer returns a verification token, so there is no on-page verify step.
Verify. The email contains a link to /verify-email?token=.... The verify page reads the token from the link, sends it to the API, and shows whether it worked.
Login. Only verified users can log in.
Forgot password. The user enters their email and always sees the same message. If the account exists, an email arrives with a link to /auth/reset-password?token=....
Reset password. The reset page reads the token from the link and sends it with the new password to the API.

Note: verification emails are sent from a Gmail address through SendGrid, so Gmail often puts them in the Spam folder. Check Spam and choose "Not spam" if the email isn't in the inbox.

Configuration

Make sure the frontend points at the backend API:

Local development: the API runs at http://localhost:3000
Production: https://professional-boilerplate-njrk.onrender.com

On the backend, the FRONTEND_URL variable must match this app's URL (for example http://localhost:4200 locally or the Vercel URL in production), because the email links are built from it.

Development server

To start a local development server, run:

bash
ng serve

Once the server is running, open your browser and navigate to http://localhost:4200/. The application will automatically reload whenever you modify any of the source files.

Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

bash
ng generate component component-name

For a complete list of available schematics (such as components, directives, or pipes), run:

bash
ng generate --help
Building

To build the project run:

bash
ng build

This will compile your project and store the build artifacts in the dist/ directory. By default, the production build optimizes your application for performance and speed.

Running unit tests

To execute unit tests with the Vitest test runner, use the following command:

bash
ng test
Running end-to-end tests

For end-to-end (e2e) testing, run:

bash
ng e2e

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the Angular CLI Overview and Command Reference page.