// import { useQuery } from "@tanstack/react-query";
// import useAuth from "./useAuth";
// import useAxiosSecure from "./useAxiosSecure";


// const useAdmin = () => {
//     const {user} = useAuth();
//     const axiosSecure = useAxiosSecure();
//     // isPending : isAdminLoading

//     const { data: isAdmin   } = useQuery({
//         queryKey : [ user?.email, 'isAdmin'],
//         // enabled: !loading && !!localStorage.getItem('token'),
//         queryFn: async ()=> {
//             const res = await axiosSecure.get(`/users/admin/${user.email}`);
//             console.log(res.data);
//             return res.data?.admin;
//         } // we can't use user
//     })
//     return [isAdmin];
// };

// export default useAdmin;


import { useQuery } from "@tanstack/react-query";
import useAuth from "./useAuth";
import useAxiosSecure from "./useAxiosSecure";
import { demoMode } from "../Firebase/firebase.config";

 const useAdmin = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const { data: serverIsAdmin, isPending: isAdminLoading } = useQuery({
        queryKey: [user?.email, 'isAdmin'],
        enabled: Boolean(user?.email) && !demoMode,
        queryFn: async () => {
            const res = await axiosSecure.get(`/users/admin/${user.email}`);
            // console.log(res.data);
            return res.data?.admin;
        }
    })
    const isAdmin = demoMode ? user?.role === "Admin" : serverIsAdmin;
    return [isAdmin, demoMode ? false : isAdminLoading]
};

export default useAdmin;
