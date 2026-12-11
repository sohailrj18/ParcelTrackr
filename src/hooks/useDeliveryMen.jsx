import { useQuery } from "@tanstack/react-query";
import useAuth from "./useAuth";
import useAxiosSecure from "./useAxiosSecure";
import { demoMode } from "../Firebase/firebase.config";

const useDeliveryMen = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const { data: serverIsDeliveryMen, isPending: isDeliveryMenLoading } = useQuery({
        queryKey: [user?.email, "isDeliveryMen"],
        enabled: Boolean(user?.email) && !demoMode,
        queryFn: async () => {
            const response = await axiosSecure.get(`/users/deliveryMen/${user.email}`);
            return response.data?.deliveryMen;
        },
    });
    const isDeliveryMen = demoMode ? user?.role === "DeliveryMen" : serverIsDeliveryMen;

    return [isDeliveryMen, demoMode ? false : isDeliveryMenLoading];
};

export default useDeliveryMen;
