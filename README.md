# Parcel Management System

An advanced and dynamic Parcel Management System built using the MERN stack. This platform enables seamless parcel bookings, efficient parcel assignment, and real-time parcel delivery tracking.

## Live Site URL
[Deploy on Vercel](https://vercel.com/new)

## Demo Login
- **Admin:** `admin@demo.parceltrackr.test`
- **Password:** `demo123`

---

## Key Features

1. **User Authentication**:
   - Secure login and registration system with Firebase Authentication.
   - Role-based access control (Admin, Delivery Personnel, User).

2. **Parcel Booking**:
   - Users can book parcels with detailed information like weight, delivery address, and receiver details.
   - Real-time pricing at $50 per kg, prorated for 0.1 kg increments and rounded to the nearest cent.
   - Booking uses a responsive guided form with a live weight-based estimate, France-default European phone codes, and an editable reverse-geocoded address from a satellite map pin instead of manual coordinates.
   - New bookings continue to a payment-choice page for Pay Now or Cash on Delivery. The local demo checkout offers simulated UPI, card, and net-banking choices; it does not collect payment details or move real money. Live Stripe checkout currently supports cards, and additional methods must be enabled in the Stripe account.

3. **Admin Dashboard**:
   - Assign parcels to delivery personnel with one click.
   - Select multiple parcels to update their status, delivery assignment, or payment status/method in one action.
   - Monitor parcel statuses (Pending, On the Way, Delivered) in real-time.
   - Admins receive alerts for unassigned orders, new parcels, and order updates, with links to the affected parcels.
   - Update alerts call out which parcel fields changed, including delivery assignment, status, and payment confirmation.
   - Assignment dates are limited to the customer's requested date plus one day; overdue parcels can be scheduled for any future date and are marked overdue.

4. **Delivery Management**:
   - Delivery personnel can view assigned parcels and update statuses.
   - Customers see the assigned delivery person's name, order status, expected delivery date, and payment status.
   - Customers receive order updates, and delivery personnel are alerted to new assignments.
   - Marking a parcel delivered requires the delivery person to confirm whether payment was received.
   - Cancelled orders that have not been paid are marked as payment not required and appear that way in payment history.
   - Delivery personnel sign in directly to their delivery dashboard, which includes the logout control.
   - The delivery dashboard includes live parcel counters, a due-today view, clickable status filters, delivered order value totals, and a 20% per-order commission summary. Earnings from delivered parcels are split into received (payment confirmed) and pending (payment outstanding).
   - Integrated live map to locate delivery addresses.

5. **Search and Filter**:
   - Search parcels by delivery address, status, or receiver name.
   - Pagination for managing large datasets efficiently.

6. **Payment Integration**:
   - Integrated payment system using Stripe for secure transactions.

7. **Data Visualization**:
   - Admin dashboard includes ApexCharts for parcel statistics and performance metrics.

8. **Real-time Updates**:
   - Implemented with React Query (TanStack Query) for live data fetching and state management. Customer and delivery dashboards check for parcel updates every 15 seconds.

9. **Responsive Design**:
   - Dashboard panels and forms reflow across screen sizes, while wide data tables scroll horizontally on mobile.
   - Mobile-first design using TailwindCSS and optimized for all screen sizes.

10. **User-Friendly Notifications**:
    - Integrated SweetAlert2 and React Toastify for intuitive alerts and notifications.

---

## 🛠️ Technology Stack  

| Category           | Technologies Used |
|-------------------|------------------|
| **Frontend**     | React, React Router, Axios, TailwindCSS |
| **Backend**      | Node.js, Express.js, MongoDB |
| **Authentication** | Firebase Authentication |
| **Payments**     | Stripe |
| **State Management** | React Query (TanStack Query) |
| **Data Visualization** | ApexCharts |

---
## 📜 Dependencies  
```json
"dependencies": {
  "@stripe/react-stripe-js": "^3.1.1",
  "@stripe/stripe-js": "^5.5.0",
  "@tanstack/react-query": "^5.64.1",
  "apexcharts": "^4.3.0",
  "axios": "^1.7.9",
  "firebase": "^11.2.0",
  "localforage": "^1.10.0",
  "match-sorter": "^8.0.0",
  "moment": "^2.30.1",
  "react": "^18.3.1",
  "react-apexcharts": "^1.7.0",
  "react-confetti": "^6.2.2",
  "react-dom": "^18.3.1",
  "react-helmet-async": "^2.0.5",
  "react-hook-form": "^7.54.2",
  "react-icons": "^5.4.0",
  "react-moment": "^1.1.3",
  "react-router-dom": "^7.1.2",
  "react-toastify": "^11.0.3",
  "react-use": "^17.6.0",
  "sort-by": "^0.0.2",
  "sweetalert2": "^11.15.10"
}
```

---

## 🛠 Installation & Setup  

### **Prerequisites**  
- Node.js (>= 18)  
- MongoDB Database  
- Firebase Authentication  
- Stripe Account  

### **Steps**  

#### 1️⃣ Clone the repository  
```sh
git clone https://github.com/your-repo/parcel-management-system.git
cd parcel-management-system
```

#### 2️⃣ Install dependencies  
```sh
npm install
```

#### 3️⃣ Optionally configure local environment
```sh
copy .env.example .env
```

#### 4️⃣ Start the frontend
```sh
npm run dev
```

---

## Local Demo Data

Demo mode is enabled by default, so Firebase, MongoDB, and a separate API server
are not needed. The frontend loads its baseline records from
`src/data/demo-seed.json`; this file is bundled into the site at build time.
Run `npm run dev` and open the Vite URL (usually `http://localhost:5173`).

Use any of these accounts on the login page (password for each is `demo123`):

| Role | Email |
|---|---|
| Admin | `admin@demo.parceltrackr.test` |
| Customer | `customer@demo.parceltrackr.test` |
| Delivery person | `driver@demo.parceltrackr.test` |

The bundled seed contains 400 customers, 50 delivery people, and 670 parcels with
varied addresses, parcel types, weights, prices, payment states, and statuses.
It includes delivered and cancelled parcels dated on the seed day. Names,
addresses, phone numbers, and Gmail/Outlook-style emails are synthetic and are
not contact details for real customers.

In demo mode, changes are saved in that browser's local storage. A static Vercel
deployment therefore works without a database or API, but changes are not shared
between visitors or devices. To reset local changes, clear the browser storage
entry `parceltrackr-live-demo-data-v2`. To edit the baseline dataset, update
`src/data/demo-seed.json` and redeploy. Admins can add or remove demo accounts;
new accounts use the password `demo123`.

Demo parcel IDs use `DDMMYYYYNN` (for example, `0911202601` means the first parcel
booked on November 9, 2026). The sequence restarts each day and increases for
each new parcel booked that day.

## Production Configuration

For a static demo deployment on Vercel, set `VITE_DEMO_MODE=true` in the
project's build environment. The bundled JSON seed is used directly, so no
database, API URL, or server process is required. This mode is for showcasing
the app with synthetic data, not for shared customer accounts or synchronized
changes.

For a real production service with shared accounts and data, set
`VITE_DEMO_MODE=false` and provide a publicly reachable API backed by a shared
database. Set `VITE_API_URL` to that API's HTTPS base URL in the hosting build
environment; never use `localhost` for a public deployment.

Production builds use real Firebase authentication. Fill in the Firebase Web App
values from your Firebase project settings:

```env
VITE_DEMO_MODE=false
VITE_API_URL=https://your-production-api.example.com
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_firebase_auth_domain
VITE_FIREBASE_PROJECT_ID=your_firebase_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_firebase_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_firebase_messaging_sender_id
VITE_FIREBASE_APP_ID=your_firebase_app_id
```

Restart the Vite development server after changing `.env`. These `VITE_` values
are included in the client bundle, so do not put server secrets in them. In
Firebase mode, changing the email in the users database does not by itself
change the Firebase Authentication email; the production API and account flow
must update both records.

---

## 🚀 Future Improvements  

🔹 **Real-time Chat** – Enable chat between users and delivery personnel.  
🔹 **AI-Driven Route Optimization** – Optimize parcel delivery routes with AI.  
🔹 **Parcel Insurance** – Introduce insurance options for parcel security.  
🔹 **Advanced Tracking** – Improve live tracking accuracy and analytics.  


---

## 🤝 Contributing  
Feel free to contribute by creating pull requests or reporting issues. Happy coding! 🚀  

---
## Live Site URL
[Parcel Management System](https://parceltrackr-24489.web.app/)
---
🚀 **Enjoy seamless parcel booking and tracking with Parcel Management System!** 📦📍
