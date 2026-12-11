import { useQuery } from "@tanstack/react-query";
import useAuth from "../../../../hooks/useAuth";
import useAxiosSecure from "../../../../hooks/useAxiosSecure";
import Confetti from 'react-confetti'
import { useWindowSize } from "react-use";
import { Helmet } from "react-helmet-async";

const PaymentHistory = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
  const { width, height } = useWindowSize()
    const { data: payments = [] } = useQuery({
        queryKey: ['payments', user.email],
        queryFn: async () => {
            const res = await axiosSecure.get(`/payments/${user.email}`)
            return res.data;
        }
    })
    const { data: parcels = [] } = useQuery({
        queryKey: ['myParcels', user.email],
        queryFn: async () => {
            const res = await axiosSecure.get(`/myParcels?email=${encodeURIComponent(user.email)}`);
            return res.data;
        }
    });
    const cancelledOrders = parcels.filter((parcel) =>
        parcel.status === "Cancelled" && parcel.paymentStatus !== "paid"
    );
    const historyRows = [
        ...payments,
        ...cancelledOrders.map((parcel) => ({
            _id: `cancelled-${parcel._id}`,
            parcelId: parcel._id,
            price: null,
            transactionId: "—",
            method: "—",
            status: "Not required (order cancelled)",
            date: parcel.bookingDate,
        })),
    ];

    return (
        <div>

          <Helmet>
						 <title>Dashboard || Payment hostory</title>
					 </Helmet>
                    {<Confetti width={width} height={height} />}
            <h2 className="text3-xl">Payment History: {historyRows.length}</h2>
            <div className="overflow-x-auto">
                <table className="table table-zebra min-w-[700px]">
                    {/* head */}
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Parcel ID</th>
                            <th>Amount</th>
                            <th>Transaction Id</th>
                            <th>Method</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {historyRows.map((payment, index) => <tr key={payment._id}>
                            <th>{index + 1}</th>
                            <td>{payment.parcelId || "—"}</td>
                            <td>{payment.price == null ? "—" : `$${Number(payment.price).toFixed(2)}`}</td>
                            <td>{payment.transactionId}</td>
                            <td>{payment.method || "Card"}</td>
                            <td>{payment.status}</td>
                        </tr>)}
                        
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default PaymentHistory;