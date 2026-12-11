import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FaBox, FaEye, FaPlus, FaSearch, FaStar, FaTrashAlt, FaTruck } from "react-icons/fa";
import Swal from "sweetalert2";
import { Helmet } from "react-helmet-async";
import useAxiosSecure from "../../../../hooks/useAxiosSecure";
import AdminAccountDetails from "../../../../components/AdminAccountDetails";
import useAuth from "../../../../hooks/useAuth";

const DELIVERY_PEOPLE_PER_PAGE = 25;

const AllDeliveryMen = () => {
  const axiosSecure = useAxiosSecure();
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedDeliveryManIds, setSelectedDeliveryManIds] = useState(() => new Set());
  const [selectedDeliveryMan, setSelectedDeliveryMan] = useState(null);
  const [isAddingDeliveryMan, setIsAddingDeliveryMan] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");

  const {
    data: deliveryMen = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["deliveryMen"],
    queryFn: async () => {
      const response = await axiosSecure.get("/deliveryMenStat", { credentials: "include" });
      return response.data;
    },
  });
  const {
    data: parcels = [],
    isLoading: parcelsLoading,
    error: parcelsError,
  } = useQuery({
    queryKey: ["parcels"],
    queryFn: async () => (await axiosSecure.get("/parcels")).data,
  });

  const filteredDeliveryMen = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return deliveryMen;
    return deliveryMen.filter((person) =>
      [person.name, person.email, person.phoneNumber]
        .some((value) => String(value || "").toLowerCase().includes(query))
    );
  }, [deliveryMen, search]);
  const totalPages = Math.ceil(filteredDeliveryMen.length / DELIVERY_PEOPLE_PER_PAGE);
  const currentDeliveryPage = Math.min(currentPage, Math.max(1, totalPages));
  const visibleDeliveryMen = filteredDeliveryMen.slice(
    (currentDeliveryPage - 1) * DELIVERY_PEOPLE_PER_PAGE,
    currentDeliveryPage * DELIVERY_PEOPLE_PER_PAGE
  );

  const totalParcels = deliveryMen.reduce(
    (total, person) => total + (Number(person.parcelCount) || 0),
    0
  );
  const averageReview = deliveryMen.length
    ? deliveryMen.reduce((total, person) => total + (Number(person.averageReview) || 0), 0) / deliveryMen.length
    : 0;
  const selectableDeliveryMen = visibleDeliveryMen.filter(
    (person) => currentUser?.email?.toLowerCase() !== person.email?.toLowerCase()
  );
  const allVisibleDeliveryMenSelected = selectableDeliveryMen.length > 0 &&
    selectableDeliveryMen.every((person) => selectedDeliveryManIds.has(person._id));

  const toggleDeliveryManSelection = (personId) => {
    setSelectedDeliveryManIds((current) => {
      const next = new Set(current);
      if (next.has(personId)) next.delete(personId);
      else next.add(personId);
      return next;
    });
  };

  const toggleVisibleDeliveryManSelection = () => {
    setSelectedDeliveryManIds((current) => {
      const next = new Set(current);
      if (allVisibleDeliveryMenSelected) {
        selectableDeliveryMen.forEach((person) => next.delete(person._id));
      } else {
        selectableDeliveryMen.forEach((person) => next.add(person._id));
      }
      return next;
    });
  };

  const addDeliveryMan = async (event) => {
    event.preventDefault();
    const name = newName.trim();
    const email = newEmail.trim().toLowerCase();
    if (!name || !email) return;

    try {
      const response = await axiosSecure.post("/users", { name, email, role: "DeliveryMen" });
      if (!response.data.insertedId) {
        throw new Error("The delivery person account could not be created.");
      }

      setIsAddingDeliveryMan(false);
      setNewName("");
      setNewEmail("");
      await refetch();
      await Swal.fire({
        position: "top-end",
        icon: "success",
        title: "Delivery person added",
        text: "The new demo account can sign in with the demo password.",
        showConfirmButton: false,
        timer: 1800,
      });
    } catch (addError) {
      console.error("Could not add delivery person:", addError);
      await Swal.fire({
        icon: "error",
        title: "Could not add delivery person",
        text: addError.response?.data?.message || addError.message || "Please check the name and email and try again.",
      });
    }
  };

  const deleteDeliveryMan = async (person) => {
    const result = await Swal.fire({
      title: `Delete ${person.name}?`,
      text: "Their active parcel assignments will be released for reassignment. Parcel and payment history will be kept.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete delivery person",
      confirmButtonColor: "#dc2626",
    });
    if (!result.isConfirmed) return;

    try {
      const response = await axiosSecure.delete(`/users/${person._id}`);
      if (!(response.data.deletedCount > 0)) {
        throw new Error("The delivery person account could not be deleted.");
      }

      if (selectedDeliveryMan?._id === person._id) {
        setSelectedDeliveryMan(null);
      }
      setSelectedDeliveryManIds((current) => {
        const next = new Set(current);
        next.delete(person._id);
        return next;
      });
      await Promise.all([
        refetch(),
        queryClient.invalidateQueries({ queryKey: ["users"] }),
        queryClient.invalidateQueries({ queryKey: ["parcels"] }),
      ]);
      await Swal.fire({
        position: "top-end",
        icon: "success",
        title: "Delivery person deleted",
        text: response.data.releasedAssignments
          ? `${response.data.releasedAssignments} active parcel assignment(s) are available for reassignment.`
          : "Parcel and payment history was preserved.",
        showConfirmButton: false,
        timer: 1800,
      });
    } catch (deleteError) {
      console.error("Could not delete delivery person:", deleteError);
      await Swal.fire({
        icon: "error",
        title: "Could not delete delivery person",
        text: deleteError.response?.data?.message || deleteError.message || "Please try again.",
      });
    }
  };

  const deleteSelectedDeliveryMen = async () => {
    const selectedPeople = deliveryMen.filter((person) =>
      selectedDeliveryManIds.has(person._id) &&
      currentUser?.email?.toLowerCase() !== person.email?.toLowerCase()
    );
    if (!selectedPeople.length) return;

    const result = await Swal.fire({
      title: `Delete ${selectedPeople.length} delivery people?`,
      text: "Their active parcel assignments will be released for reassignment. Parcel and payment history will be kept.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete delivery people",
      confirmButtonColor: "#dc2626",
    });
    if (!result.isConfirmed) return;

    const failedIds = [];
    let releasedAssignments = 0;
    for (const person of selectedPeople) {
      try {
        const response = await axiosSecure.delete(`/users/${encodeURIComponent(person._id)}`);
        if (response.data.deletedCount > 0) {
          releasedAssignments += Number(response.data.releasedAssignments) || 0;
        } else {
          failedIds.push(person._id);
        }
      } catch (deleteError) {
        console.error(`Could not delete delivery person ${person.email}:`, deleteError);
        failedIds.push(person._id);
      }
    }

    const deletedCount = selectedPeople.length - failedIds.length;
    if (deletedCount > 0) {
      await Promise.all([
        refetch(),
        queryClient.invalidateQueries({ queryKey: ["users"] }),
        queryClient.invalidateQueries({ queryKey: ["parcels"] }),
      ]);
    }
    setSelectedDeliveryManIds(new Set(failedIds));

    if (failedIds.length) {
      await Swal.fire({
        icon: deletedCount ? "warning" : "error",
        title: deletedCount ? "Some delivery people could not be deleted" : "Bulk delete failed",
        text: `${deletedCount} delivery person(s) deleted; ${failedIds.length} failed. Failed accounts remain selected so you can retry.`,
      });
    } else {
      await Swal.fire({
        position: "top-end",
        icon: "success",
        title: `${deletedCount} delivery person(s) deleted`,
        text: releasedAssignments
          ? `${releasedAssignments} active parcel assignment(s) are available for reassignment.`
          : "Parcel and payment history was preserved.",
        showConfirmButton: false,
        timer: 1800,
      });
    }
  };

  return (
    <div className="space-y-6">
      <Helmet>
        <title>Dashboard || Delivery People</title>
      </Helmet>

      <header className="overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-900 p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-2xl text-blue-200">
              <FaTruck aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-200">Administration</p>
              <h1 className="mt-1 text-3xl font-bold sm:text-4xl">Delivery People</h1>
              <p className="mt-2 text-blue-100">Manage your delivery team, activity, and customer ratings.</p>
            </div>
          </div>
          <button
            type="button"
            className="btn border-0 bg-white text-blue-900 hover:bg-blue-50"
            onClick={() => setIsAddingDeliveryMan(true)}
          >
            <FaPlus aria-hidden="true" />
            Add delivery man
          </button>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-3" aria-label="Delivery team summary">
        {[
          { label: "Delivery people", value: deliveryMen.length, icon: <FaTruck />, color: "bg-blue-100 text-blue-700" },
          { label: "Parcels delivered", value: totalParcels, icon: <FaBox />, color: "bg-emerald-100 text-emerald-700" },
          { label: "Average review", value: averageReview.toFixed(1), icon: <FaStar />, color: "bg-amber-100 text-amber-700" },
        ].map((stat) => (
          <article key={stat.label} className="flex items-center gap-4 rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm">
            <span className={`flex h-12 w-12 items-center justify-center rounded-xl text-xl ${stat.color}`} aria-hidden="true">
              {stat.icon}
            </span>
            <div>
              <p className="text-sm text-base-content/65">{stat.label}</p>
              <p className="text-2xl font-bold text-base-content">{stat.value}</p>
            </div>
          </article>
        ))}
      </section>

      <section className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-base-300 p-5 sm:p-6">
          <div>
            <h2 className="text-xl font-bold text-base-content">Team directory</h2>
            <p className="mt-1 text-sm text-base-content/65">
              {filteredDeliveryMen.length} of {deliveryMen.length} delivery people
            </p>
          </div>
          {selectedDeliveryManIds.size > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm">{selectedDeliveryManIds.size} selected</span>
              <button
                type="button"
                className="btn btn-sm btn-error text-white"
                onClick={deleteSelectedDeliveryMen}
              >
                <FaTrashAlt aria-hidden="true" />
                Delete selected
              </button>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => setSelectedDeliveryManIds(new Set())}
              >
                Clear selection
              </button>
            </div>
          )}
          <label className="input input-bordered flex w-full max-w-sm items-center gap-2">
            <FaSearch className="text-base-content/50" aria-hidden="true" />
            <input
              type="search"
              className="grow"
              placeholder="Search name, email, or phone"
              aria-label="Search delivery people"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setCurrentPage(1);
              }}
            />
          </label>
        </div>

        {isLoading ? (
          <div className="flex justify-center p-12" role="status" aria-label="Loading delivery people">
            <span className="loading loading-spinner loading-lg text-primary" />
          </div>
        ) : isError ? (
          <div className="p-8 text-center" role="alert">
            <p className="font-semibold text-error">Could not load delivery people.</p>
            <p className="mt-1 text-sm text-base-content/70">{error.message}</p>
            <button type="button" className="btn btn-sm btn-outline mt-4" onClick={() => refetch()}>Try again</button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table table-zebra w-full min-w-[720px]">
              <thead>
                <tr>
                  <th>
                    <input
                      type="checkbox"
                      className="checkbox checkbox-sm"
                      aria-label="Select all delivery people on this page"
                      checked={allVisibleDeliveryMenSelected}
                      onChange={toggleVisibleDeliveryManSelection}
                    />
                  </th>
                  <th>Delivery person</th>
                  <th>Phone number</th>
                  <th>Parcels delivered</th>
                  <th>Average review</th>
                  <th>Details</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleDeliveryMen.map((person) => (
                  <tr key={person._id}>
                    <td>
                      {currentUser?.email?.toLowerCase() === person.email?.toLowerCase() ? (
                        <input
                          type="checkbox"
                          className="checkbox checkbox-sm"
                          aria-label={`${person.name} is the current account and cannot be selected`}
                          disabled
                        />
                      ) : (
                        <input
                          type="checkbox"
                          className="checkbox checkbox-sm"
                          aria-label={`Select ${person.name}`}
                          checked={selectedDeliveryManIds.has(person._id)}
                          onChange={() => toggleDeliveryManSelection(person._id)}
                        />
                      )}
                    </td>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-800">
                          {person.name?.charAt(0)?.toUpperCase() || <FaTruck aria-hidden="true" />}
                        </div>
                        <div>
                          <p className="font-semibold text-base-content">{person.name || "Unnamed"}</p>
                          <p className="text-xs text-base-content/60">{person.email}</p>
                        </div>
                      </div>
                    </td>
                    <td>{person.phoneNumber || "Not provided"}</td>
                    <td><span className="badge badge-primary badge-outline">{Number(person.parcelCount) || 0}</span></td>
                    <td>
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <FaStar className="text-amber-500" aria-hidden="true" />
                        {(Number(person.averageReview) || 0).toFixed(1)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap">
                      <button
                        type="button"
                        className="btn btn-sm whitespace-nowrap btn-outline btn-primary px-2"
                        onClick={() => setSelectedDeliveryMan(person)}
                        aria-label={`View details for ${person.name}`}
                      >
                        <FaEye />
                        View details
                      </button>
                    </td>
                    <td className="whitespace-nowrap">
                      {currentUser?.email?.toLowerCase() === person.email?.toLowerCase() ? (
                        <span className="text-sm text-base-content/60">Current account</span>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-sm inline-flex flex-nowrap items-center gap-2 whitespace-nowrap btn-error text-white"
                          onClick={() => deleteDeliveryMan(person)}
                          aria-label={`Delete ${person.name}`}
                        >
                          <FaTrashAlt aria-hidden="true" />
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredDeliveryMen.length === 0 && (
                  <tr>
                    <td colSpan="7" className="py-12 text-center">
                      <FaTruck className="mx-auto mb-3 text-3xl text-base-content/30" aria-hidden="true" />
                      <p className="font-semibold text-base-content">
                        {deliveryMen.length ? "No matching delivery people" : "No delivery people yet"}
                      </p>
                      <p className="mt-1 text-sm text-base-content/65">
                        {deliveryMen.length ? "Try another name, email, or phone number." : "Add a delivery person to start building your team."}
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
        {!isLoading && !isError && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-base-300 p-4">
            <p className="text-sm text-base-content/65">
              Showing {filteredDeliveryMen.length === 0 ? 0 : (currentDeliveryPage - 1) * DELIVERY_PEOPLE_PER_PAGE + 1}
              {" - "}
              {Math.min(currentDeliveryPage * DELIVERY_PEOPLE_PER_PAGE, filteredDeliveryMen.length)} of {filteredDeliveryMen.length} delivery people
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setCurrentPage(Math.max(1, currentDeliveryPage - 1))}
                disabled={currentDeliveryPage <= 1}
              >
                Previous
              </button>
              <span className="text-sm">
                Page {totalPages === 0 ? 0 : currentDeliveryPage} of {totalPages}
              </span>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setCurrentPage(Math.min(totalPages, currentDeliveryPage + 1))}
                disabled={currentDeliveryPage >= totalPages}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      {isAddingDeliveryMan && (
        <dialog open className="modal">
          <form onSubmit={addDeliveryMan} className="modal-box space-y-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-primary">Delivery team</p>
              <h2 className="mt-1 text-2xl font-bold">Add delivery man</h2>
            </div>
            <p className="text-sm text-base-content/70">
              New demo accounts can sign in with the password <strong>demo123</strong>.
            </p>
            <label className="form-control">
              <span className="label-text mb-2">Name</span>
              <input
                className="input input-bordered"
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                maxLength={100}
                autoComplete="name"
                required
              />
            </label>
            <label className="form-control">
              <span className="label-text mb-2">Email</span>
              <input
                className="input input-bordered"
                type="email"
                value={newEmail}
                onChange={(event) => setNewEmail(event.target.value)}
                autoComplete="email"
                required
              />
            </label>
            <div className="modal-action">
              <button type="button" className="btn" onClick={() => setIsAddingDeliveryMan(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Add delivery man</button>
            </div>
          </form>
          <button
            type="button"
            className="modal-backdrop"
            aria-label="Close add delivery man dialog"
            onClick={() => setIsAddingDeliveryMan(false)}
          />
        </dialog>
      )}
      <AdminAccountDetails
        account={selectedDeliveryMan}
        accountType="delivery"
        parcels={parcels}
        parcelsLoading={parcelsLoading}
        parcelsError={parcelsError}
        onClose={() => setSelectedDeliveryMan(null)}
      />
    </div>
  );
};

export default AllDeliveryMen;
