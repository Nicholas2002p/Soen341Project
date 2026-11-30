import { useNavigate } from 'react-router';
import { useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { GoogleLogInApi } from "../../utils/Api";

export default function GoogleSignIn({ setToken, setUser, role }) {
  const navigate = useNavigate();
  const [error, setError] = useState(null);

  const handleLogin = async (googleData) => {
    setError(null);
    const allGood = await GoogleLogInApi(googleData.credential, setError, setToken, setUser, role);
    if (allGood) navigate("/");
  };

  const handleError = (error) => {
    console.error("Error logging in with google:", error);
    setError("Google sign-in failed. Please try again.");
  };

  return (
    <div className="google-signin">
      <GoogleLogin onSuccess={handleLogin} onError={handleError} shape="circle" size="large" />
      {error && <p style={{ color: "red" }}>{error}</p>}
    </div>
  );
}