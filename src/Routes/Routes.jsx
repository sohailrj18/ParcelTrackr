import { lazy, Suspense } from "react";
import { createBrowserRouter } from "react-router-dom";
import Root from "../Layout/Root";
import ErrorPage from "../pages/ErrorPage/ErrorPage";
import PrivateRoute from "./PrivatRoute";
import AdminRoute from "./AdminRoute";
import DeliveryMenRoute from "./DeliveryMenRoute";
import { API_BASE_URL } from "../config/api";
import { demoMode } from "../Firebase/firebase.config";
import { loadDemoParcel } from "../config/demo-api";

const Home = lazy(() => import("../pages/Home/Home/Home"));
const Dashboard = lazy(() => import("../Layout/Dashboard"));
const Login = lazy(() => import("../pages/Login/Login"));
const SignUp = lazy(() => import("../pages/SignUp/SignUp"));
const BookParcel = lazy(() => import("../pages/Dashboard/Users/BookParcel/BookParcel"));
const MyPercel = lazy(() => import("../pages/Dashboard/Users/MyParcel/MyParcel"));
const MyProfile = lazy(() => import("../pages/Dashboard/Users/MyProfile/MyProfile"));
const UpdateParcel = lazy(() => import("../pages/Dashboard/Users/UpdateParcel/UpdateParcel"));
const Statistics = lazy(() => import("../pages/Dashboard/Admin/Statistics/Statistics"));
const AllParcel = lazy(() => import("../pages/Dashboard/Admin/AllParcel/AllParcel"));
const AllUsers = lazy(() => import("../pages/Dashboard/Admin/AllUsers/AllUsers"));
const AllDeliveryMen = lazy(() => import("../pages/Dashboard/Admin/AllDeliveryMen/AllDeliveryMen"));
const MyDelivery = lazy(() => import("../pages/Dashboard/DeliveryMen/MyDelviery/MyDelivery"));
const MyReviews = lazy(() => import("../pages/Dashboard/DeliveryMen/MyReviews/MyReviews"));
const Payment = lazy(() => import("../pages/Dashboard/Users/Payment/Payment"));
const PaymentHistory = lazy(() => import("../pages/Dashboard/Users/Payment/PaymentHistory"));
const QuesAns = lazy(() => import("../pages/Notification/QuesAns"));

const lazyPage = (element) => (
  <Suspense fallback={<div className="p-6 text-center" role="status">Loading page...</div>}>
    {element}
  </Suspense>
);

const loadParcel = ({ params }) => {
  if (demoMode) {
    return loadDemoParcel(params.id);
  }
  return fetch(`${API_BASE_URL}/parcels/${encodeURIComponent(params.id)}`);
};

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Root></Root>,
    errorElement: <ErrorPage></ErrorPage>,
    children: [
      {
        path: "/",
        element: lazyPage(<Home />),
      },
      {
        path: "notification",
        element: lazyPage(<QuesAns />),
      },

      {
        path: "login",
        element: lazyPage(<Login />),
      },
      {
        path: "signup",
        element: lazyPage(<SignUp />),
      },
    ],
  },

  {
    path: "dashboard",
    element: lazyPage(
      <PrivateRoute>
        <Dashboard />
      </PrivateRoute>
    ),
    errorElement: <ErrorPage></ErrorPage>,
    children: [
      // user routes
      {
        path: "bookAParcel",
        element: lazyPage(<BookParcel />),
      },
      {
        path: "myParcel",
        element: lazyPage(<MyPercel />),
      },
      {
        path: "updateParcels/:id",
        element: lazyPage(<UpdateParcel />),
        loader: loadParcel,
      },
      {
        path: "myProfile",
        element: lazyPage(<MyProfile />),
      },
      {
        path: "payments/:id",
        element: lazyPage(<Payment />),
        loader: loadParcel,
      },
      { path: "paymenthistory", element: lazyPage(<PaymentHistory />) },

      // admin routes
      {
        path: "statistics",
        element: lazyPage(
          <AdminRoute>
            <Statistics />
          </AdminRoute>
        ),
      },
      {
        path: "allParcel",
        element: lazyPage(
          <AdminRoute>
            <AllParcel />
          </AdminRoute>
        ),
      },
      {
        path: "allUser",
        element: lazyPage(
          <AdminRoute>
            <AllUsers />
          </AdminRoute>
        ),
      },
      {
        path: "allDeliveryMen",
        element: lazyPage(
          <AdminRoute>
            <AllDeliveryMen />
          </AdminRoute>
        ),
      },

      // deliverymen routes
      {
        path: "myDelivery",
        element: lazyPage(
          <DeliveryMenRoute>
            <MyDelivery />
          </DeliveryMenRoute>
        ),
      },
      {
        path: "myReviews",
        element: lazyPage(
          <DeliveryMenRoute>
            <MyReviews />
          </DeliveryMenRoute>
        ),
      },
    ],
  },
]);
