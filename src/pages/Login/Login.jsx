
import { Helmet } from 'react-helmet-async';
import Swal from 'sweetalert2';
import { Link, useNavigate } from 'react-router-dom';
import SocialLogin from '../../components/SocialLogin/SocialLogin';
import useAuth from '../../hooks/useAuth';
import { useState } from 'react';
import loginimg from "../../assets/login2.png";
import { demoMode } from "../../Firebase/firebase.config";

const Login = () => {

    
    //  const [disabled,setDisabled] =  useState(true);
     const { signIn } = useAuth();
     const navigate = useNavigate();
     const [loading, setLoading] = useState(false);
     const [error, setError] = useState('');
     const [email, setEmail] = useState('');
     const [password, setPassword] = useState('');
     

    const handleLogin = async (event) => {
        event.preventDefault();
        if (!email || !password) {
            setError('All fields are required.');
            return;
        }
        setError('');
        setLoading(true);
        try {
            await signIn(email, password);
            Swal.fire({
                title: 'User Login Successful.',
                icon: 'success',
                showClass: {
                    popup: 'animate__animated animate__fadeInDown',
                },
                hideClass: {
                    popup: 'animate__animated animate__fadeOutUp',
                },
            });
            navigate("/", { replace: true });
        } catch (loginError) {
            console.error('Error during login:', loginError);
            setError(loginError.message || 'Invalid email or password. Please try again.');
            Swal.fire({
                title: 'Error',
                text: loginError.message,
                icon: 'error',
            });
        } finally {
            setLoading(false);
        }
    };
    
    return (
        <>
            <Helmet>
                <title>ParcelTrackr | Login</title>
            </Helmet>
            <div className="hero min-h-screen bg-base-200">
                <div className="hero-content flex-col md:flex-row-reverse">
                    <div className="text-center md:w-1/2 lg:text-center">
                        <h1 className="text-3xl font-bold">Login now!</h1>
                       <img src={loginimg} alt="login img"  className='m-3'/>
                        {/* <p className="py-6">Provident cupiditate voluptatem et in. Quaerat fugiat ut assumenda excepturi exercitationem quasi. In deleniti eaque aut repudiandae et a id nisi.</p> */}
                    </div>
                    <div className="card md:w-1/2 max-w-sm shadow-2xl bg-base-100">
                        {demoMode && (
                            <div className="mx-6 mt-6 rounded-lg bg-base-200 p-4 text-sm">
                                <p className="font-semibold">Demo accounts (password: demo123)</p>
                                <div className="mt-2 flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        className="btn btn-xs"
                                        onClick={() => {
                                            setEmail("admin@demo.parceltrackr.test");
                                            setPassword("demo123");
                                        }}
                                    >
                                        Use admin account
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-xs"
                                        onClick={() => {
                                            setEmail("customer@demo.parceltrackr.test");
                                            setPassword("demo123");
                                        }}
                                    >
                                        Use sample user
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-xs"
                                        onClick={() => {
                                            setEmail("driver@demo.parceltrackr.test");
                                            setPassword("demo123");
                                        }}
                                    >
                                        Use sample driver
                                    </button>
                                </div>
                                <p className="mt-2">Admin: admin@demo.parceltrackr.test</p>
                                <p>Customer: customer@demo.parceltrackr.test</p>
                                <p>Driver: driver@demo.parceltrackr.test</p>
                            </div>
                        )}
                        <form onSubmit={handleLogin} className="card-body">
{/* 
                        <div className="form-control">
                                <label className="label">
                                    <span className="label-text">Name</span>
                                </label>
                                <input type="text" name="name" placeholder="Name" className="input input-bordered" />
                            </div> */}

                      
                            {/* <div className="form-control">
                                <label className="label">
                                    <span className="label-text">Photo URL</span>
                                </label>
                                <input type="text"  name="photoURL" placeholder="Photo URL" className="input input-bordered required" />
                         
                            </div>
                        */}
                                {/* <span className="text-red-600">Photo URL is required</span> */}
                            
                          
                            <div className="form-control">
                                <label className="label">
                                    <span className="label-text">Email</span>
                                </label>
                                <input
                                    type="email"
                                    name="email"
                                    placeholder="email"
                                    className="input input-bordered"
                                    value={email}
                                    onChange={(event) => setEmail(event.target.value)}
                                    required
                                />
                            </div>

                            <div className="form-control">
                                <label className="label">
                                    <span className="label-text">Password</span>
                                </label>
                                <input
                                    type="password"
                                    name="password"
                                    placeholder="password"
                                    className="input input-bordered"
                                    value={password}
                                    onChange={(event) => setPassword(event.target.value)}
                                    required
                                />
                                {error && <span className="text-sm text-red-600" role="alert">{error}</span>}
                                <label className="label">
                                    <a href="#" className="label-text-alt link link-hover">Forgot password?</a>
                                </label>
                            </div>
                            {/* <div className="form-control">
                                <label className="label">
                                    <LoadCanvasTemplate />
                                </label>
                                <input onBlur={handleValidateCaptcha} type="text" name="captcha" placeholder="type the captcha above" className="input input-bordered" />

                            </div> */}

                            {/*  on the input field disabled={disabled} */}
                            <div className="form-control mt-6">
                                {/* <input className="btn btn-primary" type="submit" value="Login" /> */}
                                <button
                                    type="submit"
                                    className={`btn btn-primary ${loading ? 'loading' : ''}`}
                                    disabled={loading}
                                >
                                    Login
                                </button>
                            </div>
                        </form>
                        <p className='pl-10 text-xl text-blue-400'><small>New Here{''}<span className='text-red-400 pl-2 pr-2'>?</span> <Link to="/signup"> Create an account</Link> </small></p>
                        <SocialLogin ></SocialLogin>
                    </div>
                </div>
            </div>
        </>
    );
};

export default Login;