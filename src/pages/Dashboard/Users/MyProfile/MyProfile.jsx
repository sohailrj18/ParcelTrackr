// import { useForm } from "react-hook-form";

// import { MdOutlineEdit } from "react-icons/md";
// // import useMyParcels from "../../../../hooks/useMyParcels";
// ;
// import useAuth from "../../../../hooks/useAuth";
// import useAxiosPublic from "../../../../hooks/useAxiosPublic";



// const image_hosting_key = import.meta.env.VITE_IMAGE_HOSTING_KEY;
// const image_hosting_api = `https://api.imgbb.com/1/upload?key=${image_hosting_key}`;

// const Profile = () => {
//   const { user, updateUserProfile } = useAuth();
//   // const [ , refetch] = useMyParcels();
//   const axiosPublic = useAxiosPublic();

//   const { register, handleSubmit, reset, control } = useForm();

//   const onSubmit = async(data) => {
//     console.log(data);
//     // const imageFile = { image: data.image[0] }
// //     const res = await axiosPublic.post(image_hosting_api, imageFile, {
// //         headers: {
// //             'content-type': 'multipart/form-data'
// //         }
// //     });

// //     if(res.data.success){
// //         // we have to update the photoURL of the use 

// //     }
// //     console.log(res.data);
// //   }

// if (data?.image) {
//     const imageFile = { image: data.image[0] };

//     try {
//       const res = await axiosPublic.post( image_hosting_api,imageFile, {
//         headers: {
//           'content-type': 'multipart/form-data',
//         },
//       });

//       if (res.data.success) {
//         console.log(res.data);
//         // Update photoURL
//         updateUserProfile(user.displayName, res.data.data.display_url);
//       }
//     }
//      catch (error) {
//       console.error('Error updating image:', error);
//     }
//   }

//   // new name
//   if (data.name) {
//     // Update user's display name
//     updateUserProfile(data.name, user.photoURL);
//   }

  
// };

//   return (
//     <div className="text-center bg-slate-200 min-h-screen">
//       <h1 className="text-4xl text-sky-500 mb-8">My Profile</h1>
      
//         <div className="card w-96 bg-base-100 shadow-xl mx-auto">
//           <div className="avatar mx-auto mt-14 ">
//             <div className="w-36 rounded-full overflow-hidden mx-auto">
//               <img
//                 src={user.photoURL}
//                 alt={user.displayName}
//                 className="w-full h-full object-cover"
//               />
//             </div>
//           </div>
//           <div>
//           <form onSubmit={handleSubmit(onSubmit)}>
//           <div className="form-control">
//             <input
//               {...register("image")}
//               type="file"
//               className="file-input mx-auto file-input-bordered w-[68.3%] mt-10"
//             />
//           </div>

//           <div className="card-body items-center text-center mt-4">
          
//             <div className="form-control">
//               <label className="label">
//                 <span className="label-text">Name</span>
//               </label>
//               <input
//                 type="text"
//                 defaultValue={user.displayName}
//                 {...register("name")}
//                 className="input input-bordered w-full"
//               />
//               <h2 className="card-title"></h2>
//             </div>
//             <div className="form-control">
//               <label className="label">
//                 <span className="label-text">Email</span>
//               </label>
//               <input
//                 type="email"
//                 readOnly
//                 defaultValue={user.email}
//                 {...register("email")}
//                 className="input input-bordered w-full"
//               />
//             </div>
//             <div className="card-actions mt-4">
             
//             </div>
//           </div>
//           <button className="btn bg-sky-500 text-white">
//                 Update Profile <MdOutlineEdit className=""></MdOutlineEdit>
//               </button>
//           </form>
//           </div>
//         </div>
     
//     </div>
//   );
// };


// export default Profile;


import { useForm } from "react-hook-form";
import { MdOutlineEdit } from "react-icons/md";
import Swal from "sweetalert2";
import useAuth from "../../../../hooks/useAuth";
import useAxiosPublic from "../../../../hooks/useAxiosPublic";
import { Helmet } from "react-helmet-async";

const image_hosting_key = import.meta.env.VITE_IMAGE_HOSTING_KEY;
const image_hosting_api = `https://api.imgbb.com/1/upload?key=${image_hosting_key}`;

const Profile = () => {
  const { user, updateUserProfile } = useAuth();
  const axiosPublic = useAxiosPublic();
  const { register, handleSubmit, reset } = useForm();

  const onSubmit = async (data) => {
    try {
      let updatedPhotoURL = user.photoURL;

      // If a new image is uploaded
      if (data?.image?.[0]) {
        const imageFile = new FormData();
        imageFile.append("image", data.image[0]);

        const res = await axiosPublic.post(image_hosting_api, imageFile, {
          headers: {
            "content-type": "multipart/form-data",
          },
        });

        if (res.data.success) {
          updatedPhotoURL = res.data.data.display_url; // Updated image URL
        } else {
          throw new Error("Failed to upload image.");
        }
      }

      // Update the user profile with the new name and/or photo
      await updateUserProfile(data.name || user.displayName, updatedPhotoURL);

      // Show success alert
      Swal.fire({
        title: "Profile Updated",
        text: "Your profile has been updated successfully!",
        icon: "success",
        confirmButtonText: "OK",
      });

      // Reset the form
      reset();
    } catch (error) {
      console.error("Error updating profile:", error);
      Swal.fire({
        title: "Error",
        text: "Failed to update the profile. Please try again later.",
        icon: "error",
        confirmButtonText: "OK",
      });
    }
  };

  return (
    <>
    <Helmet>
						 <title>Dashboard || MyProfile</title>
					 </Helmet>
    <div className="mx-auto min-w-0 max-w-5xl space-y-6 pb-8">
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-900 p-6 text-white shadow-xl sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-blue-400/10 blur-2xl" />
        <div className="relative flex flex-wrap items-center gap-5">
          <div className="avatar">
            <div className="h-20 w-20 overflow-hidden rounded-full border-4 border-white/30 bg-white/10 sm:h-24 sm:w-24">
              {user?.photoURL ? (
                <img src={user.photoURL} alt={user.displayName || "Profile"} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-3xl font-bold text-white">
                  {user?.displayName?.charAt(0)?.toUpperCase() || "U"}
                </div>
              )}
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-200">Account settings</p>
            <h1 className="mt-1 break-words text-3xl font-bold sm:text-4xl">My Profile</h1>
            <p className="mt-2 break-all text-sm text-blue-100">{user?.email}</p>
          </div>
          <span className="rounded-full border border-emerald-300/30 bg-emerald-400/15 px-4 py-2 text-sm font-semibold text-emerald-100">
            Account active
          </span>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.4fr)]">
        <aside className="rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">Your account</p>
          <h2 className="mt-2 text-2xl font-bold">{user?.displayName || "ParcelTrackr member"}</h2>
          <p className="mt-2 break-all text-sm text-gray-500">{user?.email}</p>
          <div className="mt-6 space-y-3">
            <div className="flex items-center justify-between gap-4 rounded-xl bg-base-200 p-4">
              <span className="text-sm text-gray-600">Profile name</span>
              <span className="max-w-[60%] break-words text-right font-semibold">{user?.displayName || "Not set"}</span>
            </div>
            <div className="flex items-center justify-between gap-4 rounded-xl bg-base-200 p-4">
              <span className="text-sm text-gray-600">Email address</span>
              <span className="max-w-[60%] break-all text-right text-sm font-semibold">{user?.email || "Not set"}</span>
            </div>
          </div>
          <p className="mt-5 text-sm leading-6 text-gray-500">
            Keep your profile name and photo up to date so your ParcelTrackr account stays recognizable.
          </p>
        </aside>

        <section className="rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm sm:p-7">
          <div className="mb-6">
            <p className="text-sm font-semibold uppercase tracking-wider text-primary">Personal information</p>
            <h2 className="mt-1 text-2xl font-bold">Edit your profile</h2>
            <p className="mt-1 text-sm text-gray-500">Update your display name or choose a new profile photo.</p>
          </div>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <label className="form-control w-full">
              <span className="label-text mb-2 font-semibold">Profile photo</span>
              <input
                {...register("image")}
                type="file"
                accept="image/*"
                className="file-input file-input-bordered w-full"
              />
              <span className="mt-2 text-xs text-gray-500">Choose an image file to replace your current photo.</span>
            </label>

            <label className="form-control w-full">
              <span className="label-text mb-2 font-semibold">Full name</span>
              <input
                type="text"
                defaultValue={user?.displayName || ""}
                {...register("name", { required: "Your name is required", minLength: { value: 2, message: "Name must be at least 2 characters" } })}
                className="input input-bordered w-full"
                placeholder="Your name"
              />
            </label>

            <label className="form-control w-full">
              <span className="label-text mb-2 font-semibold">Email address</span>
              <input
                type="email"
                readOnly
                value={user?.email || ""}
                className="input input-bordered w-full bg-base-200 text-gray-500"
              />
              <span className="mt-2 text-xs text-gray-500">Your account email can’t be changed here.</span>
            </label>

            <div className="flex flex-col-reverse gap-3 border-t border-base-300 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-gray-500">Your changes will update your account profile.</p>
              <button type="submit" className="btn btn-primary w-full sm:w-auto">
                Save profile <MdOutlineEdit aria-hidden="true" />
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
    </>
  );
};

export default Profile;
