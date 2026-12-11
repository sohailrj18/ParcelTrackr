import PropTypes from "prop-types";
import { FaCalendarAlt, FaMapMarkerAlt, FaUser, FaUserTie } from "react-icons/fa";

const AdminParcelDetails = ({ parcel = null, assignedTo = null, onClose }) => {
  if (!parcel) return null;

  const details = [
    { label: "Booked by", value: parcel.name || "Not available", secondary: parcel.email || "", icon: <FaUser /> },
    { label: "Booking date", value: parcel.bookingDate || "Not available", icon: <FaCalendarAlt /> },
    { label: "Delivery address", value: parcel.deliveryAddress || "Not provided", icon: <FaMapMarkerAlt /> },
    { label: "Assigned delivery person", value: assignedTo?.name || parcel.deliveryPersonName || "Not assigned", secondary: assignedTo?.email || "", icon: <FaUserTie /> },
    { label: "Estimated delivery", value: parcel.assignedDate || parcel.requestedDeliveryDate || "Not scheduled", icon: <FaCalendarAlt /> },
    { label: "Parcel price", value: `$${(Number(parcel.price) || 0).toFixed(2)}`, icon: <span className="font-bold">$</span> },
  ];

  const statusClass = parcel.status === "Delivered"
    ? "bg-emerald-100 text-emerald-800"
    : parcel.status === "Cancelled"
      ? "bg-rose-100 text-rose-800"
      : parcel.status === "On The Way"
        ? "bg-sky-100 text-sky-800"
        : "bg-amber-100 text-amber-800";

  return (
    <dialog open className="modal" aria-labelledby="parcel-details-title">
      <section className="modal-box max-h-[90vh] max-w-2xl overflow-y-auto p-0">
        <header className="rounded-t-2xl bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-900 p-6 text-white sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-semibold uppercase tracking-wider text-blue-200">Parcel details</p>
              <h2 id="parcel-details-title" className="mt-1 break-all font-mono text-xl font-bold sm:text-2xl">{parcel._id}</h2>
              <span className={`mt-3 inline-flex rounded-full px-3 py-1 text-sm font-semibold ${statusClass}`}>
                {parcel.status || "Pending"}
              </span>
            </div>
            <button type="button" className="btn btn-circle btn-sm btn-ghost text-white" aria-label="Close parcel details" onClick={onClose}>
              ✕
            </button>
          </div>
        </header>

        <div className="grid gap-3 p-5 sm:grid-cols-2 sm:p-7">
          {details.map((detail) => (
            <article key={detail.label} className="flex min-w-0 gap-3 rounded-xl border border-base-300 bg-base-100 p-4 shadow-sm">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-700" aria-hidden="true">
                {detail.icon}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wide text-base-content/60">{detail.label}</p>
                <p className="mt-1 break-words font-semibold text-base-content">{detail.value}</p>
                {detail.secondary && <p className="mt-0.5 break-all text-sm text-base-content/65">{detail.secondary}</p>}
              </div>
            </article>
          ))}
          <article className="rounded-xl border border-base-300 bg-base-100 p-4 shadow-sm sm:col-span-2">
            <p className="text-xs font-medium uppercase tracking-wide text-base-content/60">Parcel information</p>
            <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2 text-sm text-base-content">
              <span>Type: <strong>{parcel.parcelType || "Not specified"}</strong></span>
              <span>Weight: <strong>{parcel.parcelWeight ? `${parcel.parcelWeight} kg` : "Not specified"}</strong></span>
              <span>Payment: <strong>{parcel.paymentStatus || "Not available"}</strong></span>
            </div>
          </article>
        </div>
      </section>
      <button type="button" className="modal-backdrop" aria-label="Close parcel details" onClick={onClose} />
    </dialog>
  );
};

AdminParcelDetails.propTypes = {
  parcel: PropTypes.shape({
    _id: PropTypes.string,
    name: PropTypes.string,
    email: PropTypes.string,
    bookingDate: PropTypes.string,
    deliveryAddress: PropTypes.string,
    deliveryPersonName: PropTypes.string,
    assignedDate: PropTypes.string,
    requestedDeliveryDate: PropTypes.string,
    price: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    status: PropTypes.string,
    parcelType: PropTypes.string,
    parcelWeight: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    paymentStatus: PropTypes.string,
  }),
  assignedTo: PropTypes.shape({
    name: PropTypes.string,
    email: PropTypes.string,
  }),
  onClose: PropTypes.func.isRequired,
};

export default AdminParcelDetails;
