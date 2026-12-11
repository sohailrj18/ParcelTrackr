import { useQuery } from "@tanstack/react-query";
import useAuth from "../../../../hooks/useAuth";
import useAxiosSecure from "../../../../hooks/useAxiosSecure";
import ReviewCard from "./ReviewCard";
import { Helmet } from "react-helmet-async";

const MyReviews = () => {
    const axiosSecure = useAxiosSecure();
    const { user } = useAuth();
    const { data: myReviews = [] } = useQuery({
      queryKey:['reviews', user?.email],
      queryFn: async()=>{
          const res = await axiosSecure.get(`/feedback?email=${user?.email}`)
          return Array.isArray(res.data) ? res.data : [];
      }
  })
  const reviews = Array.isArray(myReviews) ? myReviews : [];
      return (
        <>
        <Helmet>
						 <title>Dashboard || MyReview</title>
					 </Helmet>

         {reviews.length > 0 ? (
           <div className='grid grid-cols-1 md:grid-cols-3 gap-5'>
            {reviews.map(review => <ReviewCard key={review._id} review={review}></ReviewCard>)}
           </div>
         ) : (
           <div className="rounded-2xl border border-base-300 bg-base-100 p-8 text-center text-base-content/70">
             No customer reviews yet.
           </div>
         )}

         </>
      );
  };
  
  export default MyReviews;