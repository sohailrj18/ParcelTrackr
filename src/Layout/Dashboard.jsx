import { NavLink, Outlet } from "react-router-dom";
import {
  FaBars,
  FaHome,
  FaShoppingCart,
  FaSignOutAlt,
  FaTimes,
  FaUserCog,
  FaUsers,
  FaUtensils,
} from "react-icons/fa";
import useAdmin from "../hooks/useAdmin";

import useAuth from "../hooks/useAuth";
import useDeliveryMen from "../hooks/useDeliveryMen";
import { TbTruckDelivery } from "react-icons/tb";
import { GoCodeReview } from "react-icons/go";
import { useState } from "react";
import AdminOrderAlerts from "../components/AdminOrderAlerts";
import OrderUpdates from "../components/OrderUpdates";

const Dashboard = () => {
  const { user,logOut,theme,handleToggle } = useAuth();
  //get isAdmin from the database
  const [isAdmin, isAdminLoading] = useAdmin();
  // console.log(isAdmin);
  // const isAdmin = true;
  const [isDeliveryMen, isDeliveryMenLoading] = useDeliveryMen();
  // console.log(isDeliveryMen);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

    const handleLogout = async () => {
    try {
      await logOut();
      // Optional: redirect to login page or handle post-logout logic
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  // Determine user role for badge
  const getUserRole = () => {
    if (isAdmin) return "Admin";
    if (isDeliveryMen) return "Delivery";
    return "User";
  };

  // Get badge color based on role
  const getBadgeColor = () => {
    switch(getUserRole()) {
      case "Admin": return "bg-red-100 text-red-800";
      case "Delivery": return "bg-blue-100 text-blue-800";
      default: return "bg-green-100 text-green-800";
    }
  };

  return (
    <div className="flex min-h-screen w-full min-w-0 flex-col overflow-x-clip px-1 py-2 mt-0 md:flex-row">
      {/* Mobile Menu Button */}
      <div className="md:hidden bg-blue-500 p-4 flex justify-between items-center">
        <button onClick={toggleSidebar} className="text-white">
          {sidebarOpen ? <FaTimes size={24} /> : <FaBars size={24} />}
        </button>
        <h1 className="text-white text-xl font-bold">Dashboard</h1>
      </div>

      {/* dashboard side bar */}
      {/* <div
        className={`${
          sidebarOpen ? "block" : "hidden"
        } md:block w-full md:w-64  bg-blue-200 text-blue-900 md: min-h-screen fixed md:static z-10 transition-all duration-300`}
      > */}
	     <div
        className={`${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} 
        md:translate-x-0 w-72 max-w-[85vw] md:w-64 md:max-w-none shrink-0 fixed md:sticky md:top-2 md:h-[calc(100vh-1rem)] md:self-start inset-y-0 left-0 z-20
      bg-blue-100 md:bg-white dark:bg-gray-500  shadow-lg md:shadow-none
        transition-transform duration-300 ease-in-out flex flex-col h-screen md:min-h-0 overflow-y-auto scrollbar-hidden`}
      >
        {/* text-blue-900   bg-blue-100*/}
       
          {/* User Profile Section */}
          <div className="flex flex-col items-center p-3 border-b border-blue-300 mb-2 mt-1">
            <div className="mb-3 relative">
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt="Profile-Photo"
                  className="h-16 w-16 rounded-full object-cover md:h-20 md:w-20"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-500 text-2xl text-white md:h-20 md:w-20">
                  {user?.displayName?.charAt(0) || "U"}
                </div>
              )}
			     <span className={`absolute -bottom-2 -right-2 text-xs px-2 py-1 rounded-full ${getBadgeColor()}`}>
              {getUserRole()}
            </span>
            </div>
            <div className="text-center">
              <h3 className="font-semibold text-base">
                {user?.displayName || "User Name"}
              </h3>
              <p className="w-full truncate text-sm text-blue-700">
                {user?.email || "user@example.com"}
              </p>
			   <div className="text-xs mt-1 text-gray-500">
              Account: <span className="font-medium">Active</span>
            </div>
            </div>
          </div>
		   <ul className="menu scrollbar-hidden min-h-0 w-full flex-1 flex-col flex-nowrap items-stretch overflow-x-hidden overflow-y-auto p-3 md:px-4 [&>li]:w-full [&>li>a]:w-full [&>li>button]:w-full [&>li>a]:whitespace-normal [&>li>button]:whitespace-normal">
          <li>
            <NavLink
              className="md:text-xl"
              to="/"
              onClick={() => setSidebarOpen(false)}
            >
              <FaHome />
              Home
            </NavLink>
          </li>
          <li aria-hidden="true" className="pointer-events-none my-1 h-px w-full bg-blue-300/60"></li>
          {isAdmin ? (
            <>
              <li>
                <NavLink className="md:text-xl"
                  to="/dashboard/statistics"
                  onClick={() => setSidebarOpen(false)}
                >
                  <FaHome className="text-xl"></FaHome>
                  Statistics
                </NavLink>
              </li>
              <li>
                <NavLink className="md:text-xl"
                  to="/dashboard/allParcel"
                  onClick={() => setSidebarOpen(false)}
                >
                  <FaUsers className="text-xl"></FaUsers>
                  All Parcel
                </NavLink>
              </li>
              <li>
                <NavLink className="md:text-xl"
                  to="/dashboard/allUser"
                  onClick={() => setSidebarOpen(false)}
                >
                  <FaUsers className="text-xl"></FaUsers>
                  All Users
                </NavLink>
              </li>

              <li>
                <NavLink className="md:text-xl"
                  to="/dashboard/allDeliveryMen"
                  onClick={() => setSidebarOpen(false)}
                >
                  <FaUsers className="text-xl"></FaUsers>
                  All DeliveryMen
                </NavLink>
              </li>
            </>
          ) : isDeliveryMen ? (
            <>
              <li>
                <NavLink className='md:text-xl'
                  to="/dashboard/myDelivery"
                  onClick={() => setSidebarOpen(false)}
                >
                  <TbTruckDelivery className="text-2xl mr-2" />
                  My Delivery
                </NavLink>
              </li>
              <li>
                <NavLink className='md:text-xl'
                  to="/dashboard/myReviews"
                  onClick={() => setSidebarOpen(false)}
                >
                  <GoCodeReview className="text-2xl mr-2" />
                  My Reviews
                </NavLink>
              </li>
            </>
          ) : user ? (
            <>
              <li>
                <NavLink
                  className="md:text-xl"
                  to="/dashboard/bookAParcel"
                  onClick={() => setSidebarOpen(false)}
                >
                  <FaUtensils></FaUtensils>
                  BookAParcel
                </NavLink>
              </li>
              <li>
                <NavLink
                  className="md:text-xl"
                  to="/dashboard/myParcel"
                  onClick={() => setSidebarOpen(false)}
                >
                  <FaShoppingCart></FaShoppingCart>
                  My Parcel
                </NavLink>
              </li>

            </>
          ) : null}

             </ul>

        <div className="mt-auto shrink-0 border-t border-blue-300/70 p-4 md:px-6">
          <ul className="menu p-0">
            <li>
              <NavLink
                to="/dashboard/myProfile"
                onClick={() => setSidebarOpen(false)}
                className="md:text-xl"
              >
                <FaUserCog />
                <span>My Profile</span>
              </NavLink>
            </li>
            <li>
              <button onClick={handleLogout} className="md:text-xl">
                <FaSignOutAlt className="mr-2" />
                <span className="text-red-500">Logout</span>
              </button>
            </li>
          </ul>
          <div className="mt-3 flex items-center justify-between border-t border-blue-300/50 pt-3">
            <span className="flex items-center gap-2 text-sm font-medium">
              {theme === "dark" ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="5" />
                  <path d="M12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
                </svg>
              )}
              Theme
            </span>
            <input
              type="checkbox"
              className="toggle toggle-sm"
              checked={theme === "dark"}
              onChange={handleToggle}
              aria-label="Toggle dark mode"
            />
          </div>
        </div>

      </div>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-10 md:hidden"
          onClick={toggleSidebar}
        />
      )}

       
	  
      {/* dashboard content */}
      <div
        className="w-full min-w-0 flex-1 overflow-x-hidden bg-base-200 p-2 transition-all duration-300 sm:p-4 md:p-6 lg:p-8"
        onClick={() => setSidebarOpen(false)}
      >
        {isAdmin && user?.email && <AdminOrderAlerts adminEmail={user.email} />}
        {user?.email && !isAdminLoading && !isDeliveryMenLoading && !isAdmin && (
          <OrderUpdates
            key={`${isDeliveryMen ? "delivery" : "customer"}:${user.email}`}
            userEmail={user.email}
            role={isDeliveryMen ? "delivery" : "customer"}
          />
        )}
        <Outlet></Outlet>
      </div>
    </div>
  );
};

export default Dashboard;
