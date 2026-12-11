import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import { useQuery } from "@tanstack/react-query";
import useAxiosSecure from "../hooks/useAxiosSecure";

const isUnassignedActiveParcel = (parcel) => (
    !parcel.deliveryManId &&
    parcel.status !== "Delivered" &&
    parcel.status !== "Cancelled"
);

const getParcelFields = (parcel) => ({
    name: parcel.name || "",
    email: parcel.email || "",
    phoneNumber: parcel.phoneNumber || "",
    parcelType: parcel.parcelType || "",
    status: parcel.status,
    deliveryManId: parcel.deliveryManId || "",
    deliveryPersonName: parcel.deliveryPersonName || "",
    assignedDate: parcel.assignedDate || "",
    parcelWeight: parcel.parcelWeight,
    price: parcel.price,
    requestedDeliveryDate: parcel.requestedDeliveryDate || "",
    paymentStatus: parcel.paymentStatus || "",
    paymentMethod: parcel.paymentMethod || "",
    receiverName: parcel.receiverName || "",
    receiverPhoneNumber: parcel.receiverPhoneNumber || "",
    deliveryAddress: parcel.deliveryAddress || "",
    deliveryAddressLatitude: parcel.deliveryAddressLatitude,
    deliveryAddressLongitude: parcel.deliveryAddressLongitude,
});

const getParcelSignature = (parcel) => JSON.stringify(getParcelFields(parcel));
const normalizeChangeValue = (value) => value == null || value === "" ? "" : value;

const changedFieldLabels = {
    name: "Customer name",
    email: "Customer email",
    phoneNumber: "Customer phone",
    parcelType: "Parcel type",
    status: "Parcel status",
    deliveryManId: "Assigned delivery person",
    deliveryPersonName: "Delivery person name",
    assignedDate: "Assigned delivery date",
    parcelWeight: "Parcel weight",
    price: "Parcel cost",
    requestedDeliveryDate: "Requested delivery date",
    paymentStatus: "Payment confirmation",
    paymentMethod: "Payment method",
    receiverName: "Receiver name",
    receiverPhoneNumber: "Receiver phone",
    deliveryAddress: "Delivery address",
    deliveryAddressLatitude: "Delivery location",
    deliveryAddressLongitude: "Delivery location",
};

const getChangedFields = (previousSignature, parcel) => {
    let previousFields;
    try {
        previousFields = JSON.parse(previousSignature);
    } catch (error) {
        console.error("Could not compare the previous parcel snapshot:", error);
        return null;
    }

    const currentFields = getParcelFields(parcel);
    const changedKeys = Object.keys(currentFields).filter(
        (key) =>
            Object.prototype.hasOwnProperty.call(previousFields, key) &&
            normalizeChangeValue(previousFields[key]) !== normalizeChangeValue(currentFields[key])
    );
    const changedFields = changedKeys
        .filter((key) => !["deliveryAddressLatitude", "deliveryAddressLongitude"].includes(key))
        .map((key) => ({
        label: changedFieldLabels[key] || key,
        from: previousFields[key],
        to: currentFields[key],
        key,
        }));
    if (changedKeys.some((key) => ["deliveryAddressLatitude", "deliveryAddressLongitude"].includes(key))) {
        changedFields.push({
            label: "Map coordinates",
            from: `${previousFields.deliveryAddressLatitude ?? "?"}, ${previousFields.deliveryAddressLongitude ?? "?"}`,
            to: `${currentFields.deliveryAddressLatitude ?? "?"}, ${currentFields.deliveryAddressLongitude ?? "?"}`,
            key: "coordinates",
        });
    }
    return changedFields;
};

const MAX_SAVED_NOTICES = 20;
let snapshotDatabasePromise;

const openSnapshotDatabase = () => {
    if (typeof indexedDB === "undefined") {
        return Promise.reject(new Error("IndexedDB is not available in this browser."));
    }
    if (!snapshotDatabasePromise) {
        snapshotDatabasePromise = new Promise((resolve, reject) => {
            const request = indexedDB.open("parceltrackr-admin-order-alerts", 1);
            request.onupgradeneeded = () => {
                request.result.createObjectStore("snapshots");
            };
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(
                request.error || new Error("Could not open the admin order snapshot database.")
            );
            request.onblocked = () => reject(
                new Error("Opening the admin order snapshot database was blocked.")
            );
        });
    }
    return snapshotDatabasePromise;
};

const readParcelSnapshot = async (storageKey) => {
    const database = await openSnapshotDatabase();
    return new Promise((resolve, reject) => {
        const transaction = database.transaction("snapshots", "readonly");
        const request = transaction.objectStore("snapshots").get(storageKey);
        let snapshot = null;
        request.onsuccess = () => {
            snapshot = request.result ?? null;
        };
        request.onerror = () => reject(
            request.error || new Error("Could not read the admin parcel snapshot.")
        );
        transaction.oncomplete = () => resolve(snapshot);
        transaction.onerror = () => reject(
            transaction.error || new Error("Could not read the admin parcel snapshot.")
        );
        transaction.onabort = () => reject(
            transaction.error || new Error("Reading the admin parcel snapshot was aborted.")
        );
    });
};

const saveParcelSnapshot = async (storageKey, snapshot) => {
    const database = await openSnapshotDatabase();
    return new Promise((resolve, reject) => {
        const transaction = database.transaction("snapshots", "readwrite");
        transaction.objectStore("snapshots").put(snapshot, storageKey);
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(
            transaction.error || new Error("Could not save the admin parcel snapshot.")
        );
        transaction.onabort = () => reject(
            transaction.error || new Error("Saving the admin parcel snapshot was aborted.")
        );
    });
};

const readLegacyParcelSnapshot = (storageKey) => {
    try {
        const savedSnapshot = localStorage.getItem(storageKey);
        return savedSnapshot ? JSON.parse(savedSnapshot) : null;
    } catch (error) {
        console.error("Could not read the saved admin parcel snapshot:", error);
        try {
            localStorage.removeItem(storageKey);
        } catch (removeError) {
            console.error("Could not remove the invalid admin parcel snapshot:", removeError);
        }
        return null;
    }
};

const limitNotices = (notices) => [...notices]
    .sort((first, second) =>
        (second.parcel.bookingDate || "").localeCompare(first.parcel.bookingDate || "")
    )
    .slice(0, MAX_SAVED_NOTICES);

const formatChangeValue = (key, value, users) => {
    if (key === "deliveryManId") {
        return value
            ? users.find((member) => member._id === value)?.name || "Assigned"
            : "Not assigned";
    }
    if (key === "paymentStatus") {
        const paymentLabels = {
            paid: "Paid",
            unpaid: "Not paid",
            awaiting_payment: "Awaiting payment",
            cash_on_delivery: "Cash on delivery",
            not_required: "Not required",
        };
        return paymentLabels[value] || value || "Not set";
    }
    if (key === "paymentMethod") {
        const methodLabels = {
            cash_on_delivery: "Cash on delivery",
            net_banking: "Net banking",
            upi: "UPI",
            card: "Credit/debit card",
        };
        return methodLabels[value] || value || "Not set";
    }
    if (key === "assignedDate" || key === "requestedDeliveryDate") {
        return value || "Not assigned";
    }
    if (key === "parcelWeight" && value !== undefined) return `${value} kg`;
    if (key === "price" && value !== undefined) return `$${Number(value).toFixed(2)}`;
    return value === "" || value == null ? "Not set" : String(value);
};

const readSavedNotices = (storageKey) => {
    try {
        const savedNotices = localStorage.getItem(storageKey);
        const parsedNotices = savedNotices ? JSON.parse(savedNotices) : [];
        return Array.isArray(parsedNotices) ? limitNotices(parsedNotices) : [];
    } catch (error) {
        console.error("Could not read saved admin order alerts:", error);
        localStorage.removeItem(storageKey);
        return [];
    }
};

const AdminOrderAlerts = ({ adminEmail }) => {
    const axiosSecure = useAxiosSecure();
    const snapshotStorageKey = useMemo(
        () => `parceltrackr-admin-parcels:${adminEmail.toLowerCase()}`,
        [adminEmail]
    );
    const alertsStorageKey = useMemo(
        () => `parceltrackr-admin-order-alerts:${adminEmail.toLowerCase()}`,
        [adminEmail]
    );
    const [notices, setNotices] = useState(() => readSavedNotices(alertsStorageKey));
    const [isDismissed, setIsDismissed] = useState(false);
    const hasProcessedInitialData = useRef(false);
    const { data: parcels, error } = useQuery({
        queryKey: ["parcels"],
        queryFn: async () => (await axiosSecure.get("/parcels")).data,
        refetchInterval: 15000,
    });
    const needsDeliveryPersonNames = notices.some(({ parcel }) => parcel.deliveryManId);
    const { data: users = [] } = useQuery({
        queryKey: ["users"],
        queryFn: async () => (await axiosSecure.get("/users")).data,
        enabled: needsDeliveryPersonNames,
    });

    useEffect(() => {
        if (!Array.isArray(parcels)) return;

        let isCurrent = true;
        const processParcels = async () => {
            let previousSnapshot = null;
            let hasLegacySnapshot = false;
            try {
                previousSnapshot = await readParcelSnapshot(snapshotStorageKey);
            } catch (snapshotError) {
                console.error("Could not read the admin parcel snapshot from IndexedDB:", snapshotError);
            }
            if (previousSnapshot === null) {
                previousSnapshot = readLegacyParcelSnapshot(snapshotStorageKey);
                hasLegacySnapshot = previousSnapshot !== null;
            }
            if (!isCurrent) return;

            const currentSnapshot = Object.fromEntries(
                parcels.map((parcel) => [parcel._id, getParcelSignature(parcel)])
            );
            const currentUnassigned = parcels.filter(isUnassignedActiveParcel).map((parcel) => ({
                id: `unassigned:${parcel._id}`,
                type: "unassigned",
                parcel,
            }));
            const changes = [];

            if (!hasProcessedInitialData.current) {
                changes.push(...currentUnassigned);
                hasProcessedInitialData.current = true;
            }
            if (previousSnapshot !== null) {
                parcels.forEach((parcel) => {
                    const previousSignature = previousSnapshot[parcel._id];
                    if (previousSignature === undefined) {
                        changes.push({ id: `new:${parcel._id}`, type: "new", parcel });
                    } else {
                        const updatedFields = getChangedFields(previousSignature, parcel);
                        if (updatedFields === null || updatedFields.length > 0) {
                            changes.push({
                                id: `updated:${parcel._id}:${getParcelSignature(parcel)}`,
                                type: "updated",
                                parcel,
                                updatedFields: updatedFields || [],
                            });
                        }
                    }
                });
            }

            try {
                await saveParcelSnapshot(snapshotStorageKey, currentSnapshot);
                if (hasLegacySnapshot) localStorage.removeItem(snapshotStorageKey);
            } catch (snapshotError) {
                console.error("Could not save the admin parcel snapshot to IndexedDB:", snapshotError);
            }
            if (!isCurrent) return;

            if (changes.length) {
                setNotices((current) => {
                    const currentById = new Map(parcels.map((parcel) => [parcel._id, parcel]));
                    const latestNotices = current.flatMap((notice) => {
                        const latestParcel = currentById.get(notice.parcel._id);
                        if (!latestParcel) return [];
                        if (notice.type === "unassigned" && !isUnassignedActiveParcel(latestParcel)) {
                            return [];
                        }
                        return [{ ...notice, parcel: latestParcel }];
                    });
                    const noticesByParcelId = new Map(
                        latestNotices.map((notice) => [notice.parcel._id, notice])
                    );
                    changes.forEach((notice) => noticesByParcelId.set(notice.parcel._id, notice));
                    return limitNotices(Array.from(noticesByParcelId.values()));
                });
                setIsDismissed(false);
            } else {
                setNotices((current) => {
                    const currentById = new Map(parcels.map((parcel) => [parcel._id, parcel]));
                    const latestNotices = current.flatMap((notice) => {
                        const latestParcel = currentById.get(notice.parcel._id);
                        if (!latestParcel) return [];
                        if (notice.type === "unassigned" && !isUnassignedActiveParcel(latestParcel)) {
                            return [];
                        }
                        return [{ ...notice, parcel: latestParcel }];
                    });
                    return limitNotices(
                        new Map(latestNotices.map((notice) => [notice.parcel._id, notice])).values()
                    );
                });
            }
        };
        processParcels();
        return () => {
            isCurrent = false;
        };
    }, [parcels, snapshotStorageKey]);

    useEffect(() => {
        try {
            localStorage.setItem(alertsStorageKey, JSON.stringify(limitNotices(notices)));
        } catch (storageError) {
            console.error("Could not save admin order alerts:", storageError);
        }
    }, [alertsStorageKey, notices]);

    if (error) {
        console.error("Could not load admin order alerts:", error);
    }
    if (!notices.length || isDismissed) return null;

    const unassignedCount = Array.isArray(parcels)
        ? parcels.filter(isUnassignedActiveParcel).length
        : 0;
    const dismissAlerts = () => {
        setNotices([]);
        setIsDismissed(true);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <section
                className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-base-100 p-6 shadow-xl"
                role="dialog"
                aria-modal="true"
                aria-labelledby="admin-order-alert-title"
            >
                <h2 id="admin-order-alert-title" className="text-2xl font-bold">
                    New orders and parcel updates
                </h2>
                <p className="mt-2 text-sm text-gray-600">
                    {notices.length} new or changed parcel{notices.length === 1 ? "" : "s"} need your attention.
                    {unassignedCount > 0 && ` ${unassignedCount} active parcel${unassignedCount === 1 ? " is" : "s are"} unassigned.`}
                </p>

                <div className="mt-5 space-y-3">
                    {notices.map(({ id, type, parcel, updatedFields = [] }) => (
                        <article key={id} className="rounded-lg border p-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <p className="font-semibold">
                                        {type === "new" && isUnassignedActiveParcel(parcel)
                                            ? "New order — delivery person not assigned"
                                            : type === "new"
                                                ? "New order"
                                            : type === "unassigned"
                                                ? "Unassigned order"
                                                : "Order updated"}
                                    </p>
                                    <p className="text-sm">Parcel ID: {parcel._id}</p>
                                    <p className="text-sm">Customer: {parcel.name || parcel.email || "Unknown"}</p>
                                    <p className="text-sm">Status: {parcel.status || "Pending"}</p>
                                    <p className="text-sm">Weight: {parcel.parcelWeight} kg · Cost: ${Number(parcel.price || 0).toFixed(2)}</p>
                                    <p className="text-sm">Requested delivery: {parcel.requestedDeliveryDate || "Not specified"}</p>
                                    {parcel.deliveryAddress && (
                                        <p className="text-sm">Destination: {parcel.deliveryAddress}</p>
                                    )}
                                    <p className="text-sm">
                                        Delivery person: {parcel.deliveryManId
                                            ? users.find((member) => member._id === parcel.deliveryManId)?.name ||
                                                parcel.deliveryPersonName || "Assigned"
                                            : "Not assigned"}
                                    </p>
                                    {type === "updated" && (
                                        <div className="mt-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-amber-950">
                                            <p className="font-semibold">What changed</p>
                                            {updatedFields.some(
                                                ({ from, to }) =>
                                                    normalizeChangeValue(from) !== normalizeChangeValue(to)
                                            ) ? (
                                                <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                                                    {updatedFields.filter(
                                                        ({ from, to }) =>
                                                            normalizeChangeValue(from) !== normalizeChangeValue(to)
                                                    ).map(({ key, label, from, to }, index) => (
                                                        <li key={`${key}-${index}`}>
                                                            <strong>{label}:</strong>{" "}
                                                            {formatChangeValue(key, from, users)}
                                                            {" → "}
                                                            {formatChangeValue(key, to, users)}
                                                        </li>
                                                    ))}
                                                </ul>
                                            ) : (
                                                <p className="text-sm">Order details were updated.</p>
                                            )}
                                        </div>
                                    )}
                                </div>
                                <Link
                                    className="btn btn-sm btn-primary"
                                    to={`/dashboard/allParcel?parcelId=${encodeURIComponent(parcel._id)}`}
                                    onClick={dismissAlerts}
                                >
                                    {isUnassignedActiveParcel(parcel) ? "Assign delivery person" : "View order"}
                                </Link>
                            </div>
                        </article>
                    ))}
                </div>

                <div className="mt-6 flex flex-wrap justify-end gap-3">
                    {unassignedCount > 0 && (
                        <Link
                            className="btn btn-outline"
                            to="/dashboard/allParcel?unassigned=true"
                            onClick={dismissAlerts}
                        >
                            View unassigned orders
                        </Link>
                    )}
                    <button
                        className="btn"
                        type="button"
                        onClick={dismissAlerts}
                    >
                        Dismiss
                    </button>
                </div>
            </section>
        </div>
    );
};

AdminOrderAlerts.propTypes = {
    adminEmail: PropTypes.string.isRequired,
};

export default AdminOrderAlerts;
