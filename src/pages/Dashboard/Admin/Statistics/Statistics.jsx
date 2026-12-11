import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import ReactApexChart from "react-apexcharts";
import useAxiosSecure from "../../../../hooks/useAxiosSecure";
import { demoMode } from "../../../../Firebase/firebase.config";
import { Helmet } from "react-helmet-async";
import {
    FaBan,
    FaBoxOpen,
    FaBoxes,
    FaCalendarCheck,
    FaChartLine,
    FaStar,
    FaTruck,
    FaUserPlus,
    FaUsers,
} from "react-icons/fa";

const localDateString = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

const Statistics = () => {
    const axiosSecure = useAxiosSecure();
    const {
        data: demoDashboardData,
        isLoading: demoDashboardLoading,
        error: demoDashboardError,
    } = useQuery({
        queryKey: ["adminDashboardStats"],
        enabled: demoMode,
        queryFn: async () => (await axiosSecure.get("/adminDashboardStats")).data,
    });
    const { data: parcels = [], isLoading: parcelsLoading, error: parcelsError } = useQuery({
        queryKey: ["parcels"],
        enabled: !demoMode,
        queryFn: async () => (await axiosSecure.get("/parcels")).data,
    });
    const { data: users = [], isLoading: usersLoading, error: usersError } = useQuery({
        queryKey: ["users"],
        enabled: !demoMode,
        queryFn: async () => (await axiosSecure.get("/users")).data,
    });
    const {
        data: deliveryStats = [],
        isLoading: deliveryStatsLoading,
        error: deliveryStatsError,
    } = useQuery({
        queryKey: ["deliveryMenStats"],
        enabled: !demoMode,
        queryFn: async () => (await axiosSecure.get("/deliveryMenStat")).data,
    });

    const calculatedSummary = useMemo(() => {
        const totalParcels = parcels.length;
        const delivered = parcels.filter((parcel) => parcel.status === "Delivered").length;
        const cancelled = parcels.filter((parcel) => parcel.status === "Cancelled").length;
        const active = parcels.filter((parcel) =>
            parcel.status === "pending" || parcel.status === "On The Way"
        ).length;
        const unassignedParcels = parcels.filter((parcel) =>
            !parcel.deliveryManId &&
            parcel.status !== "Delivered" &&
            parcel.status !== "Cancelled"
        ).length;
        const customerCount = users.filter((user) => user.role === "User").length;
        const deliveryPeopleCount = users.filter((user) => user.role === "DeliveryMen").length;
        const ratings = deliveryStats
            .map((deliveryPerson) => Number(deliveryPerson.averageReview ?? deliveryPerson.averageRating))
            .filter(Number.isFinite);
        const averageRating = ratings.length
            ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
            : null;
        const eligibleParcels = totalParcels - cancelled;
        const deliverySuccessRate = eligibleParcels
            ? (delivered / eligibleParcels) * 100
            : 0;
        const averageParcelPrice = totalParcels
            ? parcels.reduce((sum, parcel) => sum + (Number(parcel.price) || 0), 0) / totalParcels
            : 0;

        return {
            totalParcels,
            delivered,
            cancelled,
            active,
            unassignedParcels,
            customerCount,
            deliveryPeopleCount,
            averageRating,
            deliverySuccessRate,
            averageParcelPrice,
        };
    }, [parcels, users, deliveryStats]);

    const calculatedChartData = useMemo(() => {
        const countsByDate = new Map();
        const countsByWeekday = new Map();

        parcels.forEach((parcel) => {
            if (!parcel.bookingDate) return;
            const dateCounts = countsByDate.get(parcel.bookingDate) || {
                bookings: 0,
                deliveries: 0,
            };
            dateCounts.bookings += 1;
            if (parcel.status === "Delivered") dateCounts.deliveries += 1;
            countsByDate.set(parcel.bookingDate, dateCounts);

            const weekday = new Date(`${parcel.bookingDate}T12:00:00`).getDay();
            countsByWeekday.set(weekday, (countsByWeekday.get(weekday) || 0) + 1);
        });

        const dates = Array.from({ length: 14 }, (_, index) => {
            const date = new Date();
            date.setDate(date.getDate() - (13 - index));
            return localDateString(date);
        });
        const bookingTrends = dates.map((date) => countsByDate.get(date)?.bookings || 0);
        const deliveryTrends = dates.map((date) => countsByDate.get(date)?.deliveries || 0);
        const busiestWeekday = [...countsByWeekday.entries()]
            .sort((first, second) => second[1] - first[1])[0]?.[0];
        const mostPopularDay = busiestWeekday === undefined
            ? "No bookings yet"
            : new Date(2026, 0, 4 + busiestWeekday).toLocaleDateString(
                undefined,
                { weekday: "long" }
            );

        return { dates, bookingTrends, deliveryTrends, mostPopularDay };
    }, [parcels]);

    const summary = demoDashboardData?.summary ?? calculatedSummary;
    const chartData = demoDashboardData?.chartData ?? calculatedChartData;
    const isLoading = demoMode
        ? demoDashboardLoading
        : parcelsLoading || usersLoading || deliveryStatsLoading;
    const error = demoMode
        ? demoDashboardError
        : parcelsError || usersError || deliveryStatsError;

    const barChartOptions = {
        chart: { type: "bar", toolbar: { show: false }, fontFamily: "Inter, sans-serif" },
        xaxis: {
            categories: chartData.dates.map((date) => date.slice(5)),
            title: { text: "Booking date (last 14 days)" },
            labels: { style: { colors: "#6b7280", fontSize: "12px" } },
        },
        yaxis: {
            title: { text: "Parcel count" },
            labels: { style: { colors: "#6b7280", fontSize: "12px" } },
            min: 0,
        },
        colors: ["#3b82f6"],
        plotOptions: { bar: { borderRadius: 6, columnWidth: "70%" } },
        dataLabels: { enabled: false },
        grid: { borderColor: "#e5e7eb", strokeDashArray: 4 },
    };

    const lineChartOptions = {
        ...barChartOptions,
        chart: { type: "line", toolbar: { show: false }, fontFamily: "Inter, sans-serif" },
        colors: ["#10b981"],
        stroke: { width: 3, curve: "smooth" },
        markers: { size: 4 },
    };

    const summaryCards = [
        {
            icon: <FaBoxes className="text-green-500" size={24} />,
            title: "Total Parcels",
            value: summary.totalParcels,
            change: "All bookings",
            color: "bg-green-50",
            to: "/dashboard/allParcel",
        },
        {
            icon: <FaBoxOpen className="text-blue-500" size={24} />,
            title: "Delivered",
            value: summary.delivered,
            change: "Successfully delivered",
            color: "bg-blue-50",
            to: "/dashboard/allParcel?status=Delivered",
        },
        {
            icon: <FaCalendarCheck className="text-yellow-500" size={24} />,
            title: "Active Parcels",
            value: summary.active,
            change: "Pending or on the way",
            color: "bg-yellow-50",
            to: "/dashboard/allParcel?status=Active",
        },
        {
            icon: <FaUserPlus className="text-rose-500" size={24} />,
            title: "Unassigned Parcels",
            value: summary.unassignedParcels,
            change: "Awaiting a delivery person",
            color: "bg-rose-50",
            to: "/dashboard/allParcel?unassigned=true",
        },
        {
            icon: <FaBan className="text-red-500" size={24} />,
            title: "Cancelled",
            value: summary.cancelled,
            change: "Cancelled bookings",
            color: "bg-red-50",
            to: "/dashboard/allParcel?status=Cancelled",
        },
        {
            icon: <FaUsers className="text-indigo-500" size={24} />,
            title: "Customers",
            value: summary.customerCount,
            change: "Registered users",
            color: "bg-indigo-50",
            to: "/dashboard/allUser#users",
        },
        {
            icon: <FaTruck className="text-cyan-600" size={24} />,
            title: "Delivery People",
            value: summary.deliveryPeopleCount,
            change: "Registered delivery staff",
            color: "bg-cyan-50",
            to: "/dashboard/allDeliveryMen",
        },
        {
            icon: <FaStar className="text-purple-500" size={24} />,
            title: "Average Rating",
            value: summary.averageRating,
            change: "Across delivery people",
            color: "bg-purple-50",
            isRating: true,
            to: "/dashboard/allDeliveryMen",
        },
        {
            icon: <FaBoxOpen className="text-orange-500" size={24} />,
            title: "Average Parcel Cost",
            value: summary.averageParcelPrice,
            change: "Across all bookings",
            color: "bg-orange-50",
            isCurrency: true,
            to: "/dashboard/allParcel?view=costs",
        },
    ];

    return (
        <>
            <Helmet>
                <title>Dashboard | Statistics</title>
            </Helmet>
            <div className="min-w-0 space-y-6 p-3 sm:p-4 md:p-6">
                <header className="relative isolate overflow-hidden rounded-2xl bg-gradient-to-r from-slate-950 via-blue-950 to-indigo-950 p-6 text-white shadow-xl sm:p-8">
                    <div className="absolute -right-10 -top-20 -z-10 h-64 w-64 rounded-full bg-blue-400/20 blur-3xl" aria-hidden="true" />
                    <div className="absolute -bottom-24 right-1/4 -z-10 h-48 w-48 rounded-full bg-indigo-400/20 blur-3xl" aria-hidden="true" />
                    <div className="flex flex-wrap items-end justify-between gap-6">
                        <div className="max-w-2xl">
                            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-200/20 bg-white/10 px-3 py-1.5 text-sm font-medium text-blue-100">
                                <FaChartLine aria-hidden="true" />
                                Admin overview
                            </div>
                            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Operations at a glance</h1>
                            <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100 sm:text-base">
                                Track parcel activity, delivery performance, and your team from one place.
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-3">
                            <div className="min-w-32 rounded-xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
                                <span className="block text-xs font-medium uppercase tracking-wide text-blue-100">Total parcels</span>
                                <span className="mt-1 block text-2xl font-bold">{summary.totalParcels.toLocaleString()}</span>
                            </div>
                            <div className="min-w-32 rounded-xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
                                <span className="block text-xs font-medium uppercase tracking-wide text-blue-100">On the move</span>
                                <span className="mt-1 block text-2xl font-bold">{summary.active.toLocaleString()}</span>
                            </div>
                        </div>
                    </div>
                </header>
                {error && (
                    <p className="rounded-lg bg-red-50 p-4 text-red-700" role="alert">
                        Could not load statistics: {error.message}
                    </p>
                )}
                {isLoading && <p className="text-gray-600">Loading dashboard statistics...</p>}

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
                    {summaryCards.map(({ icon, title, value, change, color, isRating, isCurrency, to }) => (
                        <Link
                            key={title}
                            to={to}
                            className={`${color} rounded-xl border border-gray-100 p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800`}
                            aria-label={`View details for ${title}`}
                        >
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="text-sm font-medium text-gray-500">{title}</p>
                                    <p className="mt-1 text-2xl font-bold">
                                        {isRating
                                            ? (value === null
                                                ? "N/A"
                                                : <>{value.toFixed(1)} <span className="text-yellow-500">★</span></>)
                                            : isCurrency
                                                ? `$${value.toFixed(2)}`
                                                : value.toLocaleString()}
                                    </p>
                                    <p className="mt-2 text-xs text-gray-500">{change}</p>
                                </div>
                                <div className="rounded-lg bg-white bg-opacity-50 p-3">{icon}</div>
                            </div>
                        </Link>
                    ))}
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <div className="min-w-0 overflow-hidden rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6 dark:bg-gray-800">
                        <h3 className="mb-4 text-lg font-semibold text-gray-800">Booking Trends</h3>
                        <ReactApexChart
                            options={barChartOptions}
                            series={[{ name: "Parcels booked", data: chartData.bookingTrends }]}
                            type="bar"
                            height={320}
                        />
                    </div>
                    <div className="min-w-0 overflow-hidden rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6 dark:bg-gray-800">
                        <h3 className="mb-4 text-lg font-semibold text-gray-800">Delivered Parcels</h3>
                        <ReactApexChart
                            options={lineChartOptions}
                            series={[{ name: "Parcels delivered", data: chartData.deliveryTrends }]}
                            type="line"
                            height={320}
                        />
                    </div>
                </div>

                <div className="min-w-0 rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6 dark:bg-gray-800">
                    <h3 className="mb-4 text-lg font-semibold text-gray-800">Parcel Overview</h3>
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                        {[
                            { title: "Busiest Booking Day", value: chartData.mostPopularDay },
                            { title: "Average Parcel Cost", value: `$${summary.averageParcelPrice.toFixed(2)}` },
                            { title: "Delivery Success Rate", value: `${summary.deliverySuccessRate.toFixed(1)}%` },
                        ].map(({ title, value }) => (
                            <div key={title} className="rounded-lg bg-gray-50 p-4 dark:bg-gray-600">
                                <h4 className="text-sm font-medium text-gray-500">{title}</h4>
                                <p className="mt-1 text-xl font-semibold">{value}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </>
    );
};

export default Statistics;
