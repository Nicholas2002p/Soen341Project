# CareerConnect Soen341Project

## Description
CareerConnect is a website that allows users to find jobs and recruiters to find employees easier.

### Features implemented
1. **User Authentication and Profile Management: Secure account access and management ofpersonal and professional information.**
- Register and log in securely, with authentication and session management.
- Create and edit a professional profile for both job seekers and recruiters.
- Upload, replace, and manage resumes, and display uploaded resumes and profile
information.
2. **Job Search and Listings: Discovery of relevant job opportunities posted on the platform.**
- Display available job opportunities drawn from recruiter postings.
- Search and filter listings by keywords, location, or category.
- View detailed job descriptions for each posting.
3. **Job Application Submission and Tracking: End-to-end handling of a job seeker's applications.**
- Apply to job postings and receive confirmation of successful submission.
- Track application status through its full lifecycle (Applied, Under Review, Interview, Offered,
Rejected).
- Access a complete application history for past and ongoing applications.
4. **Recruiter Dashboard and Job Posting Management: Centralized tools for recruiters to manage postings and candidates.**
- Create, edit, archive, and manage job postings from one place.
- View the applications received for each posting, with filters such as status or date.
- Review candidates and update their application status.

5. **Notifications and Analytics: Timely updates and insight into job-search activity.**
- Receive in-app notifications and reminders for application updates, interview invitations,
upcoming deadlines, and recruiter actions.
- View an analytics dashboard with application history, a status breakdown (pending,
interview, rejected, etc.), and activity metrics such as applications submitted over time.

6. **AI-Enhanced Features**:
- auto apply jobs based on the selected resume
- resume feedback based on the selected resume

## Team Members
- Nicholas Pouliezos 40337451
- Uyen Dinh Michelle Banh 40334488
- Yun Chen Qian 40337539
- Tyler Johnson 40299090
- Abdulla Hareth 402121538
- Magley Pierre 40210677

## Problems/Bugs
- no bugs so far

## Technologies
   ### Frontend
   - Vite React
   - SCSS
   ### Server
   - typescript
   - express + node.js
   ### database
   - postgreSQL
   - prisma ORM
   - bcrypt
   ### test
   - node Test
   ### AI
   - Google Gemini API

## Setup Instructions
### Database Setup
 1. ```bash
       npm install
    ```          
in root of the project
 2. create an .env in server and make sure to add:
    ```
      DATABASE_URL="postgresql://postgres:PASSWORD@localhost:5432/JobSeekers"
    ```
 3. open postgreSQL
 4. make sure you create or have a database called `JobSeekers`
 5. keep the owner as postgres
6. Run this in the `server` directory:
```bash
   npx prisma migrate dev
```

7. In the same directory, run:
```bash
   npx prisma generate
```

### FrontEnd  and server setup
1. in server run 
```bash
       npm install
    ```
2.  in root of the project run 
```bash
       npm install
    ```
3. then run 
```bash
   npm build
```
4. finally run 
```bash
   npm run dev
```

### Client Environment Setup
Create `apps/client/.env.local` from `apps/client/.env.example` and set the API target:

```env
VITE_API_URL=https://localhost:3000
VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
VITE_FIREBASE_API_KEY=your-firebase-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your-messaging-sender-id
VITE_FIREBASE_APP_ID=your-firebase-app-id
VITE_FIREBASE_VAPID_KEY=your-web-push-certificate-key-pair
```

The client uses `VITE_API_URL` for all server requests. Restart the Vite client after changing environment variables.

### Server Environment Setup

```env
DATABASE_URL="YOUR_DATABASE_URL"
PORT=PORT_NUMBER
TLS_KEY_PATH=PATH_TO_YOUR_TLS_KEY
TLS_CERT_PATH=PATH_TO_YOUR_TLS_CERT
HTTP_REDIRECT_PORT=REDIRECT_PORT_NUMBER
SUPABASE_URL=SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY=SUPABASE_SERVICE_ROLE_KEY
DEFAULT_PROFILE_IMAGE_URL=PUBLIC_URL_OF_PROFILE_DEFAULT_IMAGE
PUBLIC_SERVER_URL=PUBLIC_URL_OF_SERVER
PUBLIC_CLIENT_URL=http://localhost:5173
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
GEMINI_MODEL=gemini-3.5-flash-lite

# Firebase configuration for the server to use Firebase Admin SDK.
FIREBASE_TYPE=service_account
FIREBASE_PROJECT_ID=YOUR_FIREBASE_PROJECT_ID
FIREBASE_PRIVATE_KEY_ID=YOUR_FIREBASE_PRIVATE_KEY_ID
FIREBASE_PRIVATE_KEY="YOUR_FIREBASE_PRIVATE_KEY"
FIREBASE_CLIENT_EMAIL="YOUR_FIREBASE_CLIENT_EMAIL"
FIREBASE_CLIENT_ID="YOUR_FIREBASE_CLIENT_ID"
FIREBASE_AUTH_URI="https://accounts.google.com/o/oauth2/auth"
FIREBASE_TOKEN_URI="https://oauth2.googleapis.com/token"
FIREBASE_AUTH_PROVIDER_X509_CERT_URL="https://www.googleapis.com/oauth2/v1/certs"
FIREBASE_CLIENT_X509_CERT_URL="https://www.googleapis.com/robot/v1/metadata/x509/YOUR_FIREBASE_CLIENT_EMAIL"
FIREBASE_UNIVERSE_DOMAIN="googleapis.com"

# Number of days before a saved job deadline to send a reminder.
SAVED_JOB_DEADLINE_REMINDER_DAYS=3

# Email configuration for sending emails from the server.
SENDGRID_API_KEY=SENDGRID_API_KEY
SENDGRID_FROM_EMAIL=SENDGRID_FROM_EMAIL
GEMINI_API_KEY=your-api-key
GEMINI_MODEL=gemini-3.5-flash-lite
```

Email templates are compiled into `apps/server/dist/emails` by the server build. The server uses the source `.tsx` templates during development and the compiled `.js` templates in production; custom template directory or extension settings can be supplied with `EMAIL_TEMPLATES_DIRECTORY` and `EMAIL_TEMPLATE_EXTENSION`.

## Proposed Features
- haven't thought any new ones!

## Google Sign-In Setup
Google sign-in needs a Google OAuth Client ID on both the server and the client.

**Option 1 (easiest):** ask the team on Discord for the shared Client ID.

**Option 2: create your own**
1. Go to [Google Cloud Console](https://console.cloud.google.com/) and create a project
2. Go to **APIs & Services → OAuth consent screen** and configure it (External, add your email as a test user)
3. Go to **APIs & Services → Credentials → Create credentials → OAuth client ID**
4. Choose **Web application**
5. Under **Authorized JavaScript origins**, add `http://localhost:5173`
6. Copy the generated **Client ID**

**Then add the same Client ID to both env files:**
- `apps/server/.env` → `GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com`
- `apps/client/.env.local` → `VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com`

Restart both servers after editing the env files.
7. make sure to keep postgreSQL open 

## HTTPS Development Server

The server runs over HTTPS when started with `npm run dev` or `npm start`. For local development, install [mkcert](https://github.com/FiloSottile/mkcert), then generate a trusted local certificate:

```bash
mkcert -install
mkdir -p apps/server/certs
mkcert -key-file apps/server/certs/localhost-key.pem -cert-file apps/server/certs/localhost.pem localhost 127.0.0.1 ::1
```

### Windows PowerShell

Open PowerShell as Administrator when installing `mkcert` and its local certificate authority:

```powershell
winget install --id FiloSottile.mkcert -e
mkcert -install
New-Item -ItemType Directory -Force -Path .\apps\server\certs
mkcert -key-file .\apps\server\certs\localhost-key.pem -cert-file .\apps\server\certs\localhost.pem localhost 127.0.0.1 ::1
```

If `winget` is unavailable, install `mkcert` with Chocolatey instead:

```powershell
choco install mkcert
mkcert -install
```

Add these values to `apps/server/.env`:

```env
PORT=3000
TLS_KEY_PATH=certs/localhost-key.pem
TLS_CERT_PATH=certs/localhost.pem
HTTP_REDIRECT_PORT=3001
PUBLIC_SERVER_URL=https://localhost:3000
```

The certificate and private key are local development files and must not be committed. Open the API at `https://localhost:3000`.
`PUBLIC_SERVER_URL` is used by the server when returning relative profile picture paths. Absolute profile picture URLs are returned unchanged.

## Gemini AI API setup

This application uses Gemini API to provide AI generated resume feedback

### Create a Gemini API Key

1. Go to [Google AI Studio](https://aistudio.google.com/).
2. Sign in with your Google account.
3. Navigate to [API Keys](https://aistudio.google.com/api-keys).
4. Click `Create API Key`.
5. Select an existing Google Cloud project or create a new one.
6. Copy the generated API key.


### Server Environment Setup

Add the following environment variables to `apps/server/.env`:

```env
GEMINI_API_KEY=your-api-key
GEMINI_MODEL=gemini-3.5-flash-lite
```

Replace `your-api-key` with the API key generated in Google AI Studio.

Do not share your API key or commit your `.env` file to GitHub.
