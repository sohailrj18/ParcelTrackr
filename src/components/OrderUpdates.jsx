import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import { useQuery } from "@tanstack/react-query";
import useAxiosSecure from "../hooks/useAxiosSecure";
import { getPaymentStatusLabel } from "../../shared/payment-status.js";

const isActiveParcel = (parcel) => (
    parcel.status !== "Delivered" &&
    parcel.status !== "Cancelled"
);

const getParcelSignature = (parcel) => JSON.stringify({
    status: parcel.status || "",
    deliveryManId: parcel.deliveryManId || "",
    deliveryPersonName: parcel.deliveryPersonName || "",
    assignedDate: parcel.assignedDate || "",
    requestedDeliveryDate: parcel.requestedDeliveryDate || "",
    paymentStatus: parcel.paymentStatus || "",
    paymentMethod: parcel.paymentMethod || "",
});

const readStorage = (key, fallback) => {
    try {
        const value = localStorage.getItem(key);
        return value ? JSON.parse(value) : fallback;
    } catch (error) {
        console.error("Could not read saved order updates:", error);
        localStorage.removeItem(key);
        return fallback;
    }
};

const OrderUpdates = ({ userEmail, role }) => {
    const axiosSecure = useAxiosSecure();
    const storageKey = useMemo(
        () => `parceltrackr-order-updates:${role}:${userEmail.toLowerCase()}`,
        [role, userEmail]
    );
    const snapshotKey = `${storageKey}:snapshot`;
    const [notices, setNotices] = useState(() => readStorage(storageKey, []));
    const [isDismissed, setIsDismissed] = useState(false);
    const hasProcessedInitialData = useRef(false);
    const { data: parcels, error } = useQuery({
        queryKey: ["order-updates", role, userEmail],
        queryFn: async () => {
            const endpoint = role === "delivery" ? "/myDeliveryList" : "/myParcels";
            return (await axiosSecure.get(`${endpoint}?email=${encodeURIComponent(userEmail)}`)).data;
        },
        refetchInterval: 15000,
        refetchIntervalInBackground: true,
    });
    const { data: users = [] } = useQuery({
        queryKey: ["users"],
        queryFn: async () => (await axiosSecure.get("/users")).data,
    });

    useEffect(() => {
        if (!Array.isArray(parcels)) return;

        const previousSnapshot = readStorage(snapshotKey, null);
        const currentSnapshot = Object.fromEntries(
            parcels.map((parcel) => [parcel._id, getParcelSignature(parcel)])
        );
        const changes = [];

        if (!hasProcessedInitialData.current) {
            if (previousSnapshot === null) {
                const initialParcels = role === "delivery"
                    ? parcels.filter(isActiveParcel)
                    : [...parcels]
                        .sort((first, second) => (second.bookingDate || "").localeCompare(first.bookingDate || ""))
                        .slice(0, 10);
                changes.push(...initialParcels.map((parcel) => ({
                    id: `initial:${parcel._id}`,
                    type: "initial",
                    parcel,
                })));
            } else {
                parcels.forEach((parcel) => {
                    const previousSignature = previousSnapshot[parcel._id];
                    if (previousSignature === undefined) {
                        changes.push({ id: `new:${parcel._id}`, type: "new", parcel });
                    } else if (previousSignature !== getParcelSignature(parcel)) {
                        changes.push({ id: `updated:${parcel._id}`, type: "updated", parcel });
                    }
                });
            }
            hasProcessedInitialData.current = true;
        } else {
            parcels.forEach((parcel) => {
                const previousSignature = previousSnapshot?.[parcel._id];
                if (previousSignature === undefined) {
                    changes.push({ id: `new:${parcel._id}`, type: "new", parcel });
                } else if (previousSignature !== getParcelSignature(parcel)) {
                    changes.push({ id: `updated:${parcel._id}`, type: "updated", parcel });
                }
            });
        }

        localStorage.setItem(snapshotKey, JSON.stringify(currentSnapshot));
        if (changes.length) setIsDismissed(false);

        setNotices((current) => {
            const currentByParcelId = new Map(
                parcels.map((parcel) => [parcel._id, parcel])
            );
            const latestNotices = current.flatMap((notice) => {
                const latestParcel = currentByParcelId.get(notice.parcel._id);
                return latestParcel ? [{ ...notice, parcel: latestParcel }] : [];
            });
            changes.forEach((change) => {
                const existingIndex = latestNotices.findIndex(
                    (notice) => notice.parcel._id === change.parcel._id
                );
                if (existingIndex < 0) {
                    latestNotices.push(change);
                } else {
                    latestNotices[existingIndex] = change;
                }
            });
            return latestNotices;
        });
    }, [parcels, role, snapshotKey]);

    useEffect(() => {
        localStorage.setItem(storageKey, JSON.stringify(notices));
    }, [notices, storageKey]);

    if (error) {
        console.error("Could not load order updates:", error);
    }
    if (!notices.length || isDismissed) return null;

    const getDeliveryPersonName = (parcel) => (
        users.find((member) => member._id === parcel.deliveryManId)?.name ||
        parcel.deliveryPersonName ||
        (parcel.deliveryManId ? "Former delivery person" : "Not assigned")
    );
    const closeUpdates = () => {
        setNotices([]);
        setIsDismissed(true);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <section
                className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-base-100 p-6 shadow-xl"
                role="dialog"
                aria-modal="true"
                aria-labelledby="order-updates-title"
            >
                <h2 id="order-updates-title" className="text-2xl font-bold">
                    {role === "delivery" ? "Delivery assignments and updates" : "Your order updates"}
                </h2>
                <p className="mt-2 text-sm text-gray-600">
                    {role === "delivery"
                        ? `${notices.length} parcel${notices.length === 1 ? "" : "s"} assigned to you need attention.`
                        : `Here ${notices.length === 1 ? "is" : "are"} the latest updates for your ${notices.length === 1 ? "order" : "orders"}.`}
                </p>

                <div className="mt-5 space-y-3">
                    {notices.map(({ id, type, parcel }) => (
                        <article key={id} className="rounded-lg border p-4">
                            <p className="font-semibold">
                                {role === "delivery"
                                    ? type === "updated" ? "Parcel update" : "New parcel to deliver"
                                    : type === "new" ? "New order update" : "Order update"}
                            </p>
                            <p className="text-sm">Parcel ID: {parcel._id}</p>
                            <p className="text-sm">Status: {parcel.status || "Pending"}</p>
                            {role === "delivery" ? (
                                <>
                                    <p className="text-sm">Recipient: {parcel.receiverName || "Not specified"}</p>
                                    <p className="text-sm">Address: {parcel.deliveryAddress || "Not specified"}</p>
                                    <p className="text-sm">Requested delivery: {parcel.requestedDeliveryDate || "Not specified"}</p>
                                </>
                            ) : (
                                <>
                                    <p className="text-sm">
                                        Assigned to: {getDeliveryPersonName(parcel)}
                                    </p>
                                    <p className="text-sm">Expected delivery: {parcel.assignedDate || "Not assigned"}</p>
                                    <p className="text-sm">Payment: {getPaymentStatusLabel(parcel)}</p>
                                </>
                            )}
                        </article>
                    ))}
                </div>

                <div className="mt-5 flex justify-end gap-3">
                    <button type="button" className="btn btn-ghost" onClick={closeUpdates}>
                        Dismiss
                    </button>
                    <Link
                        className="btn btn-primary"
                        to={role === "delivery" ? "/dashboard/myDelivery" : "/dashboard/myParcel"}
                        onClick={closeUpdates}
                    >
                        {role === "delivery" ? "View delivery list" : "View my parcels"}
                    </Link>
                </div>
            </section>
        </div>
    );
};

OrderUpdates.propTypes = {
    userEmail: PropTypes.string.isRequired,
    role: PropTypes.oneOf(["customer", "delivery"]).isRequired,
};

export default OrderUpdates;
