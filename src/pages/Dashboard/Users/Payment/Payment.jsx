import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import CheckOutForm from "./CheckOutForm";
import { Helmet } from "react-helmet-async";
import DemoCheckoutForm from "./DemoCheckoutForm";
import { demoMode } from "../../../../Firebase/firebase.config";
import { useState } from "react";
import { useLoaderData, useNavigate } from "react-router-dom";
import useAxiosSecure from "../../../../hooks/useAxiosSecure";


const stripePromise = demoMode ? null : loadStripe(import.meta.env.VITE_Payment_Gateway_PK);
const Payment = () => {
    const parcel = useLoaderData();
    const axiosSecure = useAxiosSecure();
    const navigate = useNavigate();
    const [paymentChoice, setPaymentChoice] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState("");
    const [confirmed, setConfirmed] = useState(false);

    const chooseCashOnDelivery = async () => {
        setIsSaving(true);
        setError("");
        try {
            await axiosSecure.patch(`/parcels/${parcel._id}`, {
                paymentMethod: "cash_on_delivery",
                paymentStatus: "cash_on_delivery",
            });
            setConfirmed(true);
        } catch (requestError) {
            console.error("Could not save cash-on-delivery choice:", requestError);
            setError(requestError.response?.data?.message || "Could not save your payment choice.");
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div>
            <Helmet>
						 <title>Dashboard || Payment</title>
					 </Helmet>
            <h2 className="text-2xl mb-4">Complete Your Parcel Booking</h2>
            <div>
                {demoMode ? (
                    <DemoCheckoutForm />
                ) : (
                    confirmed ? (
                        <section className="max-w-xl rounded-lg border p-6 shadow" role="status">
                            <h3 className="mb-3 text-2xl font-semibold text-green-700">Parcel booked successfully</h3>
                            <p>Parcel ID: <strong>{parcel._id}</strong></p>
                            <p>Payment: <strong>Cash on delivery</strong></p>
                            <button className="btn btn-primary mt-5" onClick={() => navigate("/dashboard/myParcel")}>
                                View my parcels
                            </button>
                        </section>
                    ) : (
                        <>
                            <p className="mb-4">Parcel {parcel._id} · Total: <strong>${Number(parcel.price).toFixed(2)}</strong></p>
                            <div className="mb-5 flex flex-wrap gap-3">
                                <button
                                    type="button"
                                    className={`btn ${paymentChoice === "pay_now" ? "btn-primary" : "btn-outline"}`}
                                    onClick={() => setPaymentChoice("pay_now")}
                                >
                                    Pay now
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-outline"
                                    onClick={chooseCashOnDelivery}
                                    disabled={isSaving}
                                >
                                    {isSaving ? "Saving..." : "Cash on delivery"}
                                </button>
                            </div>
                            {paymentChoice === "pay_now" && (
                                <>
                                    <p className="mb-4 text-sm text-gray-600">
                                        Card payments are securely processed by Stripe. UPI and net banking must be enabled in your Stripe account before they can be offered.
                                    </p>
                                    <Elements stripe={stripePromise}>
                                        <CheckOutForm></CheckOutForm>
                                    </Elements>
                                </>
                            )}
                            {error && <p className="mt-3 text-red-600" role="alert">{error}</p>}
                        </>
                    )
                )}
            </div>
        </div>
    );
};

export default Payment;