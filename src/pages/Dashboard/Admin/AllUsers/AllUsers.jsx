import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Swal from "sweetalert2";
import { FaEye, FaTrashAlt, FaUsers } from "react-icons/fa";
import useAxiosSecure from "../../../../hooks/useAxiosSecure";
import useUsers from "../../../../hooks/useUsers";
import { Helmet } from "react-helmet-async";
import useAuth from "../../../../hooks/useAuth";
import AdminAccountDetails from "../../../../components/AdminAccountDetails";

const USERS_PER_PAGE = 50;

const AllUsers = () => {
    const axiosSecure = useAxiosSecure();
    const [users, refetch] = useUsers();
    const {
        data: parcels = [],
        isLoading: parcelsLoading,
        error: parcelsError,
    } = useQuery({
        queryKey: ["parcels"],
        queryFn: async () => (await axiosSecure.get("/parcels")).data,
    });
    const [usersPage, setUsersPage] = useState(1);
    const [selectedUserIds, setSelectedUserIds] = useState(() => new Set());
    const [selectedUser, setSelectedUser] = useState(null);
    const [editingUser, setEditingUser] = useState(null);
    const [editName, setEditName] = useState("");
    const [editEmail, setEditEmail] = useState("");
    const [isAddingUser, setIsAddingUser] = useState(false);
    const [newName, setNewName] = useState("");
    const [newEmail, setNewEmail] = useState("");
    const { user: currentUser, syncDemoUser } = useAuth();

    const startEditing = (user) => {
        setEditingUser(user);
        setEditName(user.name || "");
        setEditEmail(user.email || "");
    };

    const saveUserDetails = async (event) => {
        event.preventDefault();
        const name = editName.trim();
        const email = editEmail.trim().toLowerCase();
        if (!name || !email) return;

        try {
            const response = await axiosSecure.patch(`/users/${editingUser._id}`, { name, email });
            if (response.data.modifiedCount > 0) {
                if (currentUser?.email?.toLowerCase() === editingUser.email.toLowerCase()) {
                    syncDemoUser({ displayName: name, email });
                }
                setEditingUser(null);
                await refetch();
                await Swal.fire({
                    position: "top-end",
                    icon: "success",
                    title: "User details updated",
                    showConfirmButton: false,
                    timer: 1500,
                });
            }
        } catch (error) {
            console.error("Could not update user details:", error);
            await Swal.fire({
                icon: "error",
                title: "Could not update user",
                text: error.response?.data?.message || error.message || "Please check the name and email and try again.",
            });
        }
    };

    const updateRole = async (user, role) => {
        try {
            const response = await axiosSecure.patch(`/users/admin/${user._id}`);
            if (response.data.modifiedCount > 0) {
                await refetch();
                await Swal.fire({
                    position: "top-end",
                    icon: "success",
                    title: `${user.name} is ${role === "DeliveryMen" ? "a delivery person" : "an admin"} now.`,
                    showConfirmButton: false,
                    timer: 1500,
                });
            }
        } catch (error) {
            console.error(`Could not update ${user.name}'s role:`, error);
            await Swal.fire({
                icon: "error",
                title: "Role update failed",
                text: "Please try again.",
            });
        }
    };

    const addUser = async (event) => {
        event.preventDefault();
        const name = newName.trim();
        const email = newEmail.trim().toLowerCase();
        if (!name || !email) return;

        try {
            const response = await axiosSecure.post("/users", { name, email, role: "User" });
            if (response.data.insertedId) {
                setUsersPage(Math.ceil((otherUsers.length + 1) / USERS_PER_PAGE));
                setIsAddingUser(false);
                setNewName("");
                setNewEmail("");
                await refetch();
                await Swal.fire({
                    position: "top-end",
                    icon: "success",
                    title: "User created",
                    text: "The new demo account can sign in with the demo password.",
                    showConfirmButton: false,
                    timer: 1800,
                });
            }
        } catch (error) {
            console.error("Could not add user:", error);
            await Swal.fire({
                icon: "error",
                title: "Could not add account",
                text: error.response?.data?.message || error.message || "Please check the name and email and try again.",
            });
        }
    };

    const deleteUser = async (targetUser, currentPage, setPage, sectionUsers) => {
        const result = await Swal.fire({
            title: `Delete ${targetUser.name}?`,
            text: targetUser.role === "DeliveryMen"
                ? "Their active parcel assignments will be released for reassignment. Parcel and payment history will be kept."
                : "Their parcel and payment history will be kept.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Delete account",
            confirmButtonColor: "#dc2626",
        });
        if (!result.isConfirmed) return;

        try {
            const response = await axiosSecure.delete(`/users/${targetUser._id}`);
            if (response.data.deletedCount > 0) {
                if (sectionUsers.length % USERS_PER_PAGE === 1 && currentPage > 1) {
                    setPage(currentPage - 1);
                }
                await refetch();
                setSelectedUserIds((current) => {
                    const next = new Set(current);
                    next.delete(targetUser._id);
                    return next;
                });
                await Swal.fire({
                    position: "top-end",
                    icon: "success",
                    title: "Account deleted",
                    text: response.data.releasedAssignments
                        ? `${response.data.releasedAssignments} parcel assignment(s) are now available for reassignment.`
                        : "Parcel and payment history was preserved.",
                    showConfirmButton: false,
                    timer: 1800,
                });
            }
        } catch (error) {
            console.error("Could not delete user:", error);
            await Swal.fire({
                icon: "error",
                title: "Could not delete account",
                text: error.response?.data?.message || error.message || "Please try again.",
            });
        }
    };

    const otherUsers = users.filter((user) => user.role !== "DeliveryMen");

    const toggleUserSelection = (userId) => {
        setSelectedUserIds((current) => {
            const next = new Set(current);
            if (next.has(userId)) next.delete(userId);
            else next.add(userId);
            return next;
        });
    };

    const deleteSelectedUsers = async () => {
        const selectedUsers = otherUsers.filter((user) =>
            selectedUserIds.has(user._id) &&
            currentUser?.email?.toLowerCase() !== user.email?.toLowerCase()
        );
        if (!selectedUsers.length) return;

        const result = await Swal.fire({
            title: `Delete ${selectedUsers.length} account(s)?`,
            text: "Parcel and payment history will be kept. This action cannot be undone.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Delete accounts",
            confirmButtonColor: "#dc2626",
        });
        if (!result.isConfirmed) return;

        const failedIds = [];
        for (const user of selectedUsers) {
            try {
                const response = await axiosSecure.delete(`/users/${encodeURIComponent(user._id)}`);
                if (!(response.data.deletedCount > 0)) failedIds.push(user._id);
            } catch (error) {
                console.error(`Could not delete user ${user.email}:`, error);
                failedIds.push(user._id);
            }
        }

        const deletedCount = selectedUsers.length - failedIds.length;
        if (deletedCount > 0) {
            await refetch();
            setUsersPage((page) => Math.min(
                page,
                Math.max(1, Math.ceil((otherUsers.length - deletedCount) / USERS_PER_PAGE))
            ));
        }
        setSelectedUserIds(new Set(failedIds));

        if (failedIds.length) {
            await Swal.fire({
                icon: deletedCount ? "warning" : "error",
                title: deletedCount ? "Some accounts could not be deleted" : "Bulk delete failed",
                text: `${deletedCount} account(s) deleted; ${failedIds.length} failed. Failed accounts remain selected so you can retry.`,
            });
        } else {
            await Swal.fire({
                position: "top-end",
                icon: "success",
                title: `${deletedCount} account(s) deleted`,
                showConfirmButton: false,
                timer: 1800,
            });
        }
    };

    const renderUserSection = (title, sectionUsers, currentPage, setPage, sectionId) => {
        const totalPages = Math.ceil(sectionUsers.length / USERS_PER_PAGE);
        const visibleUsers = sectionUsers.slice(
            (currentPage - 1) * USERS_PER_PAGE,
            currentPage * USERS_PER_PAGE
        );
        const selectableVisibleUsers = visibleUsers.filter((user) =>
            currentUser?.email?.toLowerCase() !== user.email?.toLowerCase()
        );
        const allVisibleSelected = selectableVisibleUsers.length > 0 &&
            selectableVisibleUsers.every((user) => selectedUserIds.has(user._id));

        const toggleVisibleUserSelection = () => {
            setSelectedUserIds((current) => {
                const next = new Set(current);
                if (allVisibleSelected) {
                    selectableVisibleUsers.forEach((user) => next.delete(user._id));
                } else {
                    selectableVisibleUsers.forEach((user) => next.add(user._id));
                }
                return next;
            });
        };

        return (
            <section className="mb-10" id={sectionId} key={title}>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-2xl font-semibold">{title}</h3>
                    <div className="flex flex-wrap items-center gap-3">
                        <span className="text-sm text-gray-600">Total: {sectionUsers.length}</span>
                        {selectedUserIds.size > 0 && (
                            <>
                                <span className="text-sm">{selectedUserIds.size} selected</span>
                                <button
                                    type="button"
                                    className="btn btn-sm btn-error text-white"
                                    onClick={deleteSelectedUsers}
                                >
                                    <FaTrashAlt aria-hidden="true" />
                                    Delete selected
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-sm btn-ghost"
                                    onClick={() => setSelectedUserIds(new Set())}
                                >
                                    Clear selection
                                </button>
                            </>
                        )}
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="table table-zebra w-full min-w-[980px] table-fixed">
                        <colgroup>
                            <col style={{ width: "42px" }} />
                            <col style={{ width: "48px" }} />
                            <col style={{ width: "140px" }} />
                            <col style={{ width: "230px" }} />
                            <col style={{ width: "145px" }} />
                            <col style={{ width: "85px" }} />
                            <col style={{ width: "150px" }} />
                            <col style={{ width: "100px" }} />
                        </colgroup>
                        <thead>
                            <tr>
                                <th>
                                    <input
                                        type="checkbox"
                                        className="checkbox checkbox-sm"
                                        aria-label={`Select all ${title.toLowerCase()} on this page`}
                                        checked={allVisibleSelected}
                                        onChange={toggleVisibleUserSelection}
                                    />
                                </th>
                                <th>#</th>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Details</th>
                                <th>Edit</th>
                                <th>Admin</th>
                                <th>Delete</th>
                            </tr>
                        </thead>
                        <tbody>
                            {visibleUsers.map((user, index) => (
                                <tr key={user._id}>
                                    <td>
                                        {currentUser?.email?.toLowerCase() === user.email?.toLowerCase() ? (
                                            <input
                                                type="checkbox"
                                                className="checkbox checkbox-sm"
                                                aria-label={`${user.name} is the current account and cannot be selected`}
                                                disabled
                                            />
                                        ) : (
                                            <input
                                                type="checkbox"
                                                className="checkbox checkbox-sm"
                                                aria-label={`Select ${user.name}`}
                                                checked={selectedUserIds.has(user._id)}
                                                onChange={() => toggleUserSelection(user._id)}
                                            />
                                        )}
                                    </td>
                                    <th>{(currentPage - 1) * USERS_PER_PAGE + index + 1}</th>
                                    <td className="break-words">{user.name}</td>
                                    <td className="break-all">{user.email}</td>
                                    <td className="whitespace-nowrap">
                                        <button
                                            type="button"
                                            onClick={() => setSelectedUser(user)}
                                            className="btn btn-sm inline-flex h-9 min-h-9 w-full flex-nowrap items-center justify-center gap-1 whitespace-nowrap btn-outline btn-primary px-2 text-xs leading-none"
                                            style={{ whiteSpace: "nowrap" }}
                                            aria-label={`View details for ${user.name}`}
                                        >
                                            <FaEye className="shrink-0" />
                                            View details
                                        </button>
                                    </td>
                                    <td className="whitespace-nowrap">
                                        <button
                                            type="button"
                                            onClick={() => startEditing(user)}
                                            className="btn btn-sm inline-flex h-9 min-h-9 w-full flex-nowrap items-center justify-center whitespace-nowrap px-2 text-xs leading-none"
                                        >
                                            Edit
                                        </button>
                                    </td>
                                    <td className="text-red-600 font-semibold">
                                        {user.role === "Admin" ? (
                                            "Admin"
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => updateRole(user, "Admin")}
                                                className="btn btn-sm inline-flex h-9 min-h-9 w-full flex-nowrap items-center justify-center gap-1 whitespace-nowrap bg-red-100 px-2 text-xs leading-none text-red-600"
                                                style={{ whiteSpace: "nowrap" }}
                                            >
                                                <FaUsers className="shrink-0" />
                                                Make Admin
                                            </button>
                                        )}
                                    </td>
                                    <td>
                                        {currentUser?.email?.toLowerCase() === user.email.toLowerCase() ? (
                                            <span className="text-sm text-gray-500">Current account</span>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => deleteUser(user, currentPage, setPage, sectionUsers)}
                                                className="btn btn-sm inline-flex h-9 min-h-9 w-full flex-nowrap items-center justify-center whitespace-nowrap btn-error px-2 text-xs leading-none text-white"
                                            >
                                                Delete
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                            {visibleUsers.length === 0 && (
                                <tr>
                                    <td colSpan="8" className="py-6 text-center text-gray-500">
                                        No accounts in this section yet.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                {totalPages > 1 && (
                    <div className="mt-4 flex items-center justify-center gap-3">
                        <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => setPage((page) => Math.max(1, page - 1))}
                            disabled={currentPage === 1}
                        >
                            Previous
                        </button>
                        <span className="text-sm">Page {currentPage} of {totalPages}</span>
                        <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => setPage((page) => Math.min(totalPages, page + 1))}
                            disabled={currentPage === totalPages}
                        >
                            Next
                        </button>
                    </div>
                )}
            </section>
        );
    };

    return (
        <div>
            <Helmet>
                <title>Dashboard || All Users</title>
            </Helmet>
            <header className="mb-8 overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-900 p-6 text-white shadow-lg sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-5">
                    <div>
                        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-200">Administration</p>
                        <h2 className="mt-2 text-3xl font-bold sm:text-4xl">User Management</h2>
                        <p className="mt-2 max-w-xl text-blue-100">Create and manage customer accounts. Delivery people are managed separately.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-3">
                            <span className="block text-xs uppercase tracking-wide text-blue-100">Users &amp; admins</span>
                            <span className="text-2xl font-bold">{otherUsers.length}</span>
                        </div>
                        <button type="button" className="btn border-0 bg-white text-blue-900 hover:bg-blue-50" onClick={() => setIsAddingUser(true)}>
                            Create a user
                        </button>
                    </div>
                </div>
            </header>
            {renderUserSection("Users", otherUsers, usersPage, setUsersPage, "users")}
            {isAddingUser && (
                <dialog open className="modal">
                    <form onSubmit={addUser} className="modal-box space-y-4">
                        <h3 className="text-xl font-semibold">Create a user</h3>
                        <p className="text-sm text-gray-600">
                            New demo accounts can sign in with the password <strong>demo123</strong>.
                        </p>
                        <label className="form-control">
                            <span className="label-text mb-2">Name</span>
                            <input
                                className="input input-bordered"
                                value={newName}
                                onChange={(event) => setNewName(event.target.value)}
                                maxLength={100}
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
                                required
                            />
                        </label>
                        <div className="modal-action">
                            <button type="button" className="btn" onClick={() => setIsAddingUser(false)}>
                                Cancel
                            </button>
                            <button type="submit" className="btn btn-primary">
                                Create user
                            </button>
                        </div>
                    </form>
                    <button
                        type="button"
                        className="modal-backdrop"
                        aria-label="Close add account dialog"
                        onClick={() => setIsAddingUser(false)}
                    />
                </dialog>
            )}
            <AdminAccountDetails
                account={selectedUser}
                accountType="user"
                parcels={parcels}
                parcelsLoading={parcelsLoading}
                parcelsError={parcelsError}
                onClose={() => setSelectedUser(null)}
            />
            {editingUser && (
                <dialog open className="modal">
                    <form onSubmit={saveUserDetails} className="modal-box space-y-4">
                        <h3 className="text-xl font-semibold">Edit user details</h3>
                        <label className="form-control">
                            <span className="label-text mb-2">Name</span>
                            <input
                                className="input input-bordered"
                                value={editName}
                                onChange={(event) => setEditName(event.target.value)}
                                maxLength={100}
                                required
                            />
                        </label>
                        <label className="form-control">
                            <span className="label-text mb-2">Email</span>
                            <input
                                className="input input-bordered"
                                type="email"
                                value={editEmail}
                                onChange={(event) => setEditEmail(event.target.value)}
                                required
                            />
                        </label>
                        <div className="modal-action">
                            <button type="button" className="btn" onClick={() => setEditingUser(null)}>
                                Cancel
                            </button>
                            <button type="submit" className="btn btn-primary">
                                Save changes
                            </button>
                        </div>
                    </form>
                    <button
                        type="button"
                        className="modal-backdrop"
                        aria-label="Close edit dialog"
                        onClick={() => setEditingUser(null)}
                    />
                </dialog>
            )}
        </div>
    );
};

export default AllUsers;
