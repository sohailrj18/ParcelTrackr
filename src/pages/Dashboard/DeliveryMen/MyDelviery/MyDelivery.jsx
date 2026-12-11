import { FaLocationDot } from "react-icons/fa6";
import { FaBoxOpen, FaCalendarCheck, FaCheckCircle, FaClock, FaDollarSign, FaSignOutAlt, FaTruck } from "react-icons/fa";
import Swal from "sweetalert2";
import useAuth from "../../../../hooks/useAuth";
import useAxiosSecure from "../../../../hooks/useAxiosSecure";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";


import { Marker, Popup, TileLayer } from "react-leaflet";
import { MapContainer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import { Helmet } from "react-helmet-async";
import { getPaymentStatusLabel } from "../../../../../shared/payment-status.js";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});



const DeliveryList = () => {

  const { user, logOut } = useAuth();
  const navigate = useNavigate();
const axiosSecure = useAxiosSecure();
     const [showModal, setShowModal] = useState(false);
 const [selectedLocation, setSelectedLocation] = useState(null);
 const [selectedStatuses, setSelectedStatuses] = useState({});
 const [filterStatus, setFilterStatus] = useState("All");
 
 const handleSeeLocation = (latitude, longitude) => {
   setSelectedLocation( {latitude, longitude} );
  //  console.log("Latitude:", latitude, "Longitude:", longitude);
     setShowModal(true);
 };

  const handleLogout = async () => {
    try {
      await logOut();
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Could not log out delivery person:", error);
      await Swal.fire({
        title: "Logout failed",
        text: "You could not be logged out. Please try again.",
        icon: "error",
      });
    }
  };
  



  // Fetch assigned parcels for the logged-in deliveryman
  const { data: deliveryListsParcels=[], refetch }= useQuery({
    queryKey:['deliveryListsParcel'],
    queryFn: async ()=>{
        const res = await axiosSecure.get(`/myDeliveryList?email=${user.email}`);
        // console.log(res.data)
        return res.data;
    },
    refetchInterval: 15000,
    refetchIntervalInBackground: true,
})

  const today = new Date();
  const todayString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const activeParcels = deliveryListsParcels.filter(
    (parcel) => parcel.status !== "Delivered" && parcel.status !== "Cancelled"
  );
  const completedParcels = deliveryListsParcels.filter((parcel) => parcel.status === "Delivered");
  const receivedEarnings = completedParcels
    .filter((parcel) => parcel.paymentStatus === "paid")
    .reduce((total, parcel) => total + (Number(parcel.price) || 0) * 0.2, 0);
  const pendingEarnings = completedParcels
    .filter((parcel) => parcel.paymentStatus !== "paid" && parcel.paymentStatus !== "not_required")
    .reduce((total, parcel) => total + (Number(parcel.price) || 0) * 0.2, 0);
  const deliveredOrderValue = completedParcels.reduce(
    (total, parcel) => total + (Number(parcel.price) || 0),
    0
  );
  const dueTodayCount = activeParcels.filter((parcel) => parcel.assignedDate === todayString).length;
  const deliveryStats = [
    { label: "Total assigned", value: deliveryListsParcels.length, icon: <FaBoxOpen />, color: "from-blue-500 to-indigo-600", filter: "All" },
    { label: "Pending", value: deliveryListsParcels.filter((parcel) => parcel.status === "pending").length, icon: <FaClock />, color: "from-amber-400 to-orange-500", filter: "pending" },
    { label: "On the way", value: deliveryListsParcels.filter((parcel) => parcel.status === "On The Way").length, icon: <FaTruck />, color: "from-sky-500 to-cyan-600", filter: "On The Way" },
    { label: "Due today", value: dueTodayCount, icon: <FaCalendarCheck />, color: "from-violet-500 to-purple-600", filter: "Due Today" },
    { label: "Delivered", value: deliveryListsParcels.filter((parcel) => parcel.status === "Delivered").length, icon: <FaCheckCircle />, color: "from-emerald-500 to-green-600", filter: "Delivered" },
  ];
  const visibleParcels = deliveryListsParcels.filter((parcel) => {
    if (filterStatus === "All") return true;
    if (filterStatus === "Due Today") {
      return parcel.assignedDate === todayString &&
        parcel.status !== "Delivered" &&
        parcel.status !== "Cancelled";
    }
    return parcel.status === filterStatus;
  });

  const getStatusClass = (status) => {
    if (status === "Delivered") return "bg-emerald-100 text-emerald-800";
    if (status === "Cancelled") return "bg-red-100 text-red-800";
    if (status === "On The Way") return "bg-sky-100 text-sky-800";
    return "bg-amber-100 text-amber-800";
  };

  const handleStatusUpdate = async (parcel) => {
    const status = selectedStatuses[parcel._id] ?? parcel.status;
    if (status === parcel.status) return;

    try {
      let paymentStatus;
      if (status === "Delivered") {
        const paymentConfirmation = await Swal.fire({
          title: "Was payment received?",
          text: `Current payment status: ${parcel.paymentStatus === "paid" ? "paid" : "not paid"}. Confirm whether payment has been completed.`,
          icon: "question",
          showDenyButton: true,
          showCancelButton: true,
          confirmButtonText: "Yes, payment received",
          denyButtonText: "No, not received",
          cancelButtonText: "Cancel",
        });
        if (paymentConfirmation.isDismissed) return;
        paymentStatus = paymentConfirmation.isConfirmed ? "paid" : "unpaid";
      }

      const response = await axiosSecure.patch("/parcelStatus", {
        parcelId: parcel._id,
        status,
        ...(paymentStatus ? { paymentStatus } : {}),
      });
      if (response.data.modifiedCount > 0) {
        setSelectedStatuses((current) => {
          const next = { ...current };
          delete next[parcel._id];
          return next;
        });
        await refetch();
        await Swal.fire({
          title: "Status updated",
          text: `Parcel status changed to ${status}.`,
          icon: "success",
        });
      } else {
        await Swal.fire({
          title: "Status unchanged",
          text: "The parcel status was not updated.",
          icon: "warning",
        });
      }
    } catch (error) {
      console.error("Could not update parcel status:", error);
      await Swal.fire({
        title: "Status update failed",
        text: "The parcel status could not be changed. Please try again.",
        icon: "error",
      });
    }
  };

  return (
    <div className="w-full min-w-0">

    <Helmet>
						 <title>Dashboard || MyDelivery</title>
					 </Helmet>

       {/* {showModal && (
            <LocationModal

                latitude={selectedLocation.latitude}
                longitude={selectedLocation.longitude}
                onClose={() => setShowModal(false)}
            />
            
        )}  */}

        {/* {
          showModal && document.getElementById('my_modal_5')
        } */}



{showModal && selectedLocation && (
        <div className="modal modal-open">
          <div className="modal-box w-11/12 max-w-5xl">
            <h3 className="font-bold text-lg">Location</h3>
            {/* <div className="h-64 w-full">
              <iframe
                src={`https://www.google.com/maps?q=${selectedLocation.latitude},${selectedLocation.longitude}&hl=es;z=14&output=embed`}
                className="w-full h-full border-0"
                allowFullScreen
                loading="lazy"
                title="Google Map"
              ></iframe>
            </div> */}

                <div style={{ height: "400px", width: "100%" }}>
                    <MapContainer
                        center={[selectedLocation.latitude, selectedLocation.longitude]}
                        zoom={13}
                        style={{ height: "100%", width: "100%" }}
                    >
                        <TileLayer
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        />
                        <Marker position={[selectedLocation.latitude, selectedLocation.longitude]}>
                            <Popup>Delivery Location</Popup>
                        </Marker>
                    </MapContainer>
                </div>
            
            <div className="modal-action">
              <button
                className="btn btn-primary"
                onClick={() => setShowModal(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
        
   
      <section className="mb-8 overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-900 p-6 text-white shadow-xl md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-200">Delivery workspace</p>
            <h1 className="mt-2 text-3xl font-bold md:text-4xl">
              Welcome, {user?.displayName || "Delivery partner"}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-blue-100 md:text-base">
              Keep track of your assigned parcels, plan today&apos;s deliveries, and update customers as each order moves.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-white/20 bg-white/10 px-5 py-4 text-center backdrop-blur">
              <p className="text-sm text-blue-100">Active deliveries</p>
              <p className="text-3xl font-bold">{activeParcels.length}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="btn border-white/40 bg-white/10 text-white hover:border-white hover:bg-white hover:text-slate-900"
            >
              <FaSignOutAlt aria-hidden="true" />
              Logout
            </button>
          </div>
        </div>
      </section>

      <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5" aria-label="Delivery summary">
        {deliveryStats.map((stat) => (
          <button
            key={stat.label}
            type="button"
            onClick={() => setFilterStatus(stat.filter)}
            aria-pressed={filterStatus === stat.filter}
            className={`rounded-xl bg-gradient-to-br ${stat.color} p-5 text-left text-white shadow-md transition duration-200 hover:-translate-y-1 hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 ${
              filterStatus === stat.filter ? "ring-2 ring-white ring-offset-2 ring-offset-base-200" : ""
            }`}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-white/85">{stat.label}</p>
                <p className="mt-2 text-3xl font-bold">{stat.value}</p>
              </div>
              <span className="rounded-lg bg-white/20 p-3 text-xl" aria-hidden="true">
                {stat.icon}
              </span>
            </div>
            <p className="mt-4 text-xs text-white/80">
              {filterStatus === stat.filter ? "Showing these parcels" : "Click to view parcels"}
            </p>
          </button>
        ))}
      </section>

      <section className="mb-8 rounded-2xl bg-base-100 p-5 shadow-lg md:p-6" aria-label="Delivery earnings">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-primary">Your commission</p>
            <h2 className="mt-1 text-2xl font-bold">Earnings overview</h2>
          </div>
          <span className="rounded-full bg-primary/10 px-4 py-2 text-sm font-bold text-primary">
            20% of each order
          </span>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <article className="rounded-xl bg-gradient-to-br from-blue-600 to-indigo-800 p-5 text-white shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-white/85">Delivered order value</p>
                <p className="mt-2 text-3xl font-bold">${deliveredOrderValue.toFixed(2)}</p>
              </div>
              <FaBoxOpen className="text-3xl text-white/80" aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm text-white/85">
              Total value of {completedParcels.length} completed parcel{completedParcels.length === 1 ? "" : "s"}.
            </p>
          </article>
          <article className="rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 p-5 text-white shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-white/85">Received earnings</p>
                <p className="mt-2 text-3xl font-bold">${receivedEarnings.toFixed(2)}</p>
              </div>
              <FaDollarSign className="text-3xl text-white/80" aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm text-white/85">Commission from delivered parcels with payment confirmed.</p>
          </article>
          <article className="rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 p-5 text-white shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-white/85">Pending earnings</p>
                <p className="mt-2 text-3xl font-bold">${pendingEarnings.toFixed(2)}</p>
              </div>
              <FaClock className="text-3xl text-white/80" aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm text-white/85">20% commission on delivered parcels with payment still outstanding.</p>
          </article>
        </div>
        {completedParcels.length > 0 && (
          <div className="mt-5 overflow-x-auto rounded-xl border border-base-200">
            <table className="table table-sm">
              <thead>
                <tr>
                  <th>Completed parcel</th>
                  <th>Order value</th>
                  <th>Your 20% commission</th>
                  <th>Payment</th>
                </tr>
              </thead>
              <tbody>
                {completedParcels.slice(0, 5).map((parcel) => (
                  <tr key={parcel._id}>
                    <td>{parcel.receiverName || parcel._id}</td>
                    <td>${(Number(parcel.price) || 0).toFixed(2)}</td>
                    <td className="font-semibold">${((Number(parcel.price) || 0) * 0.2).toFixed(2)}</td>
                    <td>
                      <span className={`badge ${parcel.paymentStatus === "paid" ? "badge-success" : "badge-warning"}`}>
                        {parcel.paymentStatus === "paid" ? "Received" : "Pending"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-2xl bg-base-100 p-4 shadow-lg md:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">My Delivery List</h2>
          <p className="mt-1 text-sm text-gray-500">Select a parcel status to focus your delivery queue.</p>
        </div>
        <span className="rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700">
          {visibleParcels.length} parcel{visibleParcels.length === 1 ? "" : "s"} shown
        </span>
      </div>
      <div className="mb-5 flex flex-wrap gap-2" aria-label="Filter delivery list by status">
        {["All", "pending", "On The Way", "Due Today", "Delivered", "Cancelled"].map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setFilterStatus(status)}
            aria-pressed={filterStatus === status}
            className={`btn btn-sm ${filterStatus === status ? "btn-primary" : "btn-outline"}`}
          >
            {status === "pending" ? "Pending" : status}
          </button>
        ))}
      </div>
      <div className="overflow-x-auto">
        <table className="table min-w-[1000px]">
          <thead>
            <tr>
              <th>#</th>
              <th>Booked User&apos;s Name</th>
              <th>Receiver&apos;s Name</th>
              <th>Booked User&apos;s Phone</th>
              <th>Requested Delivery Date</th>
              <th>Assigned Delivery Date</th>
              <th>Receiver&apos;s Phone</th>
              <th>Receiver&apos;s Address</th>
              <th>View Location</th>
              <th>Current Status</th>
              <th>Payment Status</th>
              <th>Change Status</th>
            </tr>
          </thead>
          <tbody>
            {visibleParcels.map((parcel, index) => (
              <tr key={parcel._id}>
                <th>{index + 1}</th>
                <td>
                  <div className="font-bold">{parcel.name}</div>
                </td>
                <td>{parcel.receiverName}</td>
                <td>{parcel.phoneNumber}</td>
                <td>{parcel.requestedDeliveryDate}</td>
                <td>{parcel.assignedDate || "Not Assigned"}</td>
                <td>{parcel.receiverPhoneNumber}</td>
                <td>{parcel.deliveryAddress}</td>
                <td>

              
                  <button className="btn"
                       onClick={() => handleSeeLocation(parcel.deliveryAddressLatitude, parcel.
                        deliveryAddressLongitude)
                        
                      }
                  >
                    <FaLocationDot />
                  </button>
                </td>
                <td>
                  <span className={`badge border-0 font-semibold ${getStatusClass(parcel.status)}`}>
                    {parcel.status}
                  </span>
                </td>
                <td>{getPaymentStatusLabel(parcel)}</td>
                <td>
                  <div className="flex items-center gap-2">
                    <select
                      className="select select-bordered select-sm"
                      value={selectedStatuses[parcel._id] ?? parcel.status}
                      onChange={(event) => setSelectedStatuses((current) => ({
                        ...current,
                        [parcel._id]: event.target.value,
                      }))}
                    >
                      <option value="pending">Pending</option>
                      <option value="On The Way">On The Way</option>
                      <option value="Delivered">Delivered</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => handleStatusUpdate(parcel)}
                      disabled={(selectedStatuses[parcel._id] ?? parcel.status) === parcel.status}
                    >
                      Save
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {visibleParcels.length === 0 && (
              <tr>
                <td colSpan="12" className="py-10 text-center text-gray-500">
                  No parcels match this filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      </section>

     
    </div>
  );
};

export default DeliveryList;
