import { FaAmazonPay, FaBox, FaCheck, FaClock, FaEdit, FaMoneyBillWave, FaSearch, FaTrashAlt, FaTruck } from "react-icons/fa";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";
import useAxiosPublic from "../../../../hooks/useAxiosPublic";
import useMyParcels from "../../../../hooks/useMyParcels";
import moment from "moment";
import { useForm } from "react-hook-form";
import { MdOutlineRateReview } from "react-icons/md";
import { useState } from "react";
import useAuth from "../../../../hooks/useAuth";
import { Helmet } from "react-helmet-async";
import useUsers from "../../../../hooks/useUsers";
import { getPaymentStatusLabel } from "../../../../../shared/payment-status.js";


const MyPercel = () => {
    const [myParcels, refetch] = useMyParcels();
    const axiosPublic = useAxiosPublic();
    const { register,handleSubmit } = useForm();
	const [selectedDeliveryMenId, setSelectedDeliveryMenId]=useState('');
	const {user} = useAuth()
	const [users] = useUsers();
	const [filterStatus, setFilterStatus] = useState("All");
	const [paymentFilter, setPaymentFilter] = useState("All");
	const [searchTerm, setSearchTerm] = useState("");


    const handleDelete = (id) => {
		Swal.fire({
			title: "Are you sure?",
			text: "You won't be able to revert this!",
			icon: "warning",
			showCancelButton: true,
			confirmButtonColor: "#3085d6",
			cancelButtonColor: "#d33",
			confirmButtonText: "Yes, delete it!",
		}).then((result) => {
			if (result.isConfirmed) {
				axiosPublic.delete(`/parcels/${id}`).then((res) => {
					if (res.data.deletedCount > 0) {
						refetch();
						Swal.fire({
							title: "Deleted!",
							text: "Your parcel has been deleted.",
							icon: "success",
						});
					}
				});
			}
		});
	};


	const onSubmit = async(data) =>{
		// const date = new Date();
		// const feedbackDate = format(date, 'yyyy-MM-dd');
		const feedbackDate =moment().format("YYYY-MM-DD");
		const feedbackInfo={user_name:data.user_name, user_image:data.user_image,
		rating:parseInt(data.rating),feedback:data.feedback,deliveryMenId:data.deliveryMenId, feedbackDate}
		const result = await axiosPublic.post('/feedback',feedbackInfo);
		// console.log(result)
		if(result.data.insertedId){
			Swal.fire({
				position: "top-right",
				icon: "success",
				title: "Feedback submitted successfully",
				showConfirmButton: false,
				timer: 1500
			  });
			  refetch();
		}
	}
	
	const activeParcels = myParcels.filter(
		(parcel) => parcel.status !== "Delivered" && parcel.status !== "Cancelled"
	);
	const deliveredParcels = myParcels.filter((parcel) => parcel.status === "Delivered");
	const unpaidValue = myParcels
		.filter((parcel) => parcel.status !== "Cancelled" && parcel.paymentStatus !== "paid" && parcel.paymentStatus !== "not_required")
		.reduce((total, parcel) => total + (Number(parcel.price) || 0), 0);
	const parcelStats = [
		{ label: "All parcels", value: myParcels.length, filter: "All", icon: <FaBox />, color: "from-blue-600 to-indigo-700" },
		{ label: "Pending", value: myParcels.filter((parcel) => parcel.status === "pending").length, filter: "pending", icon: <FaClock />, color: "from-amber-400 to-orange-500" },
		{ label: "On the way", value: myParcels.filter((parcel) => parcel.status === "On The Way").length, filter: "On The Way", icon: <FaTruck />, color: "from-sky-500 to-cyan-600" },
		{ label: "Delivered", value: deliveredParcels.length, filter: "Delivered", icon: <FaCheck />, color: "from-emerald-500 to-green-600" },
		{ label: "Cancelled", value: myParcels.filter((parcel) => parcel.status === "Cancelled").length, filter: "Cancelled", icon: <FaBox />, color: "from-slate-500 to-gray-700" },
	];
	const filteredParcels = myParcels.filter((parcel) => {
		const matchesStatus = filterStatus === "All" || parcel.status === filterStatus;
		const paymentStatus = getPaymentStatusLabel(parcel).toLowerCase();
		const matchesPayment = paymentFilter === "All" ||
			(paymentFilter === "Paid" && parcel.paymentStatus === "paid") ||
			(paymentFilter === "Due" && parcel.status !== "Cancelled" && parcel.paymentStatus !== "paid" && parcel.paymentStatus !== "not_required") ||
			(paymentFilter === "Not required" && (parcel.status === "Cancelled" || parcel.paymentStatus === "not_required"));
		const query = searchTerm.trim().toLowerCase();
		const matchesSearch = !query || [
			parcel.parcelType,
			parcel.receiverName,
			parcel._id,
			parcel.status,
			paymentStatus,
		].some((value) => String(value || "").toLowerCase().includes(query));
		return matchesStatus && matchesPayment && matchesSearch;
	});

	const getStatusStyles = (status) => {
		if (status === "Delivered") return "bg-emerald-100 text-emerald-800";
		if (status === "Cancelled") return "bg-gray-100 text-gray-700";
		if (status === "On The Way") return "bg-sky-100 text-sky-800";
		return "bg-amber-100 text-amber-800";
	};

	const renderParcelActions = (item) => (
		<div className="flex flex-wrap gap-2">
			<Link to={`/dashboard/updateParcels/${item._id}`}>
				<button disabled={item.status !== "pending"} className="btn btn-sm bg-blue-600 text-white hover:bg-blue-700" title="Update parcel" aria-label="Update parcel">
					<FaEdit />
				</button>
			</Link>
			<button disabled={item.status !== "pending"} onClick={() => handleDelete(item._id)} className="btn btn-sm bg-red-500 text-white hover:bg-red-600" title="Delete parcel" aria-label="Delete parcel">
				<FaTrashAlt />
			</button>
			<button
				disabled={item.status !== "Delivered"}
				onClick={() => {
					setSelectedDeliveryMenId(item.deliveryManId);
					document.getElementById("my_modal_5").showModal();
				}}
				className={`btn btn-sm ${item.status === "Delivered" ? "bg-green-600 text-white hover:bg-green-700" : "bg-gray-200 text-gray-500"}`}
				title="Review delivery"
				aria-label="Review delivery"
			>
				<MdOutlineRateReview />
			</button>
			{item.status === "Cancelled" ? (
				<span className="self-center text-xs text-gray-500">Payment not required</span>
			) : item.paymentStatus === "paid" ? (
				<span className="badge badge-success self-center">Paid</span>
			) : (
				<Link to={`/dashboard/payments/${item._id}`} className="btn btn-sm bg-indigo-600 text-white hover:bg-indigo-700">
					<FaAmazonPay /> Pay
				</Link>
			)}
		</div>
	);

    return (
        
        <>
          <Helmet>
						 <title>Dashboard || MyParcels</title>
					 </Helmet>
        <div className="min-w-0 space-y-6">
            <section className="overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-900 p-5 text-white shadow-xl sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-5">
                    <div>
                        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-200">Customer dashboard</p>
                        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">My Parcels</h1>
                        <p className="mt-2 max-w-2xl text-sm text-blue-100 sm:text-base">
                            Track each delivery, check who is assigned, and manage parcel payments in one place.
                        </p>
                    </div>
                    <div className="flex gap-3">
                        <div className="rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-center">
                            <p className="text-xs text-blue-100">In progress</p>
                            <p className="text-2xl font-bold">{activeParcels.length}</p>
                        </div>
                        <div className="rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-center">
                            <p className="text-xs text-blue-100">Delivered</p>
                            <p className="text-2xl font-bold">{deliveredParcels.length}</p>
                        </div>
                    </div>
                </div>
            </section>

            <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5" aria-label="Parcel summary">
                {parcelStats.map((stat) => (
                    <button
                        key={stat.label}
                        type="button"
                        onClick={() => setFilterStatus(stat.filter)}
                        aria-pressed={filterStatus === stat.filter}
                        className={`rounded-xl bg-gradient-to-br ${stat.color} p-4 text-left text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 ${
                            filterStatus === stat.filter ? "ring-2 ring-white ring-offset-2 ring-offset-base-200" : ""
                        }`}
                    >
                        <div className="flex items-center justify-between gap-2">
                            <div>
                                <p className="text-xs font-medium text-white/85 sm:text-sm">{stat.label}</p>
                                <p className="mt-1 text-2xl font-bold sm:text-3xl">{stat.value}</p>
                            </div>
                            <span className="rounded-lg bg-white/20 p-2 text-lg sm:p-3 sm:text-xl" aria-hidden="true">{stat.icon}</span>
                        </div>
                    </button>
                ))}
            </section>

            <section className="grid gap-3 sm:grid-cols-2" aria-label="Parcel payment overview">
                <div className="flex items-center gap-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                    <span className="rounded-lg bg-emerald-100 p-3 text-xl text-emerald-700"><FaCheck aria-hidden="true" /></span>
                    <div>
                        <p className="text-sm text-emerald-800">Delivered order value</p>
                        <p className="text-2xl font-bold text-emerald-900">
                            ${deliveredParcels.reduce((total, parcel) => total + (Number(parcel.price) || 0), 0).toFixed(2)}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <span className="rounded-lg bg-amber-100 p-3 text-xl text-amber-700"><FaMoneyBillWave aria-hidden="true" /></span>
                    <div>
                        <p className="text-sm text-amber-800">Payment due</p>
                        <p className="text-2xl font-bold text-amber-900">${unpaidValue.toFixed(2)}</p>
                    </div>
                </div>
            </section>

            <section className="space-y-4">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h2 className="text-2xl font-bold">Your delivery activity</h2>
                        <p className="mt-1 text-sm text-gray-500">Choose a status card or search to find a parcel.</p>
                    </div>
                    <span className="rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700">
                        {filteredParcels.length} of {myParcels.length} parcels
                    </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                    <label className="input input-bordered flex w-full items-center gap-2">
                        <FaSearch className="shrink-0 text-gray-400" aria-hidden="true" />
                        <input
                            type="search"
                            value={searchTerm}
                            onChange={(event) => setSearchTerm(event.target.value)}
                            className="min-w-0 grow"
                            placeholder="Search parcel type, receiver, ID, or status"
                            aria-label="Search parcels"
                        />
                    </label>
                    <label className="flex items-center gap-2">
                        <span className="whitespace-nowrap text-sm text-gray-600">Payment:</span>
                        <select
                            value={paymentFilter}
                            onChange={(event) => setPaymentFilter(event.target.value)}
                            className="select select-bordered w-full sm:w-auto"
                            aria-label="Filter by payment status"
                        >
                            <option>All</option>
                            <option>Paid</option>
                            <option>Due</option>
                            <option>Not required</option>
                        </select>
                    </label>
                </div>

                {filteredParcels.length > 0 ? (
                    <div className="grid min-w-0 gap-4 xl:grid-cols-2">
                        {filteredParcels.map((item) => {
                            const assignedPerson = item.deliveryManId
                                ? users.find((member) => member._id === item.deliveryManId)?.name ||
                                    item.deliveryPersonName || "Former delivery person"
                                : "Not assigned";
                            const trackingSteps = ["pending", "On The Way", "Delivered"];
                            const currentStep = trackingSteps.indexOf(item.status);
                            return (
                                <article key={item._id} className="min-w-0 rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm transition hover:shadow-lg sm:p-5">
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Parcel {item._id}</p>
                                            <h3 className="mt-1 break-words text-xl font-bold">{item.parcelType || "Parcel"}</h3>
                                            <p className="mt-1 text-sm text-gray-600">To {item.receiverName || "Receiver not listed"}</p>
                                        </div>
                                        <span className={`badge border-0 font-semibold ${getStatusStyles(item.status)}`}>{item.status}</span>
                                    </div>

                                    {item.status === "Cancelled" ? (
                                        <div className="my-5 rounded-lg bg-gray-50 p-3 text-sm text-gray-600">This parcel was cancelled. No further delivery steps are required.</div>
                                    ) : (
                                        <div className="my-5">
                                            <div className="flex items-center">
                                                {trackingSteps.map((step, index) => {
                                                    const reached = currentStep >= index;
                                                    return (
                                                        <div key={step} className={`relative flex flex-1 items-center ${index === trackingSteps.length - 1 ? "flex-none" : ""}`}>
                                                            <span className={`z-10 flex h-7 w-7 items-center justify-center rounded-full text-xs ${reached ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-500"}`}>
                                                                {reached ? <FaCheck aria-hidden="true" /> : index + 1}
                                                            </span>
                                                            {index < trackingSteps.length - 1 && (
                                                                <span className={`h-1 flex-1 ${currentStep > index ? "bg-blue-600" : "bg-gray-200"}`} />
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                            <div className="mt-2 flex justify-between text-xs text-gray-500">
                                                <span>Booked</span><span>On the way</span><span>Delivered</span>
                                            </div>
                                        </div>
                                    )}

                                    <div className="grid grid-cols-2 gap-3 rounded-xl bg-base-200/70 p-3 text-sm sm:grid-cols-3">
                                        <div><p className="text-xs text-gray-500">Expected</p><p className="mt-1 font-semibold">{item.requestedDeliveryDate || "Not set"}</p></div>
                                        <div><p className="text-xs text-gray-500">Assigned date</p><p className="mt-1 font-semibold">{item.assignedDate || "Not assigned"}</p></div>
                                        <div><p className="text-xs text-gray-500">Delivery person</p><p className="mt-1 break-words font-semibold">{assignedPerson}</p></div>
                                        <div><p className="text-xs text-gray-500">Order value</p><p className="mt-1 font-semibold">${(Number(item.price) || 0).toFixed(2)}</p></div>
                                        <div className="col-span-2 sm:col-span-2">
                                            <p className="text-xs text-gray-500">Payment</p>
                                            <p className="mt-1 font-semibold">{getPaymentStatusLabel(item)}</p>
                                        </div>
                                    </div>
                                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                                        <p className="text-xs text-gray-500">Booked {item.bookingDate || "date unavailable"}</p>
                                        {renderParcelActions(item)}
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                ) : (
                    <div className="rounded-2xl border border-dashed border-gray-300 bg-base-100 px-5 py-12 text-center">
                        <FaBox className="mx-auto text-3xl text-gray-400" aria-hidden="true" />
                        <h3 className="mt-3 text-lg font-semibold">No parcels found</h3>
                        <p className="mt-1 text-sm text-gray-500">
                            {myParcels.length ? "Try changing the status, payment, or search filters." : "Your booked parcels will appear here."}
                        </p>
                    </div>
                )}
            </section>

            {/* Open the modal using document.getElementById('ID').showModal() method */} 
			 <dialog id="my_modal_5" className="modal modal-bottom sm:modal-middle">
                 <div className="modal-box">
                     <form onSubmit={handleSubmit(onSubmit)}
                        className="bg-white p-3 rounded-lg shadow-lg max-w-md mx-auto overflow-y-hidden"
                     >
                         <h2 className="text-2xl font-bold text-gray-800 mb-2 text-left">User Name</h2>
                         <input {...register('user_name',{required:true})} type="text" defaultValue={user.displayName} readOnly
                         
                          className="w-full border border-gray-300 rounded-lg px-4 py-2 mb-4 bg-gray-100 text-gray-800"
                         /><br />

                       {/* user image */}
                         <h2 className="block text-lg font-medium text-gray-700 mb-2">User Image</h2>
                         <input {...register('user_image',{required:true})} type="text" readOnly defaultValue={user.photoURL}
                         
                          className="w-full border border-gray-300 rounded-lg px-4 py-2 mb-4 bg-gray-100 text-gray-800"
                         /><br />

                         {/* ratings */}
                         <h2 className="font-bold text-lg py-4">Ratings</h2>
                         <select name="" id="" {...register('rating',{required:true})}
                         
                          className="w-full border border-gray-300 rounded-lg px-4 py-2 mb-4 bg-white text-gray-800"
                         >
                             <option value="1">1</option>
                             <option value="2">2</option>
                             <option value="3">3</option>
                             <option value="4">4</option>
                             <option value="5">5</option>          
                         </select>

                         {/* Feedback */}
                         <h2 className="block text-lg font-medium text-gray-700 mb-2">Feedback</h2>
                         <input {...register('feedback',{required:true})} type="text" className="w-full border border-gray-300 rounded-lg px-4 py-2 mb-4 bg-gray-100 text-gray-800"
                         /><br 

                         /> 

                      {/* deliveryman Id */}
                         <h2 className="block text-lg font-medium text-gray-700 mb-2">Delivery Men ID</h2>
                         <input {...register('deliveryMenId',{required:true})} type="text" defaultValue={selectedDeliveryMenId} readOnly
                         
                         className="w-full border border-gray-300 rounded-lg px-4 py-2 mb-6 bg-gray-100 text-gray-800"
                         /><br /> 
                         <input type="submit" value="Submit"   className="w-full bg-blue-500 text-white py-2 px-4 rounded-lg font-semibold hover:bg-blue-600 transition duration-300"
                         
                         
                         />                       
                     </form> 
                     <div className="modal-action">
                     <form method="dialog">
                         {/* if there is a button in form, it will close the modal */}
                         <button className="btn">Close</button>
                     </form> 
                     </div>
                 </div>
                 </dialog>

      </div>

      </>
    )
            
       
};

export default MyPercel;
