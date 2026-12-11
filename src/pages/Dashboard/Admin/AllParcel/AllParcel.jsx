
import { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import useAxiosPublic from "../../../../hooks/useAxiosPublic";
import useUsers from "../../../../hooks/useUsers";
import useParcels from "../../../../hooks/useParcel";
import moment from "moment";
import useAxiosSecure from "../../../../hooks/useAxiosSecure";
import { Helmet } from "react-helmet-async";
import { useSearchParams } from "react-router-dom";
import { FaBoxOpen, FaCheckCircle, FaEye, FaSearch, FaTruck } from "react-icons/fa";
import { getLatestDeliveryDate, isDeliveryOverdue } from "../../../../../shared/delivery-date.js";
import { getPaymentStatusLabel } from "../../../../../shared/payment-status.js";
import AdminParcelDetails from "../../../../components/AdminParcelDetails";

const AllParcel = () => {
    const axiosPublic = useAxiosPublic();
    const [parcels, refetch] = useParcels();
    const [allParcels,setAllParcels] =useState([]);
    const [users] = useUsers();
    const [isLoading, setLoading] = useState(false);
    const [selectedDeliveryMan, setSelectedDeliveryMan] = useState("");
    const [deliveryDate, setDeliveryDate] = useState("");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [openManageModalId, setOpenManageModalId] = useState(null);
    const [selectedParcelDetails, setSelectedParcelDetails] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedParcelIds, setSelectedParcelIds] = useState(() => new Set());
    const [bulkAction, setBulkAction] = useState("status");
    const [bulkStatus, setBulkStatus] = useState("pending");
    const [bulkDeliveryMan, setBulkDeliveryMan] = useState("");
    const [bulkDeliveryDate, setBulkDeliveryDate] = useState(moment().format("YYYY-MM-DD"));
    const [bulkDeliveredPayment, setBulkDeliveredPayment] = useState("");
    const [bulkPaymentOption, setBulkPaymentOption] = useState("awaiting_payment");
    const [searchParams, setSearchParams] = useSearchParams();
    const selectedStatus = searchParams.get("status");
    const showCostDetails = searchParams.get("view") === "costs";
    const showUnassignedOnly = searchParams.get("unassigned") === "true";
    const selectedParcelId = searchParams.get("parcelId");
    const now = moment().format("YYYY-MM-DD");
    const parcelsPerPage = 5000;
    const axiosSecure =useAxiosSecure();
    const paymentTotals = allParcels.reduce((totals, parcel) => {
        const price = Number(parcel.price) || 0;
        if (parcel.status === "Cancelled" && parcel.paymentStatus !== "paid") {
            return totals;
        }
        if (parcel.paymentStatus === "paid") {
            totals.paid += price;
        } else if (
            parcel.paymentStatus === "cash_on_delivery" ||
            parcel.paymentMethod === "cash_on_delivery"
        ) {
            totals.cashOnDelivery += price;
        } else {
            totals.unpaid += price;
        }
        return totals;
    }, { paid: 0, unpaid: 0, cashOnDelivery: 0 });
    const normalizedSearch = searchTerm.trim().toLowerCase();
    const searchedParcels = allParcels.filter((parcel) =>
        !normalizedSearch || [
            parcel._id,
            parcel.name,
            parcel.email,
            parcel.phoneNumber,
            parcel.receiverName,
            parcel.deliveryAddress,
        ].some((value) => String(value || "").toLowerCase().includes(normalizedSearch))
    );
    const totalPages = Math.ceil(searchedParcels.length / parcelsPerPage);
    const paginatedParcels = searchedParcels.slice(
        (currentPage - 1) * parcelsPerPage,
        currentPage * parcelsPerPage
    );
    const selectedParcels = useMemo(
        () => parcels.filter((parcel) => selectedParcelIds.has(parcel._id)),
        [parcels, selectedParcelIds]
    );
    const latestBulkDeliveryDate = selectedParcels
        .map((parcel) => getLatestDeliveryDate(parcel.requestedDeliveryDate, now))
        .filter(Boolean)
        .sort()[0];
    const allPageSelected = paginatedParcels.length > 0 &&
        paginatedParcels.every((parcel) => selectedParcelIds.has(parcel._id));
    const deliveredCount = allParcels.filter((parcel) => parcel.status === "Delivered").length;
    const cancelledCount = allParcels.filter((parcel) => parcel.status === "Cancelled").length;
    const activeCount = allParcels.filter((parcel) =>
        parcel.status === "pending" || parcel.status === "On The Way"
    ).length;
    const openAssignCount = allParcels.filter((parcel) =>
        !parcel.deliveryManId &&
        parcel.status !== "Delivered" &&
        parcel.status !== "Cancelled"
    ).length;

    useEffect(()=>{
        setAllParcels(filterParcels(parcels, selectedStatus, showUnassignedOnly, selectedParcelId));
        setCurrentPage(1);
    },[parcels, selectedStatus, showUnassignedOnly, selectedParcelId]);

    useEffect(() => {
        if (!selectedParcelId) {
            setOpenManageModalId(null);
            return;
        }
        const selectedParcel = parcels.find((parcel) => parcel._id === selectedParcelId);
        setOpenManageModalId(
            selectedParcel && !selectedParcel.deliveryManId &&
            selectedParcel.status !== "Delivered" &&
            selectedParcel.status !== "Cancelled"
                ? selectedParcelId
                : null
        );
    }, [parcels, selectedParcelId]);

    useEffect(() => {
        const parcelIds = new Set(parcels.map((parcel) => parcel._id));
        setSelectedParcelIds((current) => {
            const next = new Set([...current].filter((id) => parcelIds.has(id)));
            return next.size === current.size ? current : next;
        });
    }, [parcels]);

    const deliveryMen = Array.isArray(users)
        ? users.filter((user) => user.role === "DeliveryMen")
        : [];

    const toggleParcelSelection = (parcelId) => {
        setSelectedParcelIds((current) => {
            const next = new Set(current);
            if (next.has(parcelId)) next.delete(parcelId);
            else next.add(parcelId);
            return next;
        });
    };

    const togglePageSelection = () => {
        setSelectedParcelIds((current) => {
            const next = new Set(current);
            if (allPageSelected) {
                paginatedParcels.forEach((parcel) => next.delete(parcel._id));
            } else {
                paginatedParcels.forEach((parcel) => next.add(parcel._id));
            }
            return next;
        });
    };

    const handleBulkUpdate = async (event) => {
        event.preventDefault();
        const parcelIds = [...selectedParcelIds];
        if (!parcelIds.length) return;

        const requestData = { parcelIds, action: bulkAction };
        let actionLabel;
        if (bulkAction === "status") {
            if (bulkStatus === "Delivered" && !bulkDeliveredPayment) {
                await Swal.fire({
                    icon: "error",
                    title: "Confirm payment",
                    text: "Choose whether payment was received before marking the selected parcels delivered.",
                });
                return;
            }
            requestData.status = bulkStatus;
            if (bulkStatus === "Delivered") {
                requestData.paymentStatus = bulkDeliveredPayment;
            }
            actionLabel = `change status to ${bulkStatus}`;
        } else if (bulkAction === "assignment") {
            if (!bulkDeliveryMan || !bulkDeliveryDate) {
                await Swal.fire({
                    icon: "error",
                    title: "Missing assignment details",
                    text: "Choose a delivery person and delivery date.",
                });
                return;
            }
            if (
                selectedParcels.some((parcel) =>
                    parcel.status === "Delivered" || parcel.status === "Cancelled"
                )
            ) {
                await Swal.fire({
                    icon: "error",
                    title: "Some parcels cannot be assigned",
                    text: "Remove delivered or cancelled parcels from the selection before assigning.",
                });
                return;
            }
            if (
                bulkDeliveryDate < now ||
                selectedParcels.some((parcel) => {
                    const latestDate = getLatestDeliveryDate(parcel.requestedDeliveryDate, now);
                    return latestDate && bulkDeliveryDate > latestDate;
                })
            ) {
                await Swal.fire({
                    icon: "error",
                    title: "Invalid delivery date",
                    text: latestBulkDeliveryDate
                        ? `Choose a date between today and ${latestBulkDeliveryDate}.`
                        : "Choose today or a future date for overdue parcels.",
                });
                return;
            }
            requestData.deliveryManId = bulkDeliveryMan;
            requestData.assignedDate = bulkDeliveryDate;
            actionLabel = "assign the selected parcels";
        } else {
            requestData.paymentOption = bulkPaymentOption;
            actionLabel = "update payment options";
        }

        const confirmation = await Swal.fire({
            title: `Update ${parcelIds.length} parcels?`,
            text: `This will ${actionLabel}.`,
            icon: "question",
            showCancelButton: true,
            confirmButtonText: "Update parcels",
        });
        if (!confirmation.isConfirmed) return;

        setLoading(true);
        try {
            const response = await axiosSecure.post("/parcels/bulk-update", requestData);
            if (response.data.matchedCount !== parcelIds.length) {
                throw new Error("Not all selected parcels were updated.");
            }
            await refetch();
            setSelectedParcelIds(new Set());
            await Swal.fire({
                position: "top-end",
                icon: "success",
                title: `${response.data.modifiedCount} parcel(s) updated`,
                showConfirmButton: false,
                timer: 1800,
            });
        } catch (error) {
            console.error("Could not update selected parcels:", error);
            await Swal.fire({
                icon: "error",
                title: "Bulk update failed",
                text: error.response?.data?.message || error.message || "Please try again.",
            });
        } finally {
            setLoading(false);
        }
    };

    const handleBulkDelete = async () => {
        const parcelIds = [...selectedParcelIds];
        if (!parcelIds.length) return;

        const confirmation = await Swal.fire({
            title: `Delete ${parcelIds.length} parcels?`,
            text: "This permanently deletes the selected parcels and their parcel records. This action cannot be undone.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Delete parcels",
            confirmButtonColor: "#dc2626",
        });
        if (!confirmation.isConfirmed) return;

        setLoading(true);
        const failedIds = [];
        try {
            for (const parcelId of parcelIds) {
                try {
                    const response = await axiosSecure.delete(`/parcels/${encodeURIComponent(parcelId)}`);
                    if (!(response.data.deletedCount > 0)) failedIds.push(parcelId);
                } catch (error) {
                    console.error(`Could not delete parcel ${parcelId}:`, error);
                    failedIds.push(parcelId);
                }
            }

            const deletedCount = parcelIds.length - failedIds.length;
            if (deletedCount > 0) await refetch();
            setSelectedParcelIds(new Set(failedIds));

            if (failedIds.length) {
                await Swal.fire({
                    icon: deletedCount ? "warning" : "error",
                    title: deletedCount ? "Some parcels could not be deleted" : "Bulk delete failed",
                    text: `${deletedCount} parcel(s) deleted; ${failedIds.length} failed. Failed parcels remain selected so you can retry.`,
                });
            } else {
                await Swal.fire({
                    position: "top-end",
                    icon: "success",
                    title: `${deletedCount} parcel(s) deleted`,
                    showConfirmButton: false,
                    timer: 1800,
                });
            }
        } finally {
            setLoading(false);
        }
    };

    const handleAssign = (event, parcelId) => {
        event.preventDefault();
        setLoading(true);

        if (!selectedDeliveryMan || !deliveryDate) {
            Swal.fire({
                icon: "error",
                title: "Missing Information",
                text: "Please select a delivery man and specify the delivery date.",
            });
            setLoading(false);
            return;
        }

        const parcel = parcels.find((item) => item._id === parcelId);
        const latestDeliveryDate = getLatestDeliveryDate(parcel?.requestedDeliveryDate, now);
        if (deliveryDate < now || (latestDeliveryDate && deliveryDate > latestDeliveryDate)) {
            Swal.fire({
                icon: "error",
                title: "Invalid delivery date",
                text: latestDeliveryDate
                    ? `Choose a date between today and ${latestDeliveryDate}.`
                    : "Choose today or a future date for this overdue parcel.",
            });
            setLoading(false);
            return;
        }

        const assignedData = {
            parcelId,
            deliveryManId: selectedDeliveryMan,
            assignedDate: deliveryDate,
            status: "On The Way",
        };

        axiosPublic
            .post("/deliveryAssign", assignedData)
            .then((res) => {
                if (res.data.modifiedCount > 0) {
                    setOpenManageModalId(null);
                    Swal.fire({
                        position: "top-end",
                        icon: "success",
                        title: "DeliveryMan Assigned Successfully",
                        showConfirmButton: false,
                        timer: 1500,
                    });
                    refetch();
                }
            })
            .catch((error) => {
                console.error("Error assigning delivery:", error);
                Swal.fire({
                    icon: "error",
                    title: "Error",
                    text: "Something went wrong. Please try again.",
                });
            })
            .finally(() => setLoading(false));
    };

    const openManageModal = (parcelId) => {
        setOpenManageModalId(parcelId);
    };

    const closeReviewModal = () => {
        setOpenManageModalId(null);
    };


    // function to handle search functionality
    const handleSearch = async () => {
        try {
        //   const formattedStartDate = startDate ? new Date(startDate).toISOString().split('T')[0] : '';
        //   console.log(formattedStartDate);
        //   const formattedEndDate = endDate ? new Date(endDate).toISOString().split('T')[0] : '';
        const formattedStartDate = startDate ? moment(startDate).format("YYYY-MM-DD") : '';
         const formattedEndDate = endDate ? moment(endDate).format("YYYY-MM-DD") : '';
          
        //   console.log(formattedEndDate);
          const result = await axiosSecure.get(`/allParcels?startDate=${formattedStartDate}&endDate=${formattedEndDate}`);
          // refetch(result.data);
        //   console.log(result);
          setAllParcels(filterParcels(result.data, selectedStatus, showUnassignedOnly, selectedParcelId));
          setCurrentPage(1);
        } catch (error) {
          console.error('Error fetching parcels:', error);
        }
      };
    
      const resetFilters = () => {
        setAllParcels(filterParcels(parcels, selectedStatus, showUnassignedOnly, selectedParcelId));
        setStartDate("");
        setEndDate("");
          setSearchTerm("");
          setCurrentPage(1);
        // refetch();
    };

    const getStatusClass = (status) => {
        if (status === "Delivered") return "bg-green-100 text-green-800";
        if (status === "Cancelled") return "bg-red-100 text-red-800";
        if (status === "On The Way") return "bg-yellow-100 text-yellow-800";
        return "bg-gray-100 text-gray-800";
    };

    const parcelStatusFilters = [
        { label: "All", value: null },
        { label: "Pending", value: "pending" },
        { label: "On The Way", value: "On The Way" },
        { label: "Delivered", value: "Delivered" },
        { label: "Cancelled", value: "Cancelled" },
    ];

    const selectStatusFilter = (status) => {
        const nextSearchParams = new URLSearchParams(searchParams);
        if (status) {
            nextSearchParams.set("status", status);
        } else {
            nextSearchParams.delete("status");
        }
        setSearchParams(nextSearchParams);
    };
    

    return (
        <div>

             <Helmet>
                            <title>Dashboard || AllParcels</title>
                        </Helmet>
            <header className="mb-7 overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-900 p-6 text-white shadow-lg sm:p-8">
                <div className="flex flex-wrap items-end justify-between gap-5">
                    <div className="max-w-2xl">
                        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-200">Administration</p>
                        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
                {selectedParcelId
                    ? `Parcel Details`
                    : showUnassignedOnly
                        ? "Unassigned Parcels"
                        : showCostDetails
                    ? "Parcel Cost Details"
                        : selectedStatus === "Active" ? "Active Parcels" : selectedStatus ? `${selectedStatus} Parcels` : "All Parcels"}
                        </h1>
                        <p className="mt-2 text-blue-100">Review bookings, delivery progress, assignments, and parcel costs.</p>
                    </div>
                    <div className="rounded-xl border border-white/15 bg-white/10 px-5 py-3">
                        <span className="block text-xs uppercase tracking-wide text-blue-100">Matching parcels</span>
                        <span className="text-2xl font-bold">{searchedParcels.length}</span>
                    </div>
                </div>
            </header>

            <section className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Parcel summary">
                {[
                    { label: "Active deliveries", value: activeCount, icon: <FaTruck />, color: "bg-sky-100 text-sky-700" },
                    { label: "Delivered", value: deliveredCount, icon: <FaCheckCircle />, color: "bg-emerald-100 text-emerald-700" },
                    { label: "Awaiting assignment", value: openAssignCount, icon: <FaBoxOpen />, color: "bg-amber-100 text-amber-700" },
                ].map((stat) => (
                    <article key={stat.label} className="flex items-center gap-4 rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm">
                        <span className={`flex h-11 w-11 items-center justify-center rounded-xl text-lg ${stat.color}`} aria-hidden="true">{stat.icon}</span>
                        <div>
                            <p className="text-sm text-base-content/65">{stat.label}</p>
                            <p className="text-xl font-bold text-base-content">{stat.value}</p>
                        </div>
                    </article>
                ))}
                <button
                    type="button"
                    className="flex items-center gap-4 rounded-2xl border border-rose-200 bg-base-100 p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-rose-300 hover:shadow-md"
                    onClick={() => selectStatusFilter("Cancelled")}
                    aria-label={`Show cancelled parcels: ${cancelledCount}`}
                >
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-100 text-lg text-rose-700" aria-hidden="true">
                        <FaBoxOpen />
                    </span>
                    <span>
                        <span className="block text-sm text-base-content/65">Cancelled orders</span>
                        <span className="block text-xl font-bold text-base-content">{cancelledCount}</span>
                    </span>
                </button>
            </section>

            {!selectedParcelId && !showUnassignedOnly && (
                <nav className="mb-6 flex flex-wrap gap-2" aria-label="Filter parcels by status">
                        {parcelStatusFilters.map(({ label, value }) => (
                            <button
                                key={label}
                                type="button"
                                className={`btn btn-sm min-w-max flex-none whitespace-nowrap ${selectedStatus === value || (!selectedStatus && !value) ? "btn-primary" : "btn-outline"}`}
                                aria-pressed={selectedStatus === value || (!selectedStatus && !value)}
                                onClick={() => selectStatusFilter(value)}
                            >
                                {label}
                            </button>
                        ))}
                </nav>
            )}

            {showCostDetails && (
                <section className="mb-8 space-y-4" aria-label="Parcel cost and payment details">
                    <p className="text-gray-600">
                        Each parcel&apos;s full cost is included whether it is paid, awaiting payment, or cash on delivery.
                    </p>
                    <div className="grid gap-4 sm:grid-cols-3">
                        <div className="rounded-lg border border-green-200 bg-green-50 p-4">
                            <p className="text-sm text-green-800">Paid parcel value</p>
                            <p className="text-2xl font-semibold text-green-900">${paymentTotals.paid.toFixed(2)}</p>
                        </div>
                        <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4">
                            <p className="text-sm text-yellow-800">Unpaid / awaiting payment</p>
                            <p className="text-2xl font-semibold text-yellow-900">${paymentTotals.unpaid.toFixed(2)}</p>
                        </div>
                        <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
                            <p className="text-sm text-blue-800">Cash-on-delivery parcel value</p>
                            <p className="text-2xl font-semibold text-blue-900">${paymentTotals.cashOnDelivery.toFixed(2)}</p>
                        </div>
                    </div>
                </section>
            )}

          {/* search section */}
          <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <label className="input input-bordered flex w-full items-center gap-2 xl:col-span-2">
          <FaSearch className="shrink-0 text-base-content/50" aria-hidden="true" />
          <input
            type="search"
            className="grow"
            placeholder="Search ID, customer, email, address"
            aria-label="Search parcels"
            value={searchTerm}
            onChange={(event) => {
                setSearchTerm(event.target.value);
                setCurrentPage(1);
            }}
          />
        </label>
        <div className="form-control w-full">
          <label className="label">
            <span className="label-text">Start Date</span>
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="input input-bordered w-full"
          />
        </div>
        
        <div className="form-control w-full">
          <label className="label">
            <span className="label-text">End Date</span>
          </label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="input input-bordered w-full"
          />
        </div>
        <button type="button" className="btn h-10 min-h-10 w-full whitespace-nowrap px-4 xl:w-auto" onClick={handleSearch}>
          Search
        </button>
        <button type="button" className="btn h-10 min-h-10 w-full whitespace-nowrap px-4 xl:w-auto" onClick={resetFilters}>
                    Reset Filters
                </button>
      </div>

            {selectedParcelIds.size > 0 && (
                <section className="mb-5 rounded-2xl border border-primary/30 bg-base-100 p-4 shadow-sm sm:p-5" aria-label="Bulk parcel actions">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="font-semibold text-base-content">Bulk actions</h2>
                            <p className="text-sm text-base-content/65">
                                {selectedParcelIds.size} parcel(s) selected across pages
                            </p>
                        </div>
                        <button
                            type="button"
                            className="btn btn-sm btn-ghost"
                            onClick={() => setSelectedParcelIds(new Set())}
                        >
                            Clear selection
                        </button>
                    </div>
                    <div className="mb-4 flex flex-wrap gap-3">
                        <button
                            type="button"
                            className="btn btn-error btn-sm text-white"
                            onClick={handleBulkDelete}
                            disabled={isLoading}
                        >
                            Delete {selectedParcelIds.size} selected parcel(s)
                        </button>
                    </div>
                    <form onSubmit={handleBulkUpdate} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        <label className="form-control">
                            <span className="label-text mb-1">Bulk action</span>
                            <select
                                className="select select-bordered"
                                value={bulkAction}
                                onChange={(event) => setBulkAction(event.target.value)}
                            >
                                <option value="status">Update status</option>
                                <option value="assignment">Assign delivery person</option>
                                <option value="payment">Update payment option</option>
                            </select>
                        </label>

                        {bulkAction === "status" && (
                            <>
                                <label className="form-control">
                                    <span className="label-text mb-1">New status</span>
                                    <select
                                        className="select select-bordered"
                                        value={bulkStatus}
                                        onChange={(event) => {
                                            setBulkStatus(event.target.value);
                                            setBulkDeliveredPayment("");
                                        }}
                                    >
                                        <option value="pending">Pending</option>
                                        <option value="On The Way">On The Way</option>
                                        <option value="Delivered">Delivered</option>
                                        <option value="Cancelled">Cancelled</option>
                                    </select>
                                </label>
                                {bulkStatus === "Delivered" && (
                                    <label className="form-control">
                                        <span className="label-text mb-1">Payment received?</span>
                                        <select
                                            className="select select-bordered"
                                            value={bulkDeliveredPayment}
                                            onChange={(event) => setBulkDeliveredPayment(event.target.value)}
                                            required
                                        >
                                            <option value="">Choose payment status</option>
                                            <option value="paid">Yes, paid</option>
                                            <option value="unpaid">No, unpaid</option>
                                        </select>
                                    </label>
                                )}
                            </>
                        )}

                        {bulkAction === "assignment" && (
                            <>
                                <label className="form-control">
                                    <span className="label-text mb-1">Delivery person</span>
                                    <select
                                        className="select select-bordered"
                                        value={bulkDeliveryMan}
                                        onChange={(event) => setBulkDeliveryMan(event.target.value)}
                                        required
                                    >
                                        <option value="">Select delivery person</option>
                                        {deliveryMen.map((deliveryMan) => (
                                            <option key={deliveryMan._id} value={deliveryMan._id}>
                                                {deliveryMan.name}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <label className="form-control">
                                    <span className="label-text mb-1">Assignment date</span>
                                    <input
                                        className="input input-bordered"
                                        type="date"
                                        min={now}
                                        max={latestBulkDeliveryDate || undefined}
                                        value={bulkDeliveryDate}
                                        onChange={(event) => setBulkDeliveryDate(event.target.value)}
                                        required
                                    />
                                </label>
                            </>
                        )}

                        {bulkAction === "payment" && (
                            <label className="form-control sm:col-span-2">
                                <span className="label-text mb-1">Payment status or method</span>
                                <select
                                    className="select select-bordered"
                                    value={bulkPaymentOption}
                                    onChange={(event) => setBulkPaymentOption(event.target.value)}
                                >
                                    <option value="awaiting_payment">Awaiting payment</option>
                                    <option value="paid">Paid</option>
                                    <option value="unpaid">Unpaid</option>
                                    <option value="cash_on_delivery">Cash on delivery</option>
                                    <option value="card">Credit/debit card</option>
                                    <option value="upi">UPI</option>
                                    <option value="net_banking">Net banking</option>
                                </select>
                            </label>
                        )}

                        <div className="flex items-end">
                            <button
                                type="submit"
                                className="btn btn-primary w-full"
                                disabled={isLoading || selectedParcelIds.size === 0}
                            >
                                Apply to {selectedParcelIds.size} parcel(s)
                            </button>
                        </div>
                    </form>
                </section>
            )}

            <div className="overflow-x-auto">
                <table className={`table table-zebra w-full ${showCostDetails ? "min-w-[1320px]" : "min-w-[960px]"}`}>
                    <thead>
                        <tr>
                            <th>
                                <input
                                    type="checkbox"
                                    className="checkbox checkbox-sm"
                                    aria-label="Select all parcels on this page"
                                    checked={allPageSelected}
                                    onChange={togglePageSelection}
                                    disabled={isLoading}
                                />
                            </th>
                            <th>Parcel ID</th>
                            <th>User Name</th>
                            <th>User Phone</th>
                            <th>Booking Date</th>
                            <th>Req. Delivery Date</th>
                            <th>Cost</th>
                            <th>Details</th>
                            {showCostDetails && <th>Payment Method</th>}
                            {showCostDetails && <th>Payment Status</th>}
                            <th>Status</th>
                            <th>Manage</th>
                        </tr>
                    </thead>
                    <tbody>
                        {paginatedParcels.map((parcel) => (
                            <tr key={parcel._id}>
                                <td>
                                    <input
                                        type="checkbox"
                                        className="checkbox checkbox-sm"
                                        aria-label={`Select parcel ${parcel._id}`}
                                        checked={selectedParcelIds.has(parcel._id)}
                                        onChange={() => toggleParcelSelection(parcel._id)}
                                        disabled={isLoading}
                                    />
                                </td>
                                <td className="font-mono text-xs">{parcel._id}</td>
                                <td>{parcel.name}</td>
                                <td>{parcel.phoneNumber}</td>
                                <td className="whitespace-nowrap">{parcel.bookingDate}</td>
                                <td className="whitespace-nowrap">{parcel.requestedDeliveryDate}</td>
                                <td className="whitespace-nowrap">${(Number(parcel.price) || 0).toFixed(2)}</td>
                                <td className="whitespace-nowrap">
                                    <button
                                        type="button"
                                        className="btn btn-sm inline-flex h-9 min-h-9 flex-nowrap items-center gap-1 whitespace-nowrap btn-outline btn-primary px-2 text-xs"
                                        onClick={() => setSelectedParcelDetails(parcel)}
                                        aria-label={`View details for parcel ${parcel._id}`}
                                    >
                                        <FaEye className="shrink-0" aria-hidden="true" />
                                        View details
                                    </button>
                                </td>
                                {showCostDetails && (
                                    <td className="whitespace-nowrap">
                                        {parcel.paymentMethod === "cash_on_delivery"
                                            ? "Cash on delivery"
                                            : parcel.paymentMethod === "net_banking"
                                                ? "Net banking"
                                                : parcel.paymentMethod === "upi"
                                                    ? "UPI"
                                                    : parcel.paymentMethod === "card"
                                                        ? "Credit/debit card"
                                                        : "—"}
                                    </td>
                                )}
                                {showCostDetails && (
                                    <td className="whitespace-nowrap">
                                        <span className={`badge whitespace-nowrap border-0 font-semibold ${
                                            parcel.status === "Cancelled" &&
                                                parcel.paymentStatus !== "paid"
                                                ? "bg-gray-100 text-gray-800"
                                                : parcel.paymentStatus === "paid"
                                                ? "bg-green-100 text-green-800"
                                                : parcel.paymentStatus === "cash_on_delivery" ||
                                                    parcel.paymentMethod === "cash_on_delivery"
                                                    ? "bg-blue-100 text-blue-800"
                                                    : "bg-yellow-100 text-yellow-800"
                                        }`}>
                                            {getPaymentStatusLabel(parcel)}
                                        </span>
                                    </td>
                                )}
                                <td>
                                    <span className={`badge whitespace-nowrap border-0 font-semibold ${getStatusClass(parcel.status)}`}>
                                        {parcel.status}
                                    </span>
                                </td>
                                <td>
                                    <button
                                        type="button"
                                        className="btn btn-sm inline-flex h-9 min-h-9 w-full flex-nowrap items-center justify-center whitespace-nowrap bg-blue-600 px-3 text-xs leading-none text-white"
                                        onClick={() => openManageModal(parcel._id)}
                                    >
                                        Manage
                                    </button>
                                    {openManageModalId === parcel._id && (
                                        <dialog open className="modal">
                                            <form
                                                onSubmit={(event) =>
                                                    handleAssign(event, parcel._id)
                                                }
                                                className="form-control bg-base-100 rounded-lg border-2 p-4 sm:p-6 md:p-10"
                                            >
                                                <h2 className="text-2xl font-bold text-blue-300 ">
                                                    Manage Parcel
                                                </h2>
                                                <div className="p-5">
                                                    <label className="font-bold mb-2  text-lg ">
                                                        Assign Delivery Man:
                                                    </label>
                                                    <select
                                                      className="w-full border border-gray-300 rounded-lg px-4 py-2 mb-4 bg-white text-gray-800"
                                                        value={selectedDeliveryMan}
                                                        onChange={(e) =>
                                                            setSelectedDeliveryMan(
                                                                e.target.value
                                                            )
                                                        }
                                                    >
                                                        <option value="">
                                                            Select Delivery Man
                                                        </option>
                                                        {deliveryMen.map(
                                                            (deliveryMan) => (
                                                                <option
                                                                    key={deliveryMan._id}
                                                                    value={deliveryMan._id}
                                                                >
                                                                    {deliveryMan.name}
                                                                </option>
                                                            )
                                                        )}
                                                    </select>
                                                    <div className="mt-2">
                                                        <label className="font-bold text-lg  mb-2">
                                                            Approximate Delivery Date:
                                                        </label>
                                                        <p className="mb-2 text-sm text-gray-600">
                                                            Requested by customer: {parcel.requestedDeliveryDate || "Not specified"}
                                                        </p>
                                                        {isDeliveryOverdue(parcel.requestedDeliveryDate, now) && (
                                                            <p className="mb-2 text-sm font-semibold text-red-600">
                                                                This parcel is overdue. Choose any date from today onward.
                                                            </p>
                                                        )}
                                                        <input
                                                              className="w-full border border-gray rounded-xl px-4 py-2 mb-6 bg-gray-400 text-gray-600"
                                                                type="date"
                                                                min={now}
                                                                max={getLatestDeliveryDate(parcel.requestedDeliveryDate, now) || undefined}
                                                            value={deliveryDate}
                                                            onChange={(e) =>
                                                                setDeliveryDate(
                                                                    e.target.value
                                                                )
                                                            }
                                                        />
                                                    </div>
                                                </div>
                                                <div className="flex flex-wrap gap-3">
                                                    <button
                                                        type="submit"
                                                        className="btn whitespace-nowrap bg-blue-500 text-white border-0"
                                                    >
                                                        Assign
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="btn whitespace-nowrap"
                                                        onClick={closeReviewModal}
                                                    >
                                                        Cancel
                                                    </button>
                                                </div>
                                            </form>
                                        </dialog>
                                    )}
                                </td>
                            </tr>
                        ))}
                        {paginatedParcels.length === 0 && (
                            <tr>
                                <td colSpan={showCostDetails ? 12 : 10} className="py-12 text-center text-base-content/65">
                                    No parcels match these filters.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-gray-600">
                    Showing {searchedParcels.length === 0 ? 0 : (currentPage - 1) * parcelsPerPage + 1}
                    {" - "}
                    {Math.min(currentPage * parcelsPerPage, searchedParcels.length)} of {searchedParcels.length} parcels
                </p>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        className="btn btn-sm whitespace-nowrap"
                        onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                        disabled={currentPage <= 1}
                    >
                        Previous
                    </button>
                    <span className="text-sm">
                        Page {totalPages === 0 ? 0 : currentPage} of {totalPages}
                    </span>
                    <button
                        type="button"
                        className="btn btn-sm whitespace-nowrap"
                        onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                        disabled={currentPage >= totalPages}
                    >
                        Next
                    </button>
                </div>
            </div>
            <AdminParcelDetails
                parcel={selectedParcelDetails}
                assignedTo={users.find((user) => user._id === selectedParcelDetails?.deliveryManId)}
                onClose={() => setSelectedParcelDetails(null)}
            />
        </div>
    );
};

const filterParcels = (parcels, status, unassignedOnly, parcelId) => {
    if (parcelId) return parcels.filter((parcel) => parcel._id === parcelId);
    const filteredParcels = unassignedOnly
        ? parcels.filter((parcel) =>
            !parcel.deliveryManId &&
            parcel.status !== "Delivered" &&
            parcel.status !== "Cancelled"
        )
        : parcels;
    if (status === "Active") {
        return filteredParcels.filter((parcel) => parcel.status === "pending" || parcel.status === "On The Way");
    }
    return status ? filteredParcels.filter((parcel) => parcel.status === status) : filteredParcels;
};

export default AllParcel;
