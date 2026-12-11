const demoUsers = [
    {
        _id: "demo-admin",
        name: "Demo Administrator",
        email: "admin@demo.parceltrackr.test",
        role: "Admin",
        image: "https://i.pravatar.cc/160?img=12",
        phoneNumber: "206-555-0100",
    },
    {
        _id: "demo-customer",
        name: "Demo Customer",
        email: "customer@demo.parceltrackr.test",
        role: "User",
        image: "https://i.pravatar.cc/160?img=32",
        phoneNumber: "206-555-0101",
    },
    {
        _id: "demo-driver",
        name: "Demo Driver",
        email: "driver@demo.parceltrackr.test",
        role: "DeliveryMen",
        image: "https://i.pravatar.cc/160?img=59",
        phoneNumber: "206-555-0102",
    },
];

const today = new Date();
const dateAgo = (days) => {
    const date = new Date(today);
    date.setDate(date.getDate() - days);
    return date.toISOString().slice(0, 10);
};

const demoParcels = [
    {
        _id: "DD001",
        name: "Demo Customer",
        email: "customer@demo.parceltrackr.test",
        receiverName: "Alex Taylor",
        phoneNumber: "206-555-0101",
        receiverPhoneNumber: "206-555-0201",
        deliveryAddress: "12 Lakeview Road, Seattle, WA",
        parcelType: "Documents",
        parcelWeight: 1.2,
        price: 60,
        bookingDate: dateAgo(2),
        requestedDeliveryDate: dateAgo(-1),
        assignedDate: dateAgo(-1),
        deliveryManId: "demo-driver",
        deliveryPersonName: "Demo Driver",
        status: "On The Way",
        paymentStatus: "paid",
        paymentMethod: "card",
    },
    {
        _id: "DD002",
        name: "Demo Customer",
        email: "customer@demo.parceltrackr.test",
        receiverName: "Sam Rivera",
        phoneNumber: "206-555-0101",
        receiverPhoneNumber: "206-555-0202",
        deliveryAddress: "84 Pine Street, Portland, OR",
        parcelType: "Electronics",
        parcelWeight: 2.5,
        price: 125,
        bookingDate: dateAgo(4),
        requestedDeliveryDate: dateAgo(1),
        deliveryManId: "",
        status: "pending",
        paymentStatus: "awaiting_payment",
        paymentMethod: "",
    },
    {
        _id: "DD003",
        name: "Demo Customer",
        email: "customer@demo.parceltrackr.test",
        receiverName: "Jamie Chen",
        phoneNumber: "206-555-0101",
        receiverPhoneNumber: "206-555-0203",
        deliveryAddress: "220 Market Avenue, San Francisco, CA",
        parcelType: "Books",
        parcelWeight: 3,
        price: 150,
        bookingDate: dateAgo(8),
        requestedDeliveryDate: dateAgo(6),
        assignedDate: dateAgo(6),
        deliveryManId: "demo-driver",
        deliveryPersonName: "Demo Driver",
        status: "Delivered",
        paymentStatus: "paid",
        paymentMethod: "cash_on_delivery",
    },
];

const demoFeedback = [
    {
        _id: "demo-review-1",
        user_name: "Demo Customer",
        user_image: "https://i.pravatar.cc/160?img=32",
        rating: 5,
        feedback: "Fast, friendly, and the parcel arrived safely.",
        deliveryMenId: "demo-driver",
        feedbackDate: dateAgo(1),
    },
    {
        _id: "demo-review-2",
        user_name: "Jamie Chen",
        user_image: "https://i.pravatar.cc/160?img=47",
        rating: 4,
        feedback: "Great delivery experience.",
        deliveryMenId: "demo-driver",
        feedbackDate: dateAgo(3),
    },
];

export const demoData = {
    users: demoUsers,
    parcels: demoParcels,
};

export const createDemoAdapter = (config) => {
    const method = (config.method || "get").toLowerCase();
    const url = new URL(config.url || "/", "http://demo.local");
    const path = decodeURIComponent(url.pathname);
    const email = url.searchParams.get("email");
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
        data = demoParcels.filter((parcel) => parcel.deliveryManId === "demo-driver");
    } else if (method === "get" && path === "/deliveryMenStat") {
        data = [{
            ...demoUsers[2],
            parcelCount: 2,
            averageReview: 4.8,
        }];
    } else if (method === "get" && path === "/topDeliveryMen") {
        data = [{ ...demoUsers[2], parcelCount: 2, averageReview: 4.8 }];
    } else if (method === "get" && path === "/adminDashboardStats") {
        const dates = Array.from({ length: 14 }, (_, index) => dateAgo(13 - index));
        data = {
            summary: {
                totalParcels: demoParcels.length,
                delivered: demoParcels.filter((parcel) => parcel.status === "Delivered").length,
                cancelled: demoParcels.filter((parcel) => parcel.status === "Cancelled").length,
                active: demoParcels.filter((parcel) => parcel.status === "pending" || parcel.status === "On The Way").length,
                unassignedParcels: demoParcels.filter((parcel) => !parcel.deliveryManId).length,
                customerCount: 1,
                deliveryPeopleCount: 1,
                averageRating: 4.8,
                deliverySuccessRate: 100,
                averageParcelPrice: demoParcels.reduce((sum, parcel) => sum + parcel.price, 0) / demoParcels.length,
            },
            chartData: {
                dates,
                bookingTrends: dates.map((_, index) => index === 12 ? 2 : index === 10 ? 1 : 0),
                deliveryTrends: dates.map((_, index) => index === 6 ? 1 : 0),
                bookings: [],
                deliveries: [],
            },
        };
    } else if (method === "get" && path === "/chartData") {
        data = [];
    } else if (method === "get" && path === "/feedback") {
        data = demoFeedback;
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
            deliveryMenId: "demo-driver",
        };
        demoFeedback.unshift(newReview);
        data = { insertedId: newReview._id };
    } else if (method === "get" && path.startsWith("/payments/")) {
        data = [];
    } else if (method === "post" && path === "/jwt") {
        data = { token: "demo-token" };
    } else if (method === "post" && path === "/create-payment-intent") {
        data = { clientSecret: "demo-secret" };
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
