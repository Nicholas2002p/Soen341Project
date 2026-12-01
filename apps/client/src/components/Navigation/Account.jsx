import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from "../../utils/Auth";
import { googleLogout } from "@react-oauth/google";
import { GetProfileApi, LogOutApi } from "../../utils/Api";
import { getApiUrl } from "../../utils/apiConfig";
import { UnregisterStoredPushInstallation } from "../Notifications/NotificationToggle";
import NotificationCenter from "../Notifications/NotificationCenter";
import AutoApply from "../job_search_views/AutoApply";

/**
 * Account
 * component shows the profile picture + name of the signed in user
 * 
 * @param {string} [profileURL] - newer profile picture to show (the profile page passes it after an upload)
 * @returns the account component 
 */
export default function Account({ profileURL }) {
  const navigate = useNavigate();
  const { token, setToken } = useAuth();

  return (
    <section className="account">
      {!token && <SignIn />}
      {token && <SignedIn navigate={navigate} setToken={setToken} token={token} profileURL={profileURL} />}

    </section>
  );
}

/**
 * Sign In
 * displays the sign in button for the user to sign in
 * 
 * @returns the sign in component
 */
function SignIn() {
  return (
    <>
      <Link to="/registration"> Sign in </Link>
    </>
  );
}

/**
 * Signed In 
 * will show that the user is signed in
 * 
 * @param {Function} setToken 
 * @returns the signed in component
 */
function SignedIn({ navigate, setToken, token, profileURL }) {
  return (
    <>
      <AutoApply />
      <NotificationCenter token={token} />
      <ProfileLink token={token} profileURL={profileURL} />
      <a onClick={async () => {
        await UnregisterStoredPushInstallation(token);
        await LogOutApi(token);
        googleLogout();
        setToken(null);
        navigate("/");
      }}> Logout </a>

    </>
  )
}

/**
 * Profile Link
 * shows the profile picture and name of the signed in user, clicking it opens the profile page
 * 
 * @param {string} token - session token of the signed in user
 * @param {string} [profileURL] - newer profile picture to show instead of the saved one
 * @returns the profile link component
 */
function ProfileLink({ token, profileURL }) {
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    const getProfile = async () => {
      const data = await GetProfileApi(token);
      if (!data) return;
      setProfile(data.profile);
    };
    getProfile();
  }, [token]);

  if (!profile) return null;

  const picture = profileURL ?? profile.profileURL;
  const name = [profile.firstName, profile.lastName].filter(Boolean).join(" ");

  return (
    <Link to="/profile" className="account-profile">
      {picture && <img src={toImageUrl(picture)} alt="" />}
      <p>{name}</p>
    </Link>
  );
}

// HELPERS

/**
 * the server sends the default picture as a path like /uploads/..., so it needs the server address in front
 * 
 * @param {string} url - profile picture url or path
 * @returns a url the browser can load
 */
function toImageUrl(url) {
  return url.startsWith("/") && !url.startsWith("//") ? getApiUrl(url) : url;
}
