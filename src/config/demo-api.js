const DEMO_STORAGE_KEY = "parceltrackr-live-demo-data-v2";
const dateAgo = (days) => {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

let demoUsers = [];
let demoParcels = [];
let demoFeedback = [];
let demoPayments = [];
let demoDataPromise;

const readDemoData = (seedData) => {
    if (typeof localStorage === "undefined") {
        return {
            users: seedData.users,
            parcels: seedData.parcels,
            feedback: seedData.feedback,
            payments: seedData.payments || [],
        };
    }
    try {
        const saved = JSON.parse(localStorage.getItem(DEMO_STORAGE_KEY));
        if (saved?.users && saved?.parcels && saved?.feedback && saved?.payments) return saved;
    } catch (error) {
        console.error("Could not read saved demo data.", error);
    }
    return {
        users: seedData.users,
        parcels: seedData.parcels,
        feedback: seedData.feedback,
        payments: seedData.payments || [],
    };
};

const ensureDemoData = () => {
    if (!demoDataPromise) {
        demoDataPromise = import("../data/demo-seed.json").then(({ default: seedData }) => {
            const savedDemoData = readDemoData(seedData);
            demoUsers = savedDemoData.users;
            demoParcels = savedDemoData.parcels;
            demoFeedback = savedDemoData.feedback;
            demoPayments = savedDemoData.payments;
        });
    }
    return demoDataPromise;
};

const saveDemoData = () => {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify({
        users: demoUsers,
        parcels: demoParcels,
        feedback: demoFeedback,
        payments: demoPayments,
    }));
};

const parseRequestData = (config) => {
    try {
        return typeof config.data === "string" ? JSON.parse(config.data) : (config.data || {});
    } catch (error) {
        console.error("Could not read demo request data.", error);
        return {};
    }
};

export const loadDemoParcel = async (id) => {
    await ensureDemoData();
    return demoParcels.find((parcel) => parcel._id === id) || {};
};

export const createDemoAdapter = async (config) => {
    await ensureDemoData();
    const method = (config.method || "get").toLowerCase();
    const url = new URL(config.url || "/", "http://demo.local");
    const path = decodeURIComponent(url.pathname);
    const email = url.searchParams.get("email");
    const requestData = parseRequestData(config);
    let data = {};

    if (method === "get" && path === "/users") data = demoUsers;
    else if (method === "get" && /^\/users\/admin\//.test(path)) {
        data = { admin: true };
    } else if (method === "get" && /^\/users\/deliveryMen\//.test(path)) {
        data = { deliveryMen: true };
    } else if (method === "get" && (path === "/parcels" || path === "/allParcels")) data = demoParcels;
    else if (method === "get" && /^\/parcels\/[^/]+$/.test(path)) {
        data = demoParcels.find((parcel) => parcel._id === path.split("/").pop()) || {};
    } else if (method === "get" && path === "/myParcels") {
        data = demoParcels.filter((parcel) => !email || parcel.email === email);
    } else if (method === "get" && path === "/myDeliveryList") {
        const driver = demoUsers.find((user) =>
            user.email.toLowerCase() === email?.trim().toLowerCase()
        );
        data = demoParcels.filter((parcel) =>
            parcel.deliveryManId === (driver?._id || "demo-driver")
        );
    } else if (method === "get" && path === "/deliveryMenStat") {
        data = demoUsers
            .filter((user) => user.role === "DeliveryMen")
            .map((user) => {
                const personReviews = demoFeedback.filter((review) => review.deliveryMenId === user._id);
                const averageReview = personReviews.length
                    ? personReviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / personReviews.length
                    : 4.8;
                return {
                    ...user,
                    parcelCount: demoParcels.filter((parcel) =>
                    parcel.deliveryManId === user._id && parcel.status === "Delivered"
                ).length,
                    averageReview,
                };
            });
    } else if (method === "get" && path === "/topDeliveryMen") {
        data = demoUsers
            .filter((user) => user.role === "DeliveryMen")
            .map((user) => {
                const reviews = demoFeedback.filter((review) => review.deliveryMenId === user._id);
                return {
                    ...user,
                    parcelCount: demoParcels.filter((parcel) =>
                        parcel.deliveryManId === user._id && parcel.status === "Delivered"
                    ).length,
                    averageReview: reviews.length
                        ? reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviews.length
                        : 4.8,
                };
            })
            .sort((first, second) => second.averageReview - first.averageReview)
            .slice(0, 6);
    } else if (method === "get" && path === "/adminDashboardStats") {
        const dates = Array.from({ length: 14 }, (_, index) => dateAgo(13 - index));
        const bookingsByDate = dates.map((date) =>
            demoParcels.filter((parcel) => parcel.bookingDate === date).length
        );
        const deliveriesByDate = dates.map((date) =>
            demoParcels.filter((parcel) =>
                parcel.status === "Delivered" && parcel.bookingDate === date
            ).length
        );
        data = {
            summary: {
                totalParcels: demoParcels.length,
                delivered: demoParcels.filter((parcel) => parcel.status === "Delivered").length,
                cancelled: demoParcels.filter((parcel) => parcel.status === "Cancelled").length,
                active: demoParcels.filter((parcel) => parcel.status === "pending" || parcel.status === "On The Way").length,
                unassignedParcels: demoParcels.filter((parcel) => !parcel.deliveryManId).length,
                customerCount: demoUsers.filter((user) => user.role === "User").length,
                deliveryPeopleCount: demoUsers.filter((user) => user.role === "DeliveryMen").length,
                averageRating: (() => {
                    const ratings = demoFeedback
                        .map((review) => Number(review.rating))
                        .filter(Number.isFinite);
                    return ratings.length
                        ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
                        : null;
                })(),
                deliverySuccessRate: (() => {
                    const eligible = demoParcels.filter((parcel) => parcel.status !== "Cancelled").length;
                    const delivered = demoParcels.filter((parcel) => parcel.status === "Delivered").length;
                    return eligible ? (delivered / eligible) * 100 : 0;
                })(),
                averageParcelPrice: demoParcels.length
                    ? demoParcels.reduce((sum, parcel) => sum + (Number(parcel.price) || 0), 0) / demoParcels.length
                    : 0,
            },
            chartData: {
                dates,
                bookingTrends: bookingsByDate,
                deliveryTrends: deliveriesByDate,
                bookings: dates.map((date, index) => ({
                    date,
                    count: bookingsByDate[index],
                })),
                deliveries: dates.map((date, index) => ({
                    date,
                    count: deliveriesByDate[index],
                })),
            },
        };
    } else if (method === "get" && path === "/chartData") {
        data = [];
    } else if (method === "get" && path === "/feedback") {
        const driver = demoUsers.find((user) =>
            user.email.toLowerCase() === email?.trim().toLowerCase()
        );
        data = demoFeedback.filter((review) =>
            review.deliveryMenId === (driver?._id || "demo-driver")
        );
    } else if (method === "post" && path === "/feedback") {
        let review = {};
        try {
            review = typeof config.data === "string"
                ? JSON.parse(config.data)
                : (config.data || {});
        } catch (error) {
            console.error("Could not read demo feedback.", error);
        }
        const newReview = {
            ...review,
            _id: `demo-review-${Date.now()}`,
            deliveryMenId: demoUsers.some((user) => user._id === review.deliveryMenId)
                ? review.deliveryMenId
                : "demo-driver",
        };
        demoFeedback.unshift(newReview);
        saveDemoData();
        data = { insertedId: newReview._id };
    } else if (method === "get" && path.startsWith("/payments/")) {
        const paymentEmail = path.slice("/payments/".length);
        data = demoPayments.filter((payment) => payment.email === paymentEmail);
    } else if (method === "post" && path === "/jwt") {
        data = { token: "demo-token" };
    } else if (method === "post" && path === "/create-payment-intent") {
        data = { clientSecret: "demo-secret" };
    } else if (method === "post" && path === "/users") {
        const name = String(requestData.name || "").trim();
        const normalizedEmail = String(requestData.email || "").trim().toLowerCase();
        if (!name || !normalizedEmail) {
            data = { message: "Enter a valid name and email address." };
        } else if (demoUsers.some((user) => user.email.toLowerCase() === normalizedEmail)) {
            data = { message: "An account with this email already exists." };
        } else {
            const role = ["User", "DeliveryMen"].includes(requestData.role)
                ? requestData.role
                : "User";
            const id = role === "DeliveryMen"
                ? `demo-driver-${Date.now()}`
                : `demo-user-${Date.now()}`;
            demoUsers.unshift({
                _id: id,
                name,
                email: normalizedEmail,
                role,
                image: `https://i.pravatar.cc/160?img=${role === "DeliveryMen" ? 59 : 32}`,
                phoneNumber: "",
            });
            saveDemoData();
            data = { insertedId: id };
        }
    } else if (method === "patch" && /^\/users\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split("/").pop());
        const user = demoUsers.find((item) => item._id === id);
        if (!user) {
            data = { modifiedCount: 0 };
        } else {
            const name = String(requestData.name || "").trim();
            const email = String(requestData.email || "").trim().toLowerCase();
            if (name) user.name = name;
            if (email) user.email = email;
            saveDemoData();
            data = { modifiedCount: 1 };
        }
    } else if (method === "patch" && /^\/users\/admin\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split("/").pop());
        const user = demoUsers.find((item) => item._id === id);
        if (user) {
            user.role = user.role === "Admin" ? "User" : "Admin";
            saveDemoData();
            data = { modifiedCount: 1 };
        } else {
            data = { modifiedCount: 0 };
        }
    } else if (method === "delete" && /^\/users\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split("/").pop());
        const index = demoUsers.findIndex((item) => item._id === id);
        if (index < 0) {
            data = { deletedCount: 0 };
        } else {
            const removed = demoUsers[index];
            demoUsers.splice(index, 1);
            let releasedAssignments = 0;
            demoParcels.forEach((parcel) => {
                if (parcel.deliveryManId === removed._id) {
                    parcel.deliveryManId = "";
                    parcel.deliveryPersonName = "";
                    releasedAssignments += 1;
                }
            });
            saveDemoData();
            data = { deletedCount: 1, releasedAssignments };
        }
    } else if (method === "post" && path === "/parcels") {
        const prefix = String(requestData.bookingDate || dateAgo(0)).replaceAll("-", "").slice(-8);
        const parcelId = `DD${prefix}${demoParcels.length + 1}`;
        demoParcels.unshift({
            ...requestData,
            _id: parcelId,
            status: requestData.status || "pending",
            paymentStatus: requestData.paymentStatus || "awaiting_payment",
        });
        saveDemoData();
        data = { insertedId: parcelId };
    } else if (method === "patch" && /^\/parcels\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split("/").pop());
        const parcel = demoParcels.find((item) => item._id === id);
        if (!parcel) {
            data = { modifiedCount: 0 };
        } else {
            Object.assign(parcel, requestData);
            saveDemoData();
            data = { modifiedCount: 1 };
        }
    } else if (method === "delete" && /^\/parcels\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split("/").pop());
        const index = demoParcels.findIndex((item) => item._id === id);
        if (index < 0) {
            data = { deletedCount: 0 };
        } else {
            demoParcels.splice(index, 1);
            saveDemoData();
            data = { deletedCount: 1 };
        }
    } else if (method === "post" && path === "/parcels/bulk-update") {
        const parcelIds = new Set(requestData.parcelIds || []);
        let matchedCount = 0;
        demoParcels.forEach((parcel) => {
            if (!parcelIds.has(parcel._id)) return;
            matchedCount += 1;
            if (requestData.action === "status") {
                parcel.status = requestData.status;
                if (requestData.paymentStatus) parcel.paymentStatus = requestData.paymentStatus;
            } else if (requestData.action === "assignment") {
                parcel.deliveryManId = requestData.deliveryManId;
                parcel.assignedDate = requestData.assignedDate;
                const person = demoUsers.find((user) => user._id === requestData.deliveryManId);
                parcel.deliveryPersonName = person?.name || "";
            } else if (requestData.action === "payment") {
                parcel.paymentMethod = requestData.paymentOption;
                parcel.paymentStatus = requestData.paymentOption;
            }
        });
        saveDemoData();
        data = { matchedCount, modifiedCount: matchedCount };
    } else if (method === "post" && path === "/deliveryAssign") {
        const parcel = demoParcels.find((item) => item._id === requestData.parcelId);
        if (parcel) {
            parcel.deliveryManId = requestData.deliveryManId;
            parcel.assignedDate = requestData.assignedDate;
            parcel.status = requestData.status || parcel.status;
            parcel.deliveryPersonName = demoUsers.find((user) =>
                user._id === requestData.deliveryManId
            )?.name || "";
            saveDemoData();
            data = { modifiedCount: 1 };
        } else {
            data = { modifiedCount: 0 };
        }
    } else if (method === "patch" && path === "/parcelStatus") {
        const parcel = demoParcels.find((item) => item._id === requestData.parcelId);
        if (parcel) {
            parcel.status = requestData.status;
            if (requestData.paymentStatus) parcel.paymentStatus = requestData.paymentStatus;
            saveDemoData();
            data = { modifiedCount: 1 };
        } else {
            data = { modifiedCount: 0 };
        }
    } else if (method === "post" && /^\/parcels\/[^/]+\/checkout$/.test(path)) {
        const id = path.split("/")[2];
        const parcel = demoParcels.find((item) => item._id === id);
        if (parcel) {
            parcel.paymentMethod = requestData.method;
            parcel.paymentStatus = requestData.method;
            saveDemoData();
            data = { parcelId: id, paymentMethod: requestData.method };
        } else {
            data = { message: "Parcel not found." };
        }
    } else if (method === "post" && path === "/payments") {
        const payment = {
            ...requestData,
            _id: `demo-payment-${Date.now()}`,
        };
        demoPayments.unshift(payment);
        saveDemoData();
        data = { paymentResult: { insertedId: payment._id } };
    } else {
        data = { modifiedCount: 1, insertedId: "demo-result" };
    }

    return Promise.resolve({
        data,
        status: 200,
        statusText: "OK",
        headers: {},
        config,
        request: {},
    });
};
