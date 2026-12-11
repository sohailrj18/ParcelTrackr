import { useState } from "react";
import { Link } from "react-router-dom";
import {
  FaArrowRight,
  FaBox,
  FaCheckCircle,
  FaCreditCard,
  FaMapMarkerAlt,
  FaSearch,
  FaShieldAlt,
  FaTruck,
} from "react-icons/fa";
import { MdOutlineTrackChanges } from "react-icons/md";
import { Helmet } from "react-helmet-async";
import useAuth from "../../../hooks/useAuth";
import useAxiosPublic from "../../../hooks/useAxiosPublic";

const serviceHighlights = [
  {
    icon: <MdOutlineTrackChanges />,
    title: "Stay in the loop",
    description: "Follow each parcel from booking through delivery with clear order updates.",
  },
  {
    icon: <FaMapMarkerAlt />,
    title: "Precise delivery locations",
    description: "Pin the destination on a map and keep the written address editable.",
  },
  {
    icon: <FaCreditCard />,
    title: "Flexible payment",
    description: "Choose an available payment option during booking and see the payment status.",
  },
  {
    icon: <FaShieldAlt />,
    title: "One place for every parcel",
    description: "Manage bookings, delivery details, and payment history from your account.",
  },
];

const steps = [
  {
    number: "01",
    title: "Add your parcel details",
    description: "Tell us what you’re sending, its weight, and who should receive it.",
    icon: <FaBox />,
  },
  {
    number: "02",
    title: "Choose the destination",
    description: "Enter the delivery address, pin the location, and select a requested date.",
    icon: <FaMapMarkerAlt />,
  },
  {
    number: "03",
    title: "Track the progress",
    description: "See status changes and the assigned delivery person from your dashboard.",
    icon: <FaTruck />,
  },
];

const Home = () => {
  const { user, theme } = useAuth();
  const isDark = theme === "dark";
  const colors = isDark
    ? {
        page: "#0b1220",
        hero: "#020617",
        heroEnd: "#172554",
        heading: "#f8fafc",
        body: "#cbd5e1",
        surface: "#1e293b",
        surfaceBorder: "#334155",
        section: "#111827",
        accent: "#93c5fd",
      }
    : {
        page: "#f8fafc",
        hero: "#f8fafc",
        heroEnd: "#dbeafe",
        heading: "#0f172a",
        body: "#475569",
        surface: "#ffffff",
        surfaceBorder: "#dbeafe",
        section: "#eef4fb",
        accent: "#1d4ed8",
      };
  const role = user?.role;
  const axiosPublic = useAxiosPublic();
  const [trackingId, setTrackingId] = useState("");
  const [trackingParcel, setTrackingParcel] = useState(null);
  const [trackingError, setTrackingError] = useState("");
  const [isTracking, setIsTracking] = useState(false);

  const bookingPath = user ? "/dashboard/bookAParcel" : "/login";
  const dashboardPath = role === "Admin"
    ? "/dashboard/statistics"
    : role === "DeliveryMen"
      ? "/dashboard/myDelivery"
      : "/dashboard/myParcel";

  const handleTrackParcel = async (event) => {
    event.preventDefault();
    const parcelId = trackingId.trim();
    if (!parcelId) {
      setTrackingError("Enter your parcel ID to check its status.");
      setTrackingParcel(null);
      return;
    }

    setIsTracking(true);
    setTrackingError("");
    setTrackingParcel(null);
    try {
      const response = await axiosPublic.get(`/parcels/${encodeURIComponent(parcelId)}`);
      setTrackingParcel(response.data);
    } catch (error) {
      console.error("Could not look up parcel tracking:", error);
      setTrackingError(
        error.response?.status === 404
          ? "We couldn’t find a parcel with that ID. Check it and try again."
          : "Tracking is temporarily unavailable. Please try again."
      );
    } finally {
      setIsTracking(false);
    }
  };

  return (
    <main
      className="min-w-0 overflow-hidden"
      style={{
        backgroundColor: colors.page,
        color: colors.heading,
      }}
    >
      <Helmet>
        <title>ParcelTrackr | Send parcels with confidence</title>
        <meta
          name="description"
          content="Book, manage, and track your parcel deliveries with ParcelTrackr."
        />
      </Helmet>

      <section
        className="relative isolate overflow-hidden"
        style={{
          backgroundColor: colors.hero,
          backgroundImage: `radial-gradient(ellipse at 75% 35%, ${isDark ? "rgba(59,130,246,0.28)" : "rgba(59,130,246,0.12)"}, transparent 44%), linear-gradient(115deg, ${colors.hero} 0%, ${isDark ? "#0f172a" : "#eff6ff"} 56%, ${colors.heroEnd} 100%)`,
          color: colors.heading,
        }}
      >
        <div className="mx-auto grid min-h-[620px] max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <div
            className="relative z-10 max-w-2xl"
            style={{ color: colors.heading, display: "block", opacity: 1, visibility: "visible" }}
          >
            <div
              className="mb-6 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium"
              style={{
                backgroundColor: isDark ? "rgba(96, 165, 250, 0.1)" : "#ffffff",
                borderColor: isDark ? "rgba(147, 197, 253, 0.25)" : "#bfdbfe",
                color: isDark ? "#dbeafe" : "#1e40af",
              }}
            >
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              A clearer way to send and follow parcels
            </div>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Every delivery,
              <span className="block" style={{ color: colors.accent }}>
                handled with care.
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 sm:text-lg" style={{ color: colors.body }}>
              Book a parcel in a few simple steps, choose a precise delivery location, and follow its progress from your account.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to={bookingPath} className="btn h-12 border-0 bg-blue-600 px-6 text-white hover:bg-blue-500">
                Book a parcel <FaArrowRight aria-hidden="true" />
              </Link>
              {user ? (
                <Link
                  to={dashboardPath}
                  className="btn h-12 border px-6 hover:bg-white/10"
                  style={{
                    backgroundColor: isDark ? "rgba(255, 255, 255, 0.08)" : "#ffffff",
                    borderColor: isDark ? "rgba(255, 255, 255, 0.3)" : "#bfdbfe",
                    color: isDark ? "#ffffff" : "#1e40af",
                  }}
                >
                  Open my dashboard
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="btn h-12 border px-6 hover:bg-white/10"
                  style={{
                    backgroundColor: isDark ? "rgba(255, 255, 255, 0.08)" : "#ffffff",
                    borderColor: isDark ? "rgba(255, 255, 255, 0.3)" : "#bfdbfe",
                    color: isDark ? "#ffffff" : "#1e40af",
                  }}
                >
                  Sign in
                </Link>
              )}
            </div>
            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm" style={{ color: colors.body }}>
              <span className="inline-flex items-center gap-2"><FaCheckCircle className="text-emerald-400" /> Live order updates</span>
              <span className="inline-flex items-center gap-2"><FaCheckCircle className="text-emerald-400" /> Weight-based pricing</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl">
            <div className="absolute -inset-4 rounded-[2rem] bg-blue-500/20 blur-2xl" />
            <div
              className="relative overflow-hidden rounded-[1.75rem] border p-3 shadow-2xl backdrop-blur"
              style={{
                backgroundColor: isDark ? "rgba(15, 23, 42, 0.88)" : "rgba(255, 255, 255, 0.94)",
                borderColor: isDark ? "rgba(255, 255, 255, 0.15)" : "#bfdbfe",
                color: colors.heading,
              }}
            >
              <img
                src="https://i.ibb.co/QQNwrT0/delivary.webp"
                alt="Parcel delivery in progress"
                className="h-64 w-full rounded-2xl object-cover sm:h-80"
              />
              <div className="p-4 sm:p-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: colors.accent }}>Track a parcel</p>
                    <p className="mt-1 text-lg font-bold">Where is your delivery?</p>
                  </div>
                  <span
                    className="rounded-xl p-3 text-xl"
                    style={{
                      backgroundColor: isDark ? "rgba(59, 130, 246, 0.15)" : "#dbeafe",
                      color: colors.accent,
                    }}
                  >
                    <MdOutlineTrackChanges aria-hidden="true" />
                  </span>
                </div>
                <form onSubmit={handleTrackParcel} className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <label
                    className="input input-bordered flex min-w-0 flex-1 items-center gap-2"
                    style={{
                      backgroundColor: isDark ? "#0f172a" : "#f8fafc",
                      borderColor: isDark ? "#334155" : "#cbd5e1",
                      color: colors.heading,
                    }}
                  >
                    <FaSearch className="shrink-0" style={{ color: colors.body }} aria-hidden="true" />
                    <input
                      type="text"
                      value={trackingId}
                      onChange={(event) => setTrackingId(event.target.value)}
                      placeholder="Enter parcel ID"
                      aria-label="Parcel ID"
                      className="min-w-0 grow"
                      style={{ color: colors.heading }}
                    />
                  </label>
                  <button type="submit" className="btn border-0 bg-blue-600 text-white hover:bg-blue-500" disabled={isTracking}>
                    {isTracking ? <span className="loading loading-spinner loading-sm" /> : "Track"}
                  </button>
                </form>
                {trackingError && <p className="mt-3 text-sm text-rose-300" role="alert">{trackingError}</p>}
                {trackingParcel && (
                  <div
                    className="mt-4 rounded-xl border p-4"
                    style={{
                      backgroundColor: isDark ? "rgba(255, 255, 255, 0.05)" : "#eff6ff",
                      borderColor: isDark ? "rgba(255, 255, 255, 0.1)" : "#bfdbfe",
                    }}
                    role="status"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="break-all text-xs" style={{ color: colors.body }}>Parcel {trackingParcel._id}</p>
                    <span className="badge border-0 bg-blue-400/15 text-blue-200">{trackingParcel.status}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm" style={{ color: colors.body }}>
                      <span>Expected: {trackingParcel.requestedDeliveryDate || "Not set"}</span>
                    </div>
                    {user && (
                      <Link
                        to="/dashboard/myParcel"
                        className="mt-3 inline-flex items-center gap-2 text-sm font-semibold"
                        style={{ color: colors.accent }}
                      >
                        See all my parcels <FaArrowRight aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 py-16 sm:px-6 lg:px-8 lg:py-20" style={{ backgroundColor: colors.page }}>
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <p className="text-sm font-bold uppercase tracking-[0.2em]" style={{ color: colors.accent }}>ParcelTrackr essentials</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl" style={{ color: colors.heading }}>
              Shipping that feels simple
            </h2>
            <p className="mt-4" style={{ color: colors.body }}>
              Everything you need to book, follow, and manage parcel deliveries—without losing sight of the details.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {serviceHighlights.map(({ icon, title, description }) => (
              <article
                key={title}
                className="group rounded-2xl border p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg sm:p-6"
                style={{
                  backgroundColor: colors.surface,
                  borderColor: colors.surfaceBorder,
                  color: colors.heading,
                }}
              >
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-xl text-xl transition group-hover:bg-blue-600 group-hover:text-white"
                  style={{
                    backgroundColor: isDark ? "rgba(30, 64, 175, 0.4)" : "#eff6ff",
                    color: colors.accent,
                  }}
                >
                  {icon}
                </div>
                <h3 className="mt-5 text-lg font-bold" style={{ color: colors.heading }}>{title}</h3>
                <p className="mt-2 text-sm leading-6" style={{ color: colors.body }}>{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        className="px-4 py-16 sm:px-6 lg:px-8 lg:py-20"
        style={{ backgroundColor: colors.section }}
      >
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <p className="text-sm font-bold uppercase tracking-[0.2em]" style={{ color: colors.accent }}>A straightforward journey</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl" style={{ color: colors.heading }}>
              From booking to delivered
            </h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {steps.map(({ number, title, description, icon }) => (
              <article
                key={number}
                className="relative rounded-2xl border p-6 shadow-sm"
                style={{
                  backgroundColor: colors.surface,
                  borderColor: colors.surfaceBorder,
                  color: colors.heading,
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold tracking-widest" style={{ color: colors.accent }}>{number}</span>
                  <span
                    className="rounded-xl p-3 text-lg"
                    style={{
                      backgroundColor: isDark ? "rgba(30, 64, 175, 0.4)" : "#eff6ff",
                      color: colors.accent,
                    }}
                  >
                    {icon}
                  </span>
                </div>
                <h3 className="mt-5 text-xl font-bold" style={{ color: colors.heading }}>{title}</h3>
                <p className="mt-2 leading-6" style={{ color: colors.body }}>{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 py-16 sm:px-6 lg:px-8 lg:py-20" style={{ backgroundColor: colors.page }}>
        <div
          className="mx-auto max-w-7xl overflow-hidden rounded-3xl px-6 py-10 text-white shadow-xl sm:px-10 lg:flex lg:items-center lg:justify-between lg:px-14"
          style={{
            backgroundImage: isDark
              ? "linear-gradient(110deg,#1d4ed8,#1e40af,#312e81)"
              : "linear-gradient(110deg,#1e40af,#1d4ed8,#4338ca)",
          }}
        >
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-blue-200">Ready when you are</p>
            <h2 className="mt-3 text-3xl font-bold sm:text-4xl">Make your next delivery easier.</h2>
            <p className="mt-3 text-blue-100">
              Start a booking, choose a delivery point, and keep the parcel journey in view.
            </p>
          </div>
          <Link to={bookingPath} className="btn mt-6 border-0 bg-white text-blue-800 hover:bg-blue-50 lg:mt-0">
            Book a parcel <FaArrowRight aria-hidden="true" />
          </Link>
        </div>
      </section>
    </main>
  );
};

export default Home;
