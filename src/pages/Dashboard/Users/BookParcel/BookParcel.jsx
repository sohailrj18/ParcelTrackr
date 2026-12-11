import { useForm } from "react-hook-form";
// import Moment from "react-moment";
import useAxiosPublic from "../../../../hooks/useAxiosPublic";
import useAuth from "../../../../hooks/useAuth";
import { createContext, useContext, useRef, useState } from "react";
import moment from "moment";
import { Helmet } from "react-helmet-async";
import { useNavigate } from "react-router-dom";
// import Moment from "react-moment";
import { calculateParcelPrice, PRICE_PER_KILOGRAM } from "../../../../../shared/pricing.js";
import { MapContainer, Marker, TileLayer, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

const DEFAULT_MAP_CENTER = [46.2276, 2.2137];
const DeliveryPinContext = createContext(() => {});
const EUROPEAN_CALLING_CODES = [
	{ country: "France", code: "+33" },
	{ country: "Albania", code: "+355" },
	{ country: "Austria", code: "+43" },
	{ country: "Belgium", code: "+32" },
	{ country: "Bosnia and Herzegovina", code: "+387" },
	{ country: "Bulgaria", code: "+359" },
	{ country: "Croatia", code: "+385" },
	{ country: "Cyprus", code: "+357" },
	{ country: "Czechia", code: "+420" },
	{ country: "Denmark", code: "+45" },
	{ country: "Estonia", code: "+372" },
	{ country: "Finland", code: "+358" },
	{ country: "Germany", code: "+49" },
	{ country: "Greece", code: "+30" },
	{ country: "Hungary", code: "+36" },
	{ country: "Iceland", code: "+354" },
	{ country: "Ireland", code: "+353" },
	{ country: "Latvia", code: "+371" },
	{ country: "Lithuania", code: "+370" },
	{ country: "Luxembourg", code: "+352" },
	{ country: "Malta", code: "+356" },
	{ country: "Moldova", code: "+373" },
	{ country: "Montenegro", code: "+382" },
	{ country: "Spain", code: "+34" },
	{ country: "Italy", code: "+39" },
	{ country: "Netherlands", code: "+31" },
	{ country: "North Macedonia", code: "+389" },
	{ country: "Norway", code: "+47" },
	{ country: "Poland", code: "+48" },
	{ country: "Portugal", code: "+351" },
	{ country: "Romania", code: "+40" },
	{ country: "Serbia", code: "+381" },
	{ country: "Slovakia", code: "+421" },
	{ country: "Slovenia", code: "+386" },
	{ country: "Switzerland", code: "+41" },
	{ country: "Sweden", code: "+46" },
	{ country: "United Kingdom", code: "+44" },
	{ country: "Ukraine", code: "+380" },
];

const formatEuropeanPhoneNumber = (callingCode, localNumber) => {
	let digits = String(localNumber).replace(/\D/g, "");
	if (callingCode !== "+39") digits = digits.replace(/^0+/, "");
	return `${callingCode}${digits}`;
};

const validateLocalPhoneNumber = (value, callingCode) => {
	const digits = String(value).replace(/\D/g, "");
	if (callingCode === "+33") {
		return (
			/^[1-9]\d{8}$/.test(String(value)) ||
			"Enter exactly 9 digits after +33, starting with 1–9 (mobile numbers usually start with 6 or 7)."
		);
	}
	return (digits.length >= 6 && digits.length <= 14) || "Enter a valid local phone number.";
};

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
	iconRetinaUrl: markerIcon2x,
	iconUrl: markerIcon,
	shadowUrl: markerShadow,
});

const DeliveryPinSelector = () => {
	const onSelect = useContext(DeliveryPinContext);
	const [position, setPosition] = useState(null);
	useMapEvents({
		click(event) {
			const nextPosition = [event.latlng.lat, event.latlng.lng];
			setPosition(nextPosition);
			onSelect(nextPosition);
			event.target.flyTo(event.latlng, Math.max(event.target.getZoom(), 17), { duration: 0.6 });
		},
	});

	return position ? <Marker position={position} /> : null;
};


const BookParcel = () => {
	const axiosPublic = useAxiosPublic();
	const navigate = useNavigate();
	const { user } = useAuth();
	const [loading, setLoading] = useState(false);
	const [submitError, setSubmitError] = useState("");
	const [deliveryPin, setDeliveryPin] = useState(null);
	const [senderCallingCode, setSenderCallingCode] = useState("+33");
	const [receiverCallingCode, setReceiverCallingCode] = useState("+33");
	const [addressLookupState, setAddressLookupState] = useState("idle");
	const addressLookupRequest = useRef(0);

	const {
		register,
		handleSubmit,
		reset,
		watch,
		getValues,
		setValue,
		setFocus,
		// trigger,
		formState: { errors },
	} = useForm();
	const parcelWeight = watch("parcelWeight");
	const parcelPrice = calculateParcelPrice(parcelWeight);
	// const now =new Date();
		const now = moment().format("YYYY-MM-DD");
		

	const onInvalidSubmit = (invalidFields) => {
		const firstInvalidField = Object.keys(invalidFields).find(
			(field) => !["deliveryAddressLatitude", "deliveryAddressLongitude"].includes(field)
		);
		const missingPin = invalidFields.deliveryAddressLatitude || invalidFields.deliveryAddressLongitude;
		if (!firstInvalidField) {
			if (missingPin) setSubmitError("Select the delivery location on the map before continuing.");
			return;
		}

		setSubmitError(
			missingPin
				? "Complete the required details and select the delivery location on the map."
				: "Please complete the required parcel details below before continuing."
		);
		setFocus(firstInvalidField);
	};

	const handleDeliveryPinSelect = ([latitude, longitude]) => {
		setDeliveryPin([latitude, longitude]);
		setValue("deliveryAddressLatitude", latitude, { shouldValidate: true });
		setValue("deliveryAddressLongitude", longitude, { shouldValidate: true });
		setSubmitError("");
		const addressAtSelection = getValues("deliveryAddress");
		const requestId = ++addressLookupRequest.current;
		setAddressLookupState("loading");
		fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`)
			.then((response) => {
				if (!response.ok) throw new Error(`Address lookup failed with status ${response.status}`);
				return response.json();
			})
			.then((result) => {
				if (requestId !== addressLookupRequest.current) return;
				if (!result.display_name) throw new Error("No address was returned for this location.");
				if (getValues("deliveryAddress") === addressAtSelection) {
					setValue("deliveryAddress", result.display_name, { shouldValidate: true, shouldTouch: true });
				}
				setAddressLookupState("success");
			})
			.catch((error) => {
				if (requestId !== addressLookupRequest.current) return;
				console.error("Could not look up the selected delivery address:", error);
				setAddressLookupState("error");
			});
	};

	const onSubmit = async (data) => {
		setLoading(true);
		setSubmitError("");

		const parcelData = {
			...data,
			name: user.displayName,
			email: user.email,
			phoneNumber: formatEuropeanPhoneNumber(senderCallingCode, data.phoneNumber),
			parcelWeight: Number(data.parcelWeight),
			receiverPhoneNumber: formatEuropeanPhoneNumber(receiverCallingCode, data.receiverPhoneNumber),
			deliveryAddressLatitude: parseFloat(data.deliveryAddressLatitude),
			deliveryAddressLongitude: parseFloat(data.deliveryAddressLongitude),
			bookingDate: now,
			price: calculateParcelPrice(data.parcelWeight),
			status: "pending",
			paymentStatus: "awaiting_payment",
		};

		try {
			const response = await axiosPublic.post("/parcels", parcelData);
			if (!response.data.insertedId) {
				throw new Error(response.data.message || "The parcel was saved without a booking ID.");
			}
			reset();
			setDeliveryPin(null);
			navigate(`/dashboard/payments/${response.data.insertedId}`);
		} catch (error) {
			console.error("Error booking parcel:", error);
			setSubmitError(
				error.response?.data?.message ||
				error.message ||
				"Could not save your parcel. Please check your connection and try again."
			);
		} finally {
			setLoading(false);
		}
	};

	return (
		  
        <>
		<Helmet>
						 <title>Dashboard || BookParcel</title>
					 </Helmet>
		<div className="mx-auto mt-4 mb-10 w-full max-w-4xl space-y-5 px-2 sm:px-4">
			<header className="rounded-2xl bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-900 p-5 text-white shadow-lg sm:p-7">
				<p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-200">Fast, simple, trackable</p>
				<h1 className="mt-2 text-3xl font-bold sm:text-4xl">Book a Parcel</h1>
				<p className="mt-2 max-w-2xl text-sm text-blue-100 sm:text-base">
					Add the essential delivery details, choose a drop-off point, and review the price before payment.
				</p>
				<div className="mt-5 flex min-w-0 items-center gap-3 rounded-xl border border-white/15 bg-white/10 p-3">
					<div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20 text-lg font-bold" aria-hidden="true">
						{user.displayName?.charAt(0)?.toUpperCase() || user.email?.charAt(0)?.toUpperCase() || "U"}
					</div>
					<div className="min-w-0">
						<p className="truncate font-semibold">{user.displayName || "Account holder"}</p>
						<p className="break-all text-sm text-blue-100">{user.email}</p>
					</div>
				</div>
			</header>
			<form onSubmit={handleSubmit(onSubmit, onInvalidSubmit)} className="space-y-5">
				{submitError && (
					<p className="alert alert-error mb-4" role="alert">
						{submitError}
					</p>
				)}
				<section className="rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm sm:p-6">
					<div className="mb-4">
						<h2 className="text-xl font-bold">Sender contact</h2>
						<p className="text-sm text-gray-500">We’ll use your account details and contact number for this booking.</p>
					</div>
					<div className="form-control w-full">
						<span className="label-text mb-2">Your phone number</span>
						<div className="grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)] gap-2">
							<select
								value={senderCallingCode}
								onChange={(event) => setSenderCallingCode(event.target.value)}
								className="select select-bordered w-full"
								aria-label="Your country calling code"
							>
								{EUROPEAN_CALLING_CODES.map(({ country, code }) => (
									<option key={code} value={code}>{country} ({code})</option>
								))}
							</select>
							<input
								type="tel"
								inputMode="numeric"
								maxLength={senderCallingCode === "+33" ? 9 : 20}
								autoComplete="tel-national"
								{...register("phoneNumber", {
									required: "Your phone number is required",
									validate: (value) => validateLocalPhoneNumber(value, senderCallingCode),
								})}
								placeholder={senderCallingCode === "+33" ? "612345678" : "Local number"}
								className="input input-bordered w-full"
							/>
						</div>
						<p className="mt-1 text-xs text-gray-500">
							{senderCallingCode === "+33"
								? "Enter exactly 9 digits after +33, starting with 1–9. French mobile numbers usually start with 6 or 7."
								: "Enter the local number without its country calling code."}
						</p>
						{errors.phoneNumber && <span className="mt-1 text-sm text-red-600">{errors.phoneNumber.message}</span>}
					</div>
				</section>

				<section className="rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm sm:p-6">
					<div className="mb-4">
						<h2 className="text-xl font-bold">Parcel and receiver</h2>
						<p className="text-sm text-gray-500">Tell us what you’re sending and who should receive it.</p>
					</div>
				<div className="form-control">
					<label className="label">
						<span className="label-text">Parcel Type</span>
					</label>
					<input
						type="text"
						{...register("parcelType", { required: "Parcel type is required" })}
						name="parcelType"
						placeholder="Parcel Type"
						className="input input-bordered rounded"
					/>
					{errors.parcelType && (
						<span className="text-red-500">{errors.parcelType.message}</span>
					)}
				</div>
				<div className="form-control">
					<label className="label">
						<span className="label-text">Parcel Weight</span>
					</label>
					<input
						type="number"
						min="0.1"
						step="0.1"
						{...register("parcelWeight", {
							required: "Parcel weight is required",
							min: { value: 0.1, message: "Weight must be at least 0.1 kg" },
							valueAsNumber: true,
						})}
						name="parcelWeight"
						placeholder="Parcel Weight"
						className="input input-bordered rounded"
					/>
					{errors.parcelWeight && (
						<span className="text-red-500">
							{errors.parcelWeight.message}
						</span>
					)}
					<p className="text-sm text-gray-500">
						${PRICE_PER_KILOGRAM.toFixed(2)} per kg
					</p>
				</div>

				<div className="form-control">
					<label className="label">
						<span className="label-text">Receiver&apos;s Name</span>
					</label>
					<input
						type="text"
						{...register("receiverName", { required: "Receiver’s name is required" })}
						name="receiverName"
						placeholder="Receiver's Name"
						className="input input-bordered rounded"
					/>
					{errors.receiverName && (
						<span className="text-red-500">{errors.receiverName.message}</span>
					)}
				</div>
				<div className="form-control">
					<label className="label">
						<span className="label-text">
							Receiver&apos;s Phone Number
						</span>
					</label>
					<div className="grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)] gap-2">
						<select
							value={receiverCallingCode}
							onChange={(event) => setReceiverCallingCode(event.target.value)}
							className="select select-bordered w-full"
							aria-label="Receiver country calling code"
						>
							{EUROPEAN_CALLING_CODES.map(({ country, code }) => (
								<option key={code} value={code}>{country} ({code})</option>
							))}
						</select>
						<input
							type="tel"
							inputMode="numeric"
							maxLength={receiverCallingCode === "+33" ? 9 : 20}
							autoComplete="tel-national"
							{...register("receiverPhoneNumber", {
								required: "Receiver’s phone number is required",
								validate: (value) => validateLocalPhoneNumber(value, receiverCallingCode),
							})}
							placeholder={receiverCallingCode === "+33" ? "612345678" : "Local number"}
							className="input input-bordered w-full"
						/>
					</div>
					{receiverCallingCode === "+33" && (
						<p className="mt-1 text-xs text-gray-500">Enter exactly 9 digits after +33, starting with 1–9. French mobile numbers usually start with 6 or 7.</p>
					)}
					{errors.receiverPhoneNumber && (
						<span className="text-red-500">{errors.receiverPhoneNumber.message}</span>
					)}
				</div>
				</section>

				<section className="rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm sm:p-6">
				<div className="mb-4">
					<h2 className="text-xl font-bold">Delivery details</h2>
					<p className="text-sm text-gray-500">Enter the address and pin the drop-off point on the map.</p>
				</div>
				<div className="form-control">
					<label className="label">
						<span className="label-text">
							Parcel Delivery Address
						</span>
					</label>
					<input
						type="text"
						{...register("deliveryAddress", { required: true })}
						name="deliveryAddress"
						placeholder="Parcel Delivery Address"
						className="input input-bordered rounded"
					/>
					{errors.deliveryAddress && (
						<span className="text-red-500">
							Parcel Delivery Address is required
						</span>
					)}
				</div>
				<div className="form-control w-full my-6">
					<label className="label">
						<span className="label-text">
							Requested Delivery Date
						</span>
					</label>
					<input
						type="date"
						min={now}
						defaultValue={now}
						placeholder="Requested Delivery Date"
						{...register("requestedDeliveryDate", {
							required: true,
						})}
						className="input input-bordered w-full"
					/>
					{errors.requestedDeliveryDate && (
						<span className="text-red-500">
							Requested Delivery Date is required
						</span>
					)}
				</div>
				<div className="mt-5">
					<div className="mb-2 flex flex-wrap items-center justify-between gap-2">
						<div>
							<p className="font-semibold">Pin the delivery location</p>
							<p className="text-sm text-gray-500">Satellite view: zoom in, then tap or click the building location.</p>
						</div>
						{deliveryPin && (
							<p className="text-xs text-gray-600">
								{deliveryPin[0].toFixed(5)}, {deliveryPin[1].toFixed(5)}
							</p>
						)}
					</div>
					<div className="h-64 overflow-hidden rounded-xl border border-base-300 sm:h-80">
						<DeliveryPinContext.Provider value={handleDeliveryPinSelect}>
							<MapContainer center={DEFAULT_MAP_CENTER} zoom={6} className="h-full w-full">
								<TileLayer
									url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
									attribution='Tiles &copy; <a href="https://www.esri.com/">Esri</a> and its contributors'
								/>
								<DeliveryPinSelector />
							</MapContainer>
						</DeliveryPinContext.Provider>
					</div>
					<p className="mt-2 text-sm text-gray-600" aria-live="polite">
						{addressLookupState === "loading" && "Finding the address for this pin…"}
						{addressLookupState === "success" && "Address found. You can edit it below to add a house or apartment number."}
						{addressLookupState === "error" && "Could not fetch the address for this pin. Enter the complete address below; your map pin is saved."}
						{addressLookupState === "idle" && "The selected pin can fill the address automatically. You can always edit the address below."}
					</p>
					<input type="hidden" {...register("deliveryAddressLatitude", { required: true })} />
					<input type="hidden" {...register("deliveryAddressLongitude", { required: true })} />
					{(errors.deliveryAddressLatitude || errors.deliveryAddressLongitude) && (
						<p className="mt-2 text-sm text-red-600">Select the delivery location on the map.</p>
					)}
				</div>
				</section>

				<section className="flex flex-col gap-4 rounded-2xl border border-blue-200 bg-blue-50 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
					<div>
						<p className="text-sm font-semibold text-blue-900">Estimated parcel price</p>
						<p className="text-3xl font-bold text-blue-950">${parcelPrice.toFixed(2)}</p>
						<p className="text-sm text-blue-800">
							${PRICE_PER_KILOGRAM.toFixed(2)} per kg{parcelWeight ? ` · ${Number(parcelWeight).toFixed(1)} kg` : ""}
						</p>
					</div>
					<button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={loading}>
						{loading ? "Saving booking..." : "Continue to payment"}
					</button>
				</section>
			</form>
		</div>
		</>
	);
};

export default BookParcel;