// src/features/auth/pages/LoginPage.tsx
import "./LoginPage.css";
import { useForm } from "react-hook-form";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

import { useAppDispatch, useAppSelector } from "../../../app/hooks";
import { setCredentials, type AuthObject, type UserObject } from "../authSlice";

import { api_request } from "../../../api/axios";
import { getDecodedAccessToken } from "../../../api/jwt";
import { GoogleLogin } from "@react-oauth/google";

interface LoginFormData {
  email: string;
  password: string;
}
function LoginPage() {
  const dispatch = useAppDispatch();
  const auth = useAppSelector((state) => state.auth as AuthObject);

  const navigate = useNavigate();

  useEffect(() => {
    if (auth.isAuthenticated) {
      navigate("/clients");
    }
  }, [auth.isAuthenticated, navigate]);

  const { register, handleSubmit } = useForm<LoginFormData>();

  const onSubmit = (data: LoginFormData) => {
    console.log(data);

    api_request("POST", "/user/admin-login", {
      data,
      success_handler: (response: { data: { access_token: string } }) => {
        const responseData = response.data;
        const authToken: string = responseData.access_token;
        const decodedToken = getDecodedAccessToken(authToken);
        if (!decodedToken) return;
        const user: UserObject = {
          id: decodedToken.sub,
          email: decodedToken.email,
        };

        dispatch(
          setCredentials({
            user,
            accessToken: authToken,
          }),
        );
      },
      error_handler: (error: any) => {
        console.log(error);
      },
    });
  };


  const handleGoogleLogin = async (response: any) => {
    const credential = response.credential;

    console.log(credential);

    // Send credential to your backend
  };

  return (
    <div>
      <form onSubmit={handleSubmit(onSubmit)} autoComplete="on">
        <input
          type="email"
          placeholder="Email"
          {...register("email")}
          autoComplete="username"
        />
        <input
          type="password"
          placeholder="Password"
          {...register("password")}
          autoComplete="current-password"
        />

        <button type="submit">Login</button>
        <GoogleLogin 
        onSuccess={handleGoogleLogin} 
        onError={() => console.log("google login Failed")} 
        />
      </form>
    </div>
  );
}

export default LoginPage;
