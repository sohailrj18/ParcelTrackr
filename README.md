# ParcelTrackr — Parcel Tracking & Management

A parcel booking, shipment management and delivery-tracking frontend with role-specific experiences for administrators, customers and delivery personnel.

**Live demo:** https://parcel-trackr-alpha.vercel.app/

> This repository contains the React frontend. The production API/backend is configured separately and is not included in this repository. The hosted showcase runs in demo mode with synthetic data.

## Overview

ParcelTrackr demonstrates parcel operations across the shipment lifecycle, from booking and payment selection to assignment, delivery updates and tracking.

## Features

- **Role-based experiences:** separate Admin, Customer and Delivery Personnel views.
- **Parcel booking:** capture sender/receiver and parcel details, estimate charges and select a payment option.
- **Shipment operations:** assign delivery personnel, update parcel and payment statuses, and manage multiple records.
- **Tracking:** view parcel progress, delivery information and map-based address information.
- **Payments:** Stripe integration for the live payment flow; demo checkout uses simulated payment choices and does not move real money.
- **Admin dashboard:** operational summaries, parcel statistics, alerts and management workflows.
- **Search and pagination:** find and manage parcels across larger lists.
- **Notifications:** status and assignment feedback through alert and toast components.
- **Responsive interface:** layouts adapt to desktop and mobile screens.

## Demo accounts

The hosted demo uses synthetic records. Use the following accounts; the demo password is `demo123`.

| Role | Email |
|---|---|
| Admin | `admin@demo.parceltrackr.test` |
| Customer | `customer@demo.parceltrackr.test` |
| Delivery Personnel | `driver@demo.parceltrackr.test` |

Demo changes are stored in the current browser's local storage. They are not shared with other visitors or devices. The bundled data is sample data, not real customer information.

## Technology

| Area | Technologies |
|---|---|
| Frontend | React 18, React Router, Vite |
| Language | JavaScript |
| Styling | Tailwind CSS |
| API communication | Axios |
| Authentication | Firebase Authentication (production mode) |
| Server state | TanStack Query |
| Payments | Stripe |
| Maps | Leaflet, React Leaflet |
| Charts | ApexCharts |
| Forms and feedback | React Hook Form, SweetAlert2, React Toastify |

## Run locally

### Prerequisites

- Node.js 18 or later
- npm

### Install and start

```bash
git clone https://github.com/sohailrj18/ParcelTrackr.git
cd ParcelTrackr
npm install
npm run dev
```

Open the local Vite URL shown in the terminal (normally http://localhost:5173).

Demo mode is enabled by default. In this mode, the frontend uses the bundled sample data and does not require Firebase credentials, a database or a separate API server.

### Available scripts

```bash
npm run dev
npm run build
npm run preview
npm run lint
```

## Production configuration

To connect the frontend to a separately deployed API, configure the environment in the hosting platform or in a local `.env` file:

```env
VITE_DEMO_MODE=false
VITE_API_URL=https://your-api.example.com
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_firebase_auth_domain
VITE_FIREBASE_PROJECT_ID=your_firebase_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_firebase_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_firebase_messaging_sender_id
VITE_FIREBASE_APP_ID=your_firebase_app_id
```

Use the Firebase Web App configuration from your own Firebase project. Configure Stripe on the server side of the payment integration; never place secret keys in frontend environment variables. Values prefixed with `VITE_` are exposed to the browser bundle and must not contain private secrets.

The API URL must point to a reachable HTTPS backend in a public deployment. The backend and shared database are outside the scope of this frontend repository.

## Demo data

The baseline dataset is stored in `src/data/demo-seed.json`. Demo-mode edits are persisted in the current browser. Clear the application's local storage to reset local changes, or update the seed file and rebuild to change the baseline demo records.

## Project structure

```text
src/
├── components/       # Reusable UI components
├── data/             # Bundled demo data
├── Firebase/         # Firebase client configuration
├── hooks/            # Reusable hooks
├── pages/            # Role-specific application pages
├── routes/           # Application routing
└── ...
```

## Scope and limitations

- This repository is the frontend client, not the Node.js/Express backend.
- Demo mode is intended for portfolio evaluation and uses browser-local data.
- Demo checkout is simulated; it does not process real payments.
- Production use requires a separately deployed API, database, Firebase project and correctly configured payment services.

## Author

**Mohammed Sohail**

- GitHub: https://github.com/sohailrj18
- LinkedIn: https://www.linkedin.com/in/sohailrj18/
- Portfolio: https://portolio-m.vercel.app/
