import { createContext, useEffect, useState } from "react";
import useAxiosPublic from "../hooks/useAxiosPublic";
import { auth, demoMode } from "../Firebase/firebase.config";
import { 
   createUserWithEmailAndPassword, 
    signInWithEmailAndPassword, 
    signInWithPopup, 
    GoogleAuthProvider, 
    updateProfile, 
    onAuthStateChanged, 
    signOut
} from 'firebase/auth';



export const AuthContext = createContext(null);

const getSavedDemoUser = () => {
    try {
        return JSON.parse(localStorage.getItem("demo-user") || "null");
    } catch (error) {
        console.error("Could not read the saved demo user.", error);
        localStorage.removeItem("demo-user");
        return null;
    }
};

const demoSampleNames = [
    "Avery Morgan", "Jordan Lee", "Taylor Kim", "Riley Patel", "Casey Brown",
    "Morgan Chen", "Quinn Davis", "Jamie Wilson", "Drew Garcia", "Skyler Ahmed",
    "Reese Martin", "Parker Singh", "Rowan Clark", "Emerson Scott",
];

const AuthProvider = ({ children }) => {

    // dark mode 
    
    const [theme,setTheme] = useState(localStorage.getItem("theme") ? localStorage.getItem("theme") : "light");
  
// const handleToggle = (e) =>{
//   if(e.target.checked) {
//     setTheme("dark");
//   }else{
//     setTheme("light");
//   }
// }

const handleToggle = () =>{
    setTheme(prev =>(prev ==="light"? "dark": "light"))
};

useEffect(()=>{
    localStorage.setItem("theme",theme);
    const localTheme = localStorage.getItem("theme");
    document.querySelector("html").setAttribute("data-theme",localTheme);

    if (theme === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    
  },[theme]);
    
    const [user, setUser] = useState(() => demoMode ? getSavedDemoUser() : null);
    const [loading, setLoading] = useState(true);
    const googleProvider = new GoogleAuthProvider();
    const axiosPublic = useAxiosPublic();

    const createUser = (email, password, role = "User") => {
        setLoading(true);
        if (demoMode) {
            const demoUser = {
                uid: `demo-${Date.now()}`,
                email,
                displayName: email.split("@")[0],
                photoURL: "https://i.pravatar.cc/160?img=12",
                role,
            };
            setUser(demoUser);
            localStorage.setItem("demo-user", JSON.stringify(demoUser));
            setLoading(false);
            return Promise.resolve({ user: demoUser });
        }
        return createUserWithEmailAndPassword(auth, email, password)
    }

    const signIn = async (email, password) => {
        setLoading(true);
        if (demoMode) {
            try {
                const normalizedPassword = String(password || "").trim();
                const accounts = {
                    "admin@demo.parceltrackr.test": {
                        password: "demo123",
                        displayName: "Demo Administrator",
                        role: "Admin",
                    },
                    "customer@demo.parceltrackr.test": {
                        password: "demo123",
                        displayName: "Demo Customer",
                        role: "User",
                    },
                    "driver@demo.parceltrackr.test": {
                        password: "demo123",
                        displayName: "Demo Driver",
                        role: "DeliveryMen",
                    },
                };
                const normalizedEmail = email.trim().toLowerCase();
                let account = accounts[normalizedEmail];
                const sampleMatch = normalizedEmail.match(/^sample(1[0-4]|[1-9])@demo\.parceltrackr\.test$/);
                if (!account && sampleMatch) {
                    const sampleIndex = Number(sampleMatch[1]) - 1;
                    account = {
                        password: "demo123",
                        displayName: demoSampleNames[sampleIndex],
                        role: sampleIndex < 3 ? "DeliveryMen" : "User",
                        photoURL: `https://i.pravatar.cc/160?img=${20 + sampleIndex}`,
                    };
                }
                if (!account) {
                    try {
                        const response = await axiosPublic.get("/users");
                        const remoteAccount = response.data.find(
                            (item) => item.email?.toLowerCase() === normalizedEmail
                        );
                        if (remoteAccount) {
                            account = {
                                ...remoteAccount,
                                password: "demo123",
                                displayName: remoteAccount.name,
                            };
                        }
                    } catch (error) {
                        console.warn("Demo user API unavailable; using built-in demo accounts.", error);
                    }
                }
                if (!account || account.password !== normalizedPassword) {
                    throw new Error("Invalid demo account or password.");
                }
                const demoUser = {
                    uid: `demo-${normalizedEmail}`,
                    email: normalizedEmail,
                    displayName: account.displayName,
                    photoURL: account.image || account.photoURL || "https://i.pravatar.cc/160?img=12",
                    role: account.role,
                };
                setUser(demoUser);
                localStorage.setItem("demo-user", JSON.stringify(demoUser));
                return { user: demoUser };
            } finally {
                setLoading(false);
            }
        }
        try {
            return await signInWithEmailAndPassword(auth, email, password);
        } catch (error) {
            setLoading(false);
            throw error;
        }
    }
    

    const googleSignIn = () => {
        if (demoMode) {
            return signIn("customer@demo.parceltrackr.test", "demo123");
        }
        setLoading(true);
        return signInWithPopup(auth, googleProvider);
    }

    
    const logOut = () => {
        if (demoMode) {
            setUser(null);
            localStorage.removeItem("demo-user");
            setLoading(false);
            return Promise.resolve();
        }
        setLoading(true);
        return signOut(auth);
    }

    const updateUserProfile = (name, photo) => {
        if (demoMode) {
            const currentDemoUser = getSavedDemoUser() || user;
            const updatedUser = {
                ...currentDemoUser,
                displayName: name,
                ...(photo ? { photoURL: photo } : {}),
            };
            setUser(updatedUser);
            localStorage.setItem("demo-user", JSON.stringify(updatedUser));
            return Promise.resolve();
        }
        return updateProfile(auth.currentUser, {
            displayName: name,
            ...(photo ? { photoURL: photo } : {}),
        });
    }

    const syncDemoUser = (updates) => {
        if (!demoMode) return;
        const normalizedEmail = updates.email?.trim().toLowerCase();
        const updatedUser = {
            ...user,
            ...updates,
            ...(normalizedEmail
                ? { email: normalizedEmail, uid: `demo-${normalizedEmail}` }
                : {}),
        };
        setUser(updatedUser);
        localStorage.setItem("demo-user", JSON.stringify(updatedUser));
    };

    useEffect(() => {
        if (demoMode) {
            setLoading(false);
            return undefined;
        }
        const unsubscribe = onAuthStateChanged(auth, currentUser => {
            setUser(currentUser);
            console.log('current user', currentUser);

            if(currentUser){
                const userInfo = {email: currentUser.email};
                axiosPublic.post('/jwt',userInfo)
                  .then(res =>{
                    if(res.data.token){
                        localStorage.setItem('access-token',res.data.token);
                    }
                  })
            }

            else{
                localStorage.removeItem('access-token');
            }
            setLoading(false);
        });
        return () => {
            return unsubscribe();
        }
    }, [axiosPublic])

    const authInfo = {
        user,
        loading,
        createUser,
        signIn,
        googleSignIn,
        logOut,
        updateUserProfile,
        syncDemoUser,
        handleToggle,
        theme,
    }

    return (
        <AuthContext.Provider value={authInfo}>
            {children}
        </AuthContext.Provider>
    );
};

export default AuthProvider;