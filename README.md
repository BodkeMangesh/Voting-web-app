# Voting Web App

A modern voting portal built with a static frontend and an Express/Node.js backend. The app supports voter registration, vote casting, voter search, contact/feedback submission, and an admin dashboard.

## Features

- Voter registration with eligibility checks
- Secure vote submission
- Voter search by name, Aadhaar, or voter ID
- Contact and feedback forms
- Admin login and summary dashboard
- JSON file persistence for simple data storage

## Backend structure

- `public/server/server.js` — main Express server
- `public/server/data/voters.json` — voter records storage
- `public/server/data/feedback.json` — feedback entries storage
- `public/server/contacts.json` — contact form submissions
- `public/server/users.json` — admin user credentials

## API endpoints

- `GET /api/candidates`
- `POST /api/register`
- `POST /api/vote`
- `GET /api/search?q=...`
- `POST /api/contact`
- `POST /api/feedback`
- `POST /api/admin/login`
- `GET /api/admin/summary`
- `GET /api/summary`

## Run locally

```bash
npm install
npm start
```

Then open `http://localhost:3000` in your browser.

## Admin access

- Username: `admin`
- Password: `admin123`

## Notes

- The backend serves the frontend from `public/`.
- JSON files are used for lightweight storage and are created automatically if missing.
