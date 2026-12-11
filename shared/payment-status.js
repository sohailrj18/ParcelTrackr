export const getPaymentStatusLabel = (parcel) => {
    if (parcel.status === "Cancelled") {
        return parcel.paymentStatus === "paid"
            ? "Paid (order cancelled)"
            : "Not required (order cancelled)";
    }
    if (parcel.paymentStatus === "paid") {
        return parcel.paymentMethod === "cash_on_delivery"
            ? "Paid (cash on delivery)"
            : "Paid";
    }
    if (parcel.paymentStatus === "not_required") {
        return "Not required";
    }
    if (parcel.paymentStatus === "unpaid") {
        return parcel.paymentMethod === "cash_on_delivery"
            ? "Unpaid (cash on delivery)"
            : "Unpaid";
    }
    if (
        parcel.paymentStatus === "cash_on_delivery" ||
        parcel.paymentMethod === "cash_on_delivery"
    ) {
        return "Cash on delivery - due";
    }
    return "Awaiting payment";
};
