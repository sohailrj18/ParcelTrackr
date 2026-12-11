import { useState } from "react";
import { useLoaderData, useNavigate } from "react-router-dom";
import useAxiosSecure from "../../../../hooks/useAxiosSecure";

const paymentMethods = [
    { id: "upi", label: "UPI", description: "Pay using a UPI app" },
    { id: "card", label: "Credit / Debit Card", description: "Pay with a bank card" },
    { id: "net_banking", label: "Net Banking", description: "Pay through your bank" },
];

const DemoCheckoutForm = () => {
    const parcel = useLoaderData();
    const axiosSecure = useAxiosSecure();
    const navigate = useNavigate();
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState("");
    const [paymentChoice, setPaymentChoice] = useState("");
    const [paymentMethod, setPaymentMethod] = useState("");
    const [confirmation, setConfirmation] = useState(() => (
        ["paid", "cash_on_delivery"].includes(parcel.paymentStatus)
            ? { paymentMethod: parcel.paymentMethod, paymentStatus: parcel.paymentStatus }
            : null
    ));

    const completeCheckout = async (method) => {
        setIsSaving(true);
        setError("");
        try {
            const response = await axiosSecure.post(`/parcels/${parcel._id}/checkout`, { method });
            setConfirmation(response.data);
        } catch (requestError) {
            console.error("Could not complete demo checkout:", requestError);
            setError(requestError.response?.data?.message || "Checkout could not be completed. Check that the demo API is running.");
        } finally {
            setIsSaving(false);
        }
    };

    if (confirmation) {
        const isCashOnDelivery = confirmation.paymentMethod === "cash_on_delivery";
        return (
            <section className="max-w-xl rounded-lg border p-6 shadow" role="status">
                <h3 className="mb-3 text-2xl font-semibold text-green-700">Parcel booked successfully</h3>
                <p>Parcel ID: <strong>{parcel._id}</strong></p>
                <p>Amount: <strong>${Number(parcel.price).toFixed(2)}</strong></p>
                <p>
                    Payment: <strong>{isCashOnDelivery ? "Cash on delivery" : `Paid with ${paymentMethods.find((item) => item.id === confirmation.paymentMethod)?.label}`}</strong>
                </p>
                <button
                    type="button"
                    className="btn btn-primary mt-5"
                    onClick={() => navigate(isCashOnDelivery ? "/dashboard/myParcel" : "/dashboard/paymenthistory")}
                >
                    {isCashOnDelivery ? "View my parcels" : "View payment history"}
                </button>
            </section>
        );
    }

    return (
        <section className="max-w-2xl rounded-lg border p-6 shadow">
            <h3 className="text-xl font-semibold">Choose how to pay</h3>
            <p className="my-3">Parcel {parcel._id} · Total: <strong>${Number(parcel.price).toFixed(2)}</strong></p>
            <p className="mb-4 text-sm text-gray-600">
                Demo checkout only. No real payment details or money are collected.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
                <button
                    type="button"
                    className={`rounded-lg border p-4 text-left ${paymentChoice === "pay_now" ? "border-primary" : ""}`}
                    onClick={() => setPaymentChoice("pay_now")}
                    disabled={isSaving}
                >
                    <strong>Pay now</strong>
                    <span className="mt-1 block text-sm">UPI, card, or net banking</span>
                </button>
                <button
                    type="button"
                    className="rounded-lg border p-4 text-left"
                    onClick={() => completeCheckout("cash_on_delivery")}
                    disabled={isSaving}
                >
                    <strong>Cash on delivery</strong>
                    <span className="mt-1 block text-sm">Pay when the parcel arrives</span>
                </button>
            </div>
            {paymentChoice === "pay_now" && <div className="mt-5">
                <h4 className="mb-2 font-semibold">Select a demo payment method</h4>
                <div className="grid gap-2 sm:grid-cols-3">
                    {paymentMethods.map((method) => (
                        <button
                            key={method.id}
                            type="button"
                            aria-pressed={paymentMethod === method.id}
                            className={`rounded-lg border p-3 text-left ${paymentMethod === method.id ? "border-primary bg-primary/10" : ""}`}
                            onClick={() => setPaymentMethod(method.id)}
                            disabled={isSaving}
                        >
                            <strong className="block">{method.label}</strong>
                            <span className="text-xs">{method.description}</span>
                        </button>
                    ))}
                </div>
                <button
                    type="button"
                    className="btn btn-primary mt-4"
                    onClick={() => completeCheckout(paymentMethod)}
                    disabled={isSaving || !paymentMethod}
                >
                    {isSaving ? "Completing..." : `Pay $${Number(parcel.price).toFixed(2)} now`}
                </button>
            </div>}
            {error && <p className="mt-3 text-red-600" role="alert">{error}</p>}
        </section>
    );
};

export default DemoCheckoutForm;
