import PropTypes from "prop-types";
import { FaBox, FaCheckCircle, FaClock, FaEuroSign, FaTimesCircle, FaTruck } from "react-icons/fa";

const formatEuro = (amount) => `${Number(amount || 0).toFixed(2)} €`;

const AdminAccountDetails = ({
  account = null,
  accountType,
  parcels,
  parcelsLoading,
  parcelsError = null,
  onClose,
}) => {
  if (!account) return null;

  const accountParcels = parcels.filter((parcel) => {
    if (accountType === "delivery") {
      return String(parcel.deliveryManId || "") === String(account._id);
    }
    return String(parcel.email || "").toLowerCase() === String(account.email || "").toLowerCase();
  });
  const delivered = accountParcels.filter((parcel) => parcel.status === "Delivered");
  const onTheWay = accountParcels.filter((parcel) => parcel.status === "On The Way");
  const pending = accountParcels.filter((parcel) => parcel.status === "pending");
  const cancelled = accountParcels.filter((parcel) => parcel.status === "Cancelled");
  const totalOrderValue = accountParcels.reduce(
    (total, parcel) => total + (Number(parcel.price) || 0),
    0
  );
  const deliveredValue = delivered.reduce(
    (total, parcel) => total + (Number(parcel.price) || 0),
    0
  );
  const commission = deliveredValue * 0.2;
  const receivedCommission = delivered
    .filter((parcel) => parcel.paymentStatus === "paid")
    .reduce((total, parcel) => total + (Number(parcel.price) || 0) * 0.2, 0);
  const pendingCommission = delivered
    .filter((parcel) => parcel.paymentStatus !== "paid" && parcel.paymentStatus !== "not_required")
    .reduce((total, parcel) => total + (Number(parcel.price) || 0) * 0.2, 0);

  const metrics = accountType === "delivery"
    ? [
        { label: "Total assigned orders", value: accountParcels.length, icon: <FaBox />, color: "bg-blue-100 text-blue-700" },
        { label: "Delivered", value: delivered.length, icon: <FaCheckCircle />, color: "bg-emerald-100 text-emerald-700" },
        { label: "On the way", value: onTheWay.length, icon: <FaTruck />, color: "bg-sky-100 text-sky-700" },
        { label: "Pending", value: pending.length, icon: <FaClock />, color: "bg-amber-100 text-amber-700" },
        { label: "Cancelled", value: cancelled.length, icon: <FaTimesCircle />, color: "bg-rose-100 text-rose-700" },
        { label: "Total commission (20%)", value: formatEuro(commission), icon: <FaEuroSign />, color: "bg-violet-100 text-violet-700" },
        { label: "Commission received", value: formatEuro(receivedCommission), icon: <FaCheckCircle />, color: "bg-teal-100 text-teal-700" },
        { label: "Commission pending", value: formatEuro(pendingCommission), icon: <FaClock />, color: "bg-orange-100 text-orange-700" },
      ]
    : [
        { label: "Total orders", value: accountParcels.length, icon: <FaBox />, color: "bg-blue-100 text-blue-700" },
        { label: "Delivered", value: delivered.length, icon: <FaCheckCircle />, color: "bg-emerald-100 text-emerald-700" },
        { label: "On the way", value: onTheWay.length, icon: <FaTruck />, color: "bg-sky-100 text-sky-700" },
        { label: "Pending", value: pending.length, icon: <FaClock />, color: "bg-amber-100 text-amber-700" },
        { label: "Cancelled", value: cancelled.length, icon: <FaTimesCircle />, color: "bg-rose-100 text-rose-700" },
        { label: "Total order value", value: formatEuro(totalOrderValue), icon: <FaEuroSign />, color: "bg-violet-100 text-violet-700" },
      ];

  return (
    <dialog open className="modal" aria-labelledby="account-details-title">
      <section className="modal-box max-h-[90vh] max-w-3xl overflow-y-auto p-0">
        <header className="rounded-t-2xl bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-900 p-6 text-white sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white/15 text-2xl font-bold">
                {account.name?.charAt(0)?.toUpperCase() || "?"}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold uppercase tracking-wider text-blue-200">
                  {accountType === "delivery" ? "Delivery person details" : "User details"}
                </p>
                <h2 id="account-details-title" className="mt-1 truncate text-2xl font-bold">
                  {account.name || "Unnamed account"}
                </h2>
                <p className="mt-1 break-all text-sm text-blue-100">{account.email}</p>
              </div>
            </div>
            <button type="button" className="btn btn-circle btn-sm btn-ghost text-white" aria-label="Close details" onClick={onClose}>
              ✕
            </button>
          </div>
        </header>

        <div className="space-y-5 p-5 sm:p-7">
          {accountType === "delivery" && (
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-base-content/70">
              <span>Phone: <strong className="text-base-content">{account.phoneNumber || "Not provided"}</strong></span>
              <span>Average review: <strong className="text-base-content">{(Number(account.averageReview) || 0).toFixed(1)} / 5</strong></span>
            </div>
          )}

          {parcelsLoading ? (
            <div className="flex justify-center py-10" role="status" aria-label="Loading order details">
              <span className="loading loading-spinner loading-lg text-primary" />
            </div>
          ) : parcelsError ? (
            <div className="alert alert-error" role="alert">
              <span>Could not load parcel details: {parcelsError.message}</span>
            </div>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {metrics.map((metric) => (
                  <article key={metric.label} className="flex min-w-0 items-center gap-3 rounded-xl border border-base-300 bg-base-100 p-4 shadow-sm">
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${metric.color}`} aria-hidden="true">
                      {metric.icon}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs leading-5 text-base-content/65">{metric.label}</p>
                      <p className="truncate text-lg font-bold text-base-content">{metric.value}</p>
                    </div>
                  </article>
                ))}
              </div>
              {accountType === "delivery" && (
                <p className="text-xs text-base-content/60">Commission is calculated as 20% of delivered order value.</p>
              )}
            </>
          )}
        </div>
      </section>
      <button type="button" className="modal-backdrop" aria-label="Close details" onClick={onClose} />
    </dialog>
  );
};

AdminAccountDetails.propTypes = {
  account: PropTypes.shape({
    _id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    name: PropTypes.string,
    email: PropTypes.string,
    phoneNumber: PropTypes.string,
    averageReview: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  }),
  accountType: PropTypes.oneOf(["user", "delivery"]).isRequired,
  parcels: PropTypes.arrayOf(PropTypes.shape({
    _id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    email: PropTypes.string,
    deliveryManId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    status: PropTypes.string,
    price: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    paymentStatus: PropTypes.string,
  })).isRequired,
  parcelsLoading: PropTypes.bool.isRequired,
  parcelsError: PropTypes.shape({ message: PropTypes.string }),
  onClose: PropTypes.func.isRequired,
};

export default AdminAccountDetails;
