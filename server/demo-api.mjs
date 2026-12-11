import { createServer } from "node:http";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { calculateParcelPrice } from "../shared/pricing.js";
import { getLatestDeliveryDate } from "../shared/delivery-date.js";

const port = Number(process.env.DEMO_API_PORT || 5000);
const databasePath = join(dirname(fileURLToPath(import.meta.url)), "data", "demo-db.json");
const TARGET_PARCEL_COUNT = 50_000;
const SEED_CUSTOMER_COUNT = 1_000;
const SEED_DELIVERY_PERSON_COUNT = 200;

const demoAccounts = [
    { _id: "demo-admin", name: "Demo Administrator", email: "admin@demo.parceltrackr.test", role: "Admin", image: "https://i.pravatar.cc/160?img=12", phoneNumber: "206-555-0100" },
    { _id: "demo-customer", name: "Demo Customer", email: "customer@demo.parceltrackr.test", role: "User", image: "https://i.pravatar.cc/160?img=32", phoneNumber: "206-555-0101" },
    { _id: "demo-driver", name: "Demo Driver", email: "driver@demo.parceltrackr.test", role: "DeliveryMen", image: "https://i.pravatar.cc/160?img=59", phoneNumber: "206-555-0102" },
];

const names = [
    "Avery Morgan", "Jordan Lee", "Taylor Kim", "Riley Patel", "Casey Brown",
    "Morgan Chen", "Quinn Davis", "Jamie Wilson", "Drew Garcia", "Skyler Ahmed",
    "Reese Martin", "Parker Singh", "Rowan Clark", "Emerson Scott",
];
const parcelTypes = ["Documents", "Electronics", "Books", "Clothing", "Gift Box", "Home Supplies"];
const statuses = ["pending", "On The Way", "Delivered", "Cancelled"];
const addresses = [
    "12 Lakeview Road, Seattle, WA",
    "84 Pine Street, Portland, OR",
    "220 Market Avenue, San Francisco, CA",
    "35 Cedar Lane, Sacramento, CA",
    "9 River Walk, San Jose, CA",
];
const pastDate = (daysAgo) => {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    return date.toISOString().slice(0, 10);
};
const localDateString = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};
const random = (max) => Math.floor(Math.random() * max);
const parcelIdPrefixForDate = (dateString) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString || "");
    if (!match) throw new Error(`Invalid parcel booking date: ${dateString}`);
    const [, year, month, day] = match;
    return `${day}${month}${year}`;
};

const nextParcelId = (bookingDate, parcels) => {
    const prefix = parcelIdPrefixForDate(bookingDate);
    let maxSequence = 0;
    for (const parcel of parcels) {
        const match = parcel._id?.match(new RegExp(`^${prefix}(\\d+)$`));
        if (match) maxSequence = Math.max(maxSequence, Number(match[1]));
    }
    const nextSequence = maxSequence + 1;
    return `${prefix}${String(nextSequence).padStart(2, "0")}`;
};

const createSeedUsers = (existingUsers = []) => {
    const users = [...existingUsers];
    const ids = new Set(users.map((user) => user._id));
    const emails = new Set(users.map((user) => user.email?.toLowerCase()));
    const addUsers = (role, targetCount, idPrefix, emailPrefix) => {
        let index = 0;
        let roleCount = users.filter((user) => user.role === role).length;
        while (roleCount < targetCount) {
            index += 1;
            const id = `${idPrefix}-${index}`;
            const email = `${emailPrefix}${index}@demo.parceltrackr.test`;
            if (ids.has(id) || emails.has(email)) continue;
            const userIndex = users.length;
            users.push({
                _id: id,
                name: names[(index - 1) % names.length],
                email,
                role,
                image: `https://i.pravatar.cc/160?img=${20 + (index % 60)}`,
                phoneNumber: `206-555-${String(1100 + userIndex).slice(-4)}`,
            });
            ids.add(id);
            emails.add(email);
            roleCount += 1;
        }
    };

    addUsers("User", SEED_CUSTOMER_COUNT, "sample-customer", "sample");
    addUsers("DeliveryMen", SEED_DELIVERY_PERSON_COUNT, "sample-driver", "delivery");
    return users;
};

const createSeedParcel = (index, customers, deliveryMen, sequenceByDate) => {
    const sender = customers[random(customers.length)];
    const statusRoll = Math.random();
    const status = statusRoll < 0.8
        ? "Delivered"
        : statusRoll < 0.9
            ? "On The Way"
            : statusRoll < 0.98
                ? "pending"
                : "Cancelled";
    const shouldAssign = status === "Delivered" ||
        status === "On The Way" ||
        (status === "pending" && Math.random() < 0.4);
    const assignedDriver = shouldAssign
        ? deliveryMen[random(deliveryMen.length)]
        : null;
    const bookingDate = pastDate(random(365));
    const prefix = parcelIdPrefixForDate(bookingDate);
    const sequence = (sequenceByDate.get(prefix) || 0) + 1;
    sequenceByDate.set(prefix, sequence);
    const parcelWeight = Number((0.5 + Math.random() * 19.5).toFixed(1));
    const requestedDate = new Date(`${bookingDate}T12:00:00`);
    requestedDate.setDate(requestedDate.getDate() + random(14));

    return {
        _id: `${prefix}${String(sequence).padStart(2, "0")}`,
        name: sender.name,
        email: sender.email,
        phoneNumber: sender.phoneNumber,
        parcelType: parcelTypes[random(parcelTypes.length)],
        parcelWeight,
        receiverName: names[random(names.length)],
        receiverPhoneNumber: 4255550200 + (index % 90000),
        deliveryAddress: addresses[random(addresses.length)],
        requestedDeliveryDate: localDateString(requestedDate),
        assignedDate: assignedDriver ? bookingDate : "",
        bookingDate,
        deliveryAddressLatitude: 47.4 + Math.random() * 0.3,
        deliveryAddressLongitude: -122.5 + Math.random() * 0.3,
        price: calculateParcelPrice(parcelWeight),
        status,
        paymentStatus: status === "Cancelled"
            ? "not_required"
            : Math.random() < 0.15 ? "awaiting_payment" : "paid",
        deliveryManId: assignedDriver?._id || "",
    };
};

function createSeedDatabase() {
    const users = createSeedUsers(demoAccounts);
    const customers = users.filter((user) => user.role === "User");
    const deliveryMen = users.filter((user) => user.role === "DeliveryMen");
    const sequenceByDate = new Map();
    const parcels = Array.from({ length: TARGET_PARCEL_COUNT }, (_, index) =>
        createSeedParcel(index, customers, deliveryMen, sequenceByDate)
    );
    const deliveredParcels = parcels.filter((parcel) => parcel.status === "Delivered");
    const feedback = deliveredParcels.slice(0, 14).map((parcel, index) => ({
        _id: `demo-review-${index + 1}`,
        user_name: parcel.name,
        user_image: users.find((user) => user.email === parcel.email)?.image,
        rating: 3 + (index % 3),
        feedback: ["Quick and friendly service.", "Parcel arrived safely.", "Great delivery experience."][index % 3],
        deliveryMenId: parcel.deliveryManId,
        feedbackDate: parcel.bookingDate,
    }));
    const payments = parcels.filter((parcel) => parcel.paymentStatus === "paid").slice(0, 50).map((parcel, index) => ({
        _id: `demo-payment-${index + 1}`,
        email: parcel.email,
        price: parcel.price,
        transactionId: `demo_txn_${String(index + 1).padStart(6, "0")}`,
        status: "paid",
        date: parcel.bookingDate,
    }));
    return { users, parcels, feedback, payments };
}

await mkdir(dirname(databasePath), { recursive: true });
let database;
try {
    database = JSON.parse(await readFile(databasePath, "utf8"));
} catch (error) {
    if (error.code !== "ENOENT") throw error;
    database = createSeedDatabase();
    await writeFile(databasePath, JSON.stringify(database, null, 2));
}

database.users = database.users.map((user, index) => ({
    ...user,
    phoneNumber: user.phoneNumber || `206-555-${String(1100 + index).slice(-4)}`,
}));

let saveQueue = Promise.resolve();
const saveDatabase = () => {
    const data = JSON.stringify(database, null, 2);
    const persist = async () => {
        const temporaryPath = `${databasePath}.tmp`;
        await writeFile(temporaryPath, data);
        await rename(temporaryPath, databasePath);
    };
    const nextSave = saveQueue.then(persist, persist);
    saveQueue = nextSave;
    return nextSave;
};

const trimNewestUsers = (role, targetCount) => {
    const roleUsers = database.users.filter((user) => user.role === role);
    const removedUsers = roleUsers.slice(0, Math.max(0, roleUsers.length - targetCount));
    if (removedUsers.length === 0) return removedUsers;

    const removedIds = new Set(removedUsers.map((user) => user._id));
    database.users = database.users.filter(
        (user) => user.role !== role || !removedIds.has(user._id)
    );
    return removedUsers;
};

let databaseWasTrimmed = false;
if (database.parcels.length > TARGET_PARCEL_COUNT) {
    const newestParcels = new Set(
        [...database.parcels]
            .sort((left, right) =>
                String(right.bookingDate || "").localeCompare(String(left.bookingDate || ""))
            )
            .slice(0, TARGET_PARCEL_COUNT)
    );
    database.parcels = database.parcels.filter((parcel) => newestParcels.has(parcel));
    databaseWasTrimmed = true;
}

const removedCustomers = trimNewestUsers("User", SEED_CUSTOMER_COUNT);
const removedDeliveryMen = trimNewestUsers("DeliveryMen", SEED_DELIVERY_PERSON_COUNT);
if (removedCustomers.length > 0) databaseWasTrimmed = true;
if (removedDeliveryMen.length > 0) {
    const removedDeliveryMenById = new Map(
        removedDeliveryMen.map((person) => [person._id, person])
    );
    database.parcels.forEach((parcel) => {
        const removedPerson = removedDeliveryMenById.get(parcel.deliveryManId);
        if (!removedPerson) return;

        parcel.deliveryPersonName = removedPerson.name;
        if (parcel.status === "Delivered" || parcel.status === "Cancelled") return;
        parcel.deliveryManId = "";
        parcel.assignedDate = "";
        if (parcel.status === "On The Way") parcel.status = "pending";
    });
    databaseWasTrimmed = true;
}
if (databaseWasTrimmed) await saveDatabase();

const usedParcelIds = new Set();
const dailySequences = new Map();
for (const parcel of database.parcels) {
    const prefix = parcelIdPrefixForDate(parcel.bookingDate);
    const match = parcel._id?.match(new RegExp(`^${prefix}(\\d+)$`));
    if (!match) continue;
    usedParcelIds.add(parcel._id);
    dailySequences.set(prefix, Math.max(dailySequences.get(prefix) || 0, Number(match[1])));
}

let migratedParcelIds = false;
for (const parcel of database.parcels) {
    const prefix = parcelIdPrefixForDate(parcel.bookingDate);
    const isFormattedId = new RegExp(`^${prefix}\\d{2,}$`).test(parcel._id || "");
    if (isFormattedId) continue;

    let sequence = (dailySequences.get(prefix) || 0) + 1;
    let parcelId = `${prefix}${String(sequence).padStart(2, "0")}`;
    while (usedParcelIds.has(parcelId)) {
        sequence += 1;
        parcelId = `${prefix}${String(sequence).padStart(2, "0")}`;
    }
    parcel._id = parcelId;
    usedParcelIds.add(parcelId);
    dailySequences.set(prefix, sequence);
    migratedParcelIds = true;
}
if (migratedParcelIds) await saveDatabase();

const send = (response, status, data) => {
    response.writeHead(status, { "Content-Type": "application/json" });
    response.end(JSON.stringify(data));
};
const parseBody = async (request) => {
    let raw = "";
    for await (const chunk of request) raw += chunk;
    return raw ? JSON.parse(raw) : {};
};
const deliveryStats = () => {
    const deliveredCounts = new Map();
    for (const parcel of database.parcels) {
        if (parcel.status !== "Delivered" || !parcel.deliveryManId) continue;
        deliveredCounts.set(
            parcel.deliveryManId,
            (deliveredCounts.get(parcel.deliveryManId) || 0) + 1
        );
    }

    const reviewTotals = new Map();
    for (const review of database.feedback) {
        if (!review.deliveryMenId) continue;
        const total = reviewTotals.get(review.deliveryMenId) || { count: 0, rating: 0 };
        total.count += 1;
        total.rating += Number(review.rating);
        reviewTotals.set(review.deliveryMenId, total);
    }

    return database.users
        .filter((user) => user.role === "DeliveryMen")
        .map((user) => {
            const reviews = reviewTotals.get(user._id);
            return {
                ...user,
                parcelCount: deliveredCounts.get(user._id) || 0,
                averageReview: reviews ? reviews.rating / reviews.count : 4.5,
            };
        });
};

const adminDashboardStats = () => {
    const dates = Array.from({ length: 14 }, (_, index) => pastDate(13 - index));
    const countsByDate = new Map(dates.map((date) => [date, { bookings: 0, deliveries: 0 }]));
    const weekdayCounts = Array(7).fill(0);
    let delivered = 0;
    let cancelled = 0;
    let active = 0;
    let unassignedParcels = 0;
    let totalParcelPrice = 0;

    for (const parcel of database.parcels) {
        if (parcel.status === "Delivered") delivered += 1;
        if (parcel.status === "Cancelled") cancelled += 1;
        if (parcel.status === "pending" || parcel.status === "On The Way") active += 1;
        if (
            !parcel.deliveryManId &&
            parcel.status !== "Delivered" &&
            parcel.status !== "Cancelled"
        ) {
            unassignedParcels += 1;
        }
        totalParcelPrice += Number(parcel.price) || 0;

        if (!parcel.bookingDate) continue;
        const dateCounts = countsByDate.get(parcel.bookingDate);
        if (dateCounts) {
            dateCounts.bookings += 1;
            if (parcel.status === "Delivered") dateCounts.deliveries += 1;
        }
        const weekday = new Date(`${parcel.bookingDate}T12:00:00`).getDay();
        if (!Number.isNaN(weekday)) weekdayCounts[weekday] += 1;
    }

    const usersByRole = database.users.reduce((counts, user) => {
        counts[user.role] = (counts[user.role] || 0) + 1;
        return counts;
    }, {});
    const ratings = deliveryStats()
        .map((deliveryPerson) => Number(deliveryPerson.averageReview ?? deliveryPerson.averageRating))
        .filter(Number.isFinite);
    const eligibleParcels = database.parcels.length - cancelled;
    const busiestWeekday = weekdayCounts.indexOf(Math.max(...weekdayCounts));

    return {
        summary: {
            totalParcels: database.parcels.length,
            delivered,
            cancelled,
            active,
            unassignedParcels,
            customerCount: usersByRole.User || 0,
            deliveryPeopleCount: usersByRole.DeliveryMen || 0,
            averageRating: ratings.length
                ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
                : null,
            deliverySuccessRate: eligibleParcels
                ? (delivered / eligibleParcels) * 100
                : 0,
            averageParcelPrice: database.parcels.length
                ? totalParcelPrice / database.parcels.length
                : 0,
        },
        chartData: {
            dates,
            bookingTrends: dates.map((date) => countsByDate.get(date)?.bookings || 0),
            deliveryTrends: dates.map((date) => countsByDate.get(date)?.deliveries || 0),
            mostPopularDay: weekdayCounts.some(Boolean)
                ? new Date(2026, 0, 4 + busiestWeekday).toLocaleDateString(
                    undefined,
                    { weekday: "long" }
                )
                : "No bookings yet",
        },
    };
};

const server = createServer(async (request, response) => {
    response.setHeader("Access-Control-Allow-Origin", "*");
    response.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
    response.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
    if (request.method === "OPTIONS") {
        response.writeHead(204);
        response.end();
        return;
    }

    try {
        const url = new URL(request.url, `http://localhost:${port}`);
        const path = decodeURIComponent(url.pathname);
        const email = url.searchParams.get("email");
        const idMatch = path.match(/^\/parcels\/([^/]+)$/);

        if (request.method === "GET" && path === "/health") {
            return send(response, 200, { status: "ok", mode: "demo" });
        }
        if (request.method === "POST" && path === "/jwt") {
            return send(response, 200, { token: "local-demo-token" });
        }
        if (request.method === "GET" && path === "/users") {
            return send(response, 200, database.users);
        }
        if (request.method === "POST" && path === "/users") {
            const user = await parseBody(request);
            const name = typeof user.name === "string" ? user.name.trim() : "";
            const normalizedEmail = typeof user.email === "string"
                ? user.email.trim().toLowerCase()
                : "";
            const role = user.role || "User";
            if (!name || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
                return send(response, 400, { message: "Enter a valid name and email address." });
            }
            if (!["User", "DeliveryMen"].includes(role)) {
                return send(response, 400, { message: "New accounts must be a customer or delivery person." });
            }
            if (database.users.some((item) => item.email.toLowerCase() === normalizedEmail)) {
                return send(response, 409, { message: "That email address is already in use." });
            }
            const newUser = {
                _id: `demo-user-${Date.now()}`,
                name,
                email: normalizedEmail,
                role,
                image: typeof user.image === "string" && user.image
                    ? user.image
                    : "https://i.pravatar.cc/160?img=12",
                phoneNumber: typeof user.phoneNumber === "string" ? user.phoneNumber.trim() : "",
            };
            database.users.push(newUser);
            await saveDatabase();
            return send(response, 200, { insertedId: newUser._id, user: newUser });
        }
        const roleMatch = path.match(/^\/users\/(admin|deliveryMen)\/([^/]+)$/);
        if (request.method === "GET" && roleMatch) {
            const member = database.users.find((user) => user.email === roleMatch[2]);
            return send(response, 200, {
                [roleMatch[1] === "admin" ? "admin" : "deliveryMen"]:
                    roleMatch[1] === "admin" ? member?.role === "Admin" : member?.role === "DeliveryMen",
            });
        }
        const roleUpdate = path.match(/^\/users\/(admin|deliveryMen)\/([^/]+)$/);
        if (request.method === "PATCH" && roleUpdate) {
            const member = database.users.find((user) => user._id === roleUpdate[2]);
            if (!member) return send(response, 404, { message: "User not found" });
            member.role = roleUpdate[1] === "admin" ? "Admin" : "DeliveryMen";
            await saveDatabase();
            return send(response, 200, { modifiedCount: 1 });
        }
        const userUpdate = path.match(/^\/users\/([^/]+)$/);
        if (request.method === "DELETE" && userUpdate) {
            const userIndex = database.users.findIndex((user) => user._id === userUpdate[1]);
            if (userIndex < 0) return send(response, 404, { message: "User not found" });
            const [member] = database.users.splice(userIndex, 1);
            let releasedAssignments = 0;
            if (member.role === "DeliveryMen") {
                database.parcels.forEach((parcel) => {
                    if (parcel.deliveryManId !== member._id) return;
                    parcel.deliveryPersonName = member.name;
                    if (parcel.status === "Delivered" || parcel.status === "Cancelled") return;
                    parcel.deliveryManId = "";
                    parcel.assignedDate = "";
                    if (parcel.status === "On The Way") parcel.status = "pending";
                    releasedAssignments += 1;
                });
            }
            await saveDatabase();
            return send(response, 200, { deletedCount: 1, releasedAssignments });
        }
        if (request.method === "PATCH" && userUpdate) {
            const member = database.users.find((user) => user._id === userUpdate[1]);
            if (!member) return send(response, 404, { message: "User not found" });

            const updates = await parseBody(request);
            const name = typeof updates.name === "string" ? updates.name.trim() : "";
            const updatedEmail = typeof updates.email === "string"
                ? updates.email.trim().toLowerCase()
                : "";
            if (!name || !updatedEmail) {
                return send(response, 400, { message: "A name and email are required." });
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updatedEmail)) {
                return send(response, 400, { message: "Enter a valid email address." });
            }
            const duplicate = database.users.find(
                (user) => user._id !== member._id && user.email.toLowerCase() === updatedEmail
            );
            if (duplicate) {
                return send(response, 409, { message: "That email address is already in use." });
            }

            const previousEmail = member.email;
            Object.assign(member, { name, email: updatedEmail });
            if (previousEmail !== updatedEmail) {
                database.parcels.forEach((parcel) => {
                    if (parcel.email === previousEmail) parcel.email = updatedEmail;
                });
                database.payments.forEach((payment) => {
                    if (payment.email === previousEmail) payment.email = updatedEmail;
                });
            }
            await saveDatabase();
            return send(response, 200, { modifiedCount: 1, user: member });
        }
        if (request.method === "GET" && path === "/parcels") {
            return send(response, 200, database.parcels);
        }
        if (request.method === "POST" && path === "/parcels/bulk-update") {
            const {
                parcelIds,
                action,
                status,
                paymentStatus,
                deliveryManId,
                assignedDate,
                paymentOption,
            } = await parseBody(request);
            if (
                !Array.isArray(parcelIds) ||
                parcelIds.length === 0 ||
                parcelIds.some((id) => typeof id !== "string" || !id) ||
                new Set(parcelIds).size !== parcelIds.length
            ) {
                return send(response, 400, { message: "Select one or more valid parcels." });
            }

            const selectedIds = new Set(parcelIds);
            const selectedParcels = database.parcels.filter((parcel) =>
                selectedIds.has(parcel._id)
            );
            if (selectedParcels.length !== parcelIds.length) {
                return send(response, 404, { message: "One or more selected parcels were not found." });
            }

            let updates;
            if (action === "status") {
                if (!["pending", "On The Way", "Delivered", "Cancelled"].includes(status)) {
                    return send(response, 400, { message: "Choose a valid parcel status." });
                }
                if (status === "Delivered" && !["paid", "unpaid"].includes(paymentStatus)) {
                    return send(response, 400, {
                        message: "Confirm whether payment was received before marking parcels delivered.",
                    });
                }

                updates = selectedParcels.map((parcel) => {
                    const update = { status };
                    if (status === "Delivered") {
                        update.paymentStatus = paymentStatus;
                    } else if (status === "Cancelled" && parcel.paymentStatus !== "paid") {
                        update.paymentStatus = "not_required";
                    } else if (status !== "Cancelled" && parcel.paymentStatus === "not_required") {
                        update.paymentStatus = "awaiting_payment";
                    }
                    return { parcel, update };
                });
            } else if (action === "assignment") {
                const deliveryPerson = database.users.find(
                    (user) => user._id === deliveryManId && user.role === "DeliveryMen"
                );
                if (!deliveryPerson) {
                    return send(response, 400, { message: "Choose a valid delivery person." });
                }
                const today = localDateString(new Date());
                for (const parcel of selectedParcels) {
                    if (parcel.status === "Delivered" || parcel.status === "Cancelled") {
                        return send(response, 409, {
                            message: "Delivered or cancelled parcels cannot be reassigned.",
                        });
                    }
                    const latestDeliveryDate = getLatestDeliveryDate(parcel.requestedDeliveryDate, today);
                    if (
                        !/^\d{4}-\d{2}-\d{2}$/.test(assignedDate || "") ||
                        assignedDate < today ||
                        (latestDeliveryDate && assignedDate > latestDeliveryDate)
                    ) {
                        return send(response, 400, {
                            message: latestDeliveryDate
                                ? `Choose a delivery date between today and ${latestDeliveryDate}.`
                                : "Choose today or a future date for overdue parcels.",
                        });
                    }
                }
                updates = selectedParcels.map((parcel) => ({
                    parcel,
                    update: { deliveryManId, assignedDate, status: "On The Way" },
                }));
            } else if (action === "payment") {
                const statusOptions = ["paid", "unpaid", "awaiting_payment"];
                const methodOptions = ["cash_on_delivery", "card", "upi", "net_banking"];
                if (![...statusOptions, ...methodOptions].includes(paymentOption)) {
                    return send(response, 400, { message: "Choose a valid payment status or method." });
                }
                if (selectedParcels.some((parcel) =>
                    parcel.status === "Cancelled" &&
                    paymentOption !== "paid" &&
                    parcel.paymentStatus !== "paid"
                )) {
                    return send(response, 409, {
                        message: "Cancelled parcels can only be marked paid.",
                    });
                }

                updates = selectedParcels.map((parcel) => {
                    if (statusOptions.includes(paymentOption)) {
                        return { parcel, update: { paymentStatus: paymentOption } };
                    }
                    return {
                        parcel,
                        update: {
                            paymentMethod: paymentOption,
                            paymentStatus: paymentOption === "cash_on_delivery"
                                ? parcel.paymentStatus === "paid" ? "paid" : "cash_on_delivery"
                                : parcel.paymentStatus === "paid" ? "paid" : "awaiting_payment",
                        },
                    };
                });
            } else {
                return send(response, 400, { message: "Choose a valid bulk action." });
            }

            let modifiedCount = 0;
            for (const { parcel, update } of updates) {
                if (Object.entries(update).some(([key, value]) => parcel[key] !== value)) {
                    modifiedCount += 1;
                }
                Object.assign(parcel, update);
            }
            await saveDatabase();
            return send(response, 200, {
                matchedCount: selectedParcels.length,
                modifiedCount,
            });
        }
        if (request.method === "GET" && path === "/myParcels") {
            return send(response, 200, database.parcels.filter((parcel) => parcel.email === email));
        }
        if (request.method === "GET" && idMatch) {
            const parcel = database.parcels.find((item) => item._id === idMatch[1]);
            return parcel ? send(response, 200, parcel) : send(response, 404, { message: "Parcel not found" });
        }
        if (request.method === "POST" && path === "/parcels") {
            const parcel = await parseBody(request);
            const weight = Number(parcel.parcelWeight);
            if (!Number.isFinite(weight) || weight < 0.1) {
                return send(response, 400, { message: "Parcel weight must be at least 0.1 kg." });
            }
            parcel.parcelWeight = weight;
            parcel.price = calculateParcelPrice(weight);
            parcel.paymentStatus = "awaiting_payment";
            parcel._id = nextParcelId(parcel.bookingDate || localDateString(new Date()), database.parcels);
            database.parcels.unshift(parcel);
            await saveDatabase();
            return send(response, 200, { insertedId: parcel._id });
        }
        if ((request.method === "PATCH" || request.method === "DELETE") && idMatch) {
            const index = database.parcels.findIndex((item) => item._id === idMatch[1]);
            if (index < 0) return send(response, 404, { message: "Parcel not found" });
            if (request.method === "DELETE") {
                database.parcels.splice(index, 1);
                await saveDatabase();
                return send(response, 200, { deletedCount: 1 });
            }
            const updates = await parseBody(request);
            const weight = Number(updates.parcelWeight ?? database.parcels[index].parcelWeight);
            if (!Number.isFinite(weight) || weight < 0.1) {
                return send(response, 400, { message: "Parcel weight must be at least 0.1 kg." });
            }
            if (
                updates.status === "Cancelled" &&
                database.parcels[index].paymentStatus !== "paid"
            ) {
                updates.paymentStatus = "not_required";
            } else if (
                updates.status &&
                updates.status !== "Cancelled" &&
                database.parcels[index].status === "Cancelled" &&
                database.parcels[index].paymentStatus === "not_required" &&
                updates.paymentStatus === undefined
            ) {
                updates.paymentStatus = "awaiting_payment";
            }
            updates.parcelWeight = weight;
            updates.price = calculateParcelPrice(weight);
            Object.assign(database.parcels[index], updates);
            await saveDatabase();
            return send(response, 200, { modifiedCount: 1 });
        }
        const checkoutMatch = path.match(/^\/parcels\/([^/]+)\/checkout$/);
        if (request.method === "POST" && checkoutMatch) {
            const parcel = database.parcels.find((item) => item._id === checkoutMatch[1]);
            if (!parcel) return send(response, 404, { message: "Parcel not found." });
            if (parcel.status === "Cancelled") {
                return send(response, 409, { message: "Payment is not required for a cancelled parcel." });
            }
            if (parcel.paymentStatus === "paid" || parcel.paymentStatus === "cash_on_delivery") {
                return send(response, 409, { message: "This parcel already has a payment choice." });
            }

            const { method } = await parseBody(request);
            if (method === "cash_on_delivery") {
                parcel.paymentMethod = method;
                parcel.paymentStatus = method;
                await saveDatabase();
                return send(response, 200, {
                    parcelId: parcel._id,
                    paymentMethod: method,
                    paymentStatus: parcel.paymentStatus,
                });
            }
            if (!["upi", "card", "net_banking"].includes(method)) {
                return send(response, 400, { message: "Choose a supported payment method." });
            }

            const payment = {
                _id: `demo-payment-${Date.now()}`,
                email: parcel.email,
                parcelId: parcel._id,
                price: parcel.price,
                method,
                transactionId: `demo_${Date.now()}`,
                date: new Date().toISOString(),
                status: "paid",
            };
            parcel.paymentMethod = method;
            parcel.paymentStatus = "paid";
            database.payments.unshift(payment);
            await saveDatabase();
            return send(response, 200, {
                parcelId: parcel._id,
                paymentMethod: method,
                paymentStatus: parcel.paymentStatus,
                transactionId: payment.transactionId,
            });
        }
        if (request.method === "GET" && path === "/deliveryMenStat") {
            return send(response, 200, deliveryStats());
        }
        if (request.method === "GET" && path === "/adminDashboardStats") {
            return send(response, 200, adminDashboardStats());
        }
        if (request.method === "GET" && path === "/topDeliveryMen") {
            return send(response, 200, deliveryStats().sort((a, b) => b.averageReview - a.averageReview).slice(0, 6));
        }
        if (request.method === "GET" && path === "/chartData") {
            const dates = Array.from({ length: 14 }, (_, index) => pastDate(13 - index));
            const countsByDate = new Map(dates.map((date) => [date, { bookingCount: 0, deliveryCount: 0 }]));
            for (const parcel of database.parcels) {
                const counts = countsByDate.get(parcel.bookingDate);
                if (!counts) continue;
                counts.bookingCount += 1;
                if (parcel.status === "Delivered") counts.deliveryCount += 1;
            }
            return send(response, 200, dates.map((date) => ({
                date,
                ...countsByDate.get(date),
            })));
        }
        if (request.method === "GET" && path === "/allParcels") {
            const startDate = url.searchParams.get("startDate");
            const endDate = url.searchParams.get("endDate");
            const filtered = database.parcels.filter((parcel) =>
                (!startDate || parcel.bookingDate >= startDate) &&
                (!endDate || parcel.bookingDate <= endDate)
            );
            return send(response, 200, filtered);
        }
        if (request.method === "POST" && path === "/deliveryAssign") {
            const { parcelId, deliveryManId, assignedDate, status } = await parseBody(request);
            const parcel = database.parcels.find((item) => item._id === parcelId);
            if (!parcel) return send(response, 404, { message: "Parcel not found" });
            const deliveryPerson = database.users.find(
                (user) => user._id === deliveryManId && user.role === "DeliveryMen"
            );
            if (!deliveryPerson) {
                return send(response, 400, { message: "Choose a valid delivery person." });
            }
            const today = localDateString(new Date());
            const latestDeliveryDate = getLatestDeliveryDate(parcel.requestedDeliveryDate, today);
            if (
                !/^\d{4}-\d{2}-\d{2}$/.test(assignedDate || "") ||
                assignedDate < today ||
                (latestDeliveryDate && assignedDate > latestDeliveryDate)
            ) {
                return send(response, 400, {
                    message: latestDeliveryDate
                        ? `Choose a delivery date between today and ${latestDeliveryDate}.`
                        : "Choose today or a future date for this overdue parcel.",
                });
            }
            Object.assign(parcel, { deliveryManId, assignedDate, status });
            await saveDatabase();
            return send(response, 200, { modifiedCount: 1 });
        }
        if (request.method === "GET" && path === "/myDeliveryList") {
            const driver = database.users.find((user) => user.email === email);
            return send(response, 200, database.parcels.filter((parcel) =>
                parcel.deliveryManId === driver?._id
            ));
        }
        if (request.method === "PATCH" && path === "/parcelStatus") {
            const { parcelId, status, paymentStatus } = await parseBody(request);
            const parcel = database.parcels.find((item) => item._id === parcelId);
            if (!parcel) return send(response, 404, { message: "Parcel not found" });
            if (
                paymentStatus !== undefined &&
                !["paid", "unpaid"].includes(paymentStatus)
            ) {
                return send(response, 400, { message: "Choose a valid payment status." });
            }
            if (status === "Delivered" && !["paid", "unpaid"].includes(paymentStatus)) {
                return send(response, 400, {
                    message: "Confirm whether payment was received before marking the parcel delivered.",
                });
            }
            parcel.status = status;
            if (status === "Cancelled" && parcel.paymentStatus !== "paid") {
                parcel.paymentStatus = "not_required";
            } else if (paymentStatus !== undefined) {
                parcel.paymentStatus = paymentStatus;
            } else if (status !== "Cancelled" && parcel.paymentStatus === "not_required") {
                parcel.paymentStatus = "awaiting_payment";
            }
            await saveDatabase();
            return send(response, 200, { modifiedCount: 1 });
        }
        if (request.method === "GET" && path === "/feedback") {
            const driver = database.users.find((user) => user.email === email);
            return send(response, 200, database.feedback.filter(
                (review) => review.deliveryMenId === driver?._id
            ));
        }
        if (request.method === "POST" && path === "/feedback") {
            const review = await parseBody(request);
            const driver = database.users.find(
                (user) => user._id === review.deliveryMenId || user.email === review.deliveryMenId
            );
            review._id = `demo-review-${Date.now()}`;
            if (driver) review.deliveryMenId = driver._id;
            database.feedback.unshift(review);
            await saveDatabase();
            return send(response, 200, { insertedId: review._id });
        }
        if (request.method === "GET" && path.startsWith("/payments/")) {
            const paymentEmail = path.slice("/payments/".length);
            return send(response, 200, database.payments.filter((payment) => payment.email === paymentEmail));
        }
        if (request.method === "POST" && path === "/payments") {
            const payment = await parseBody(request);
            payment._id = `demo-payment-${Date.now()}`;
            database.payments.unshift(payment);
            await saveDatabase();
            return send(response, 200, { paymentResult: { insertedId: payment._id } });
        }
        if (request.method === "POST" && path === "/create-payment-intent") {
            const { price } = await parseBody(request);
            return send(response, 200, { clientSecret: `demo-payment-${price}-secret` });
        }
        return send(response, 404, { message: `No demo API route for ${request.method} ${path}` });
    } catch (error) {
        console.error("Demo API request failed:", error);
        return send(response, 500, { message: error.message || "Demo API request failed" });
    }
});

server.listen(port, "127.0.0.1", () => {
    console.log(`ParcelTrackr demo API ready at http://localhost:${port}`);
    console.log(`Seeded database: ${databasePath}`);
});
