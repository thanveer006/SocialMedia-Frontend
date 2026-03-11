import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { loginStart, loginSuccess, loginFailure } from "../Redux/Slices/authSlice";
import axios from "axios";
import { GoogleLogin } from "@react-oauth/google";

function Register() {
  const [formData, setFormData] = useState({
    fullName: "",
    username: "",
    email: "",
    password: "",
  });

  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { loading, error } = useSelector((state) => state.auth);

  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.fullName) newErrors.fullName = "Full name is required";
    if (!formData.username) newErrors.username = "Username is required";
    if (!formData.email) newErrors.email = "Email is required";
    if (!formData.password) newErrors.password = "Password is required";
    else if (formData.password.length < 6) newErrors.password = "Password must be at least 6 characters";
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    dispatch(loginStart());

    try {
      const response = await axios.post(
        `${import.meta.env.VITE_API_BASE_URL}/api/users/register`,
        formData
      );

      dispatch(
        loginSuccess({
          token: response.data.token,
          user: response.data.user,
        })
      );

      navigate("/home");
    } catch (err) {
      dispatch(loginFailure(err.response?.data?.message || "Registration failed"));
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#fafafa] selection:bg-blue-100 p-4">
      <div className="max-w-md w-full space-y-8">
        <div className="bg-white border border-gray-200 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] px-8 py-10 sm:px-12 backdrop-blur-sm bg-white/90">
          <div className="text-center mb-10">
            <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600 tracking-tighter mb-2 italic">
              CatchFeed
            </h1>
            <p className="text-gray-500 text-sm font-medium">Join our community and share your moments.</p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-100 text-red-600 px-4 py-3 rounded-xl mb-6 text-sm flex items-center animate-shake">
              <svg className="w-4 h-4 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Full Name</label>
              <input
                type="text"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                className={`w-full px-4 py-3 text-sm border ${errors.fullName ? 'border-red-300 ring-red-50' : 'border-gray-100'} rounded-xl bg-gray-50 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-50 focus:border-blue-400 transition-all duration-200`}
                placeholder="John Doe"
              />
              {errors.fullName && <p className="text-red-500 text-[10px] mt-1.5 ml-1 font-semibold">{errors.fullName}</p>}
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Username</label>
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                className={`w-full px-4 py-3 text-sm border ${errors.username ? 'border-red-300 ring-red-50' : 'border-gray-100'} rounded-xl bg-gray-50 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-50 focus:border-blue-400 transition-all duration-200`}
                placeholder="johndoe_01"
              />
              {errors.username && <p className="text-red-500 text-[10px] mt-1.5 ml-1 font-semibold">{errors.username}</p>}
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Email Address</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className={`w-full px-4 py-3 text-sm border ${errors.email ? 'border-red-300 ring-red-50' : 'border-gray-100'} rounded-xl bg-gray-50 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-50 focus:border-blue-400 transition-all duration-200`}
                placeholder="name@example.com"
              />
              {errors.email && <p className="text-red-500 text-[10px] mt-1.5 ml-1 font-semibold">{errors.email}</p>}
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Password</label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                className={`w-full px-4 py-3 text-sm border ${errors.password ? 'border-red-300 ring-red-50' : 'border-gray-100'} rounded-xl bg-gray-50 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-50 focus:border-blue-400 transition-all duration-200`}
                placeholder="Min. 6 characters"
              />
              {errors.password && <p className="text-red-500 text-[10px] mt-1.5 ml-1 font-semibold">{errors.password}</p>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold py-3.5 rounded-xl text-sm shadow-xl shadow-blue-100 transition-all duration-300 transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed mt-4"
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Creating Account...
                </span>
              ) : 'Sign Up'}
            </button>
          </form>

          <div className="flex items-center my-8">
            <div className="flex-1 border-t border-gray-100"></div>
            <span className="mx-4 text-gray-400 text-[10px] font-bold uppercase tracking-widest">OR</span>
            <div className="flex-1 border-t border-gray-100"></div>
          </div>

          <div className="flex justify-center flex-col items-center gap-4">
            <GoogleLogin
              theme="outline"
              shape="pill"
              size="large"
              width="100%"
              onSuccess={async (credentialResponse) => {
                dispatch(loginStart());
                try {
                  const response = await axios.post(
                    `${import.meta.env.VITE_API_BASE_URL}/api/users/google`,
                    { credential: credentialResponse.credential }
                  );

                  dispatch(
                    loginSuccess({
                      token: response.data.token,
                      user: response.data.user,
                    })
                  );

                  navigate("/home");
                } catch (error) {
                  dispatch(loginFailure("Google login failed"));
                }
              }}
              onError={() => dispatch(loginFailure("Google login failed"))}
            />
          </div>
        </div>

        <div className="text-center border-t border-gray-100 pt-8 mt-4">
          <p className="text-sm">
            Have an account?
            <Link to="/login" className="text-blue-600 font-bold ml-1.5 hover:text-blue-700 transition-colors">
              Log In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Register;
