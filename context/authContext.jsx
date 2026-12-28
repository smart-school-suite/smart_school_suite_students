import { useQueryClient } from "@tanstack/react-query";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useDispatch, useSelector } from "react-redux";
import axios from "../axios/axios";
import { router as appRouter } from "expo-router";
import authAxios, { setInactiveHandler, setUnauthorizedHandler } from "../axios/authAxios";
import { inactiveInfo, isInactiveError } from "../utils/accountActivation";
import {
  handleSetAuthUser,
  handleSetUserLogout,
} from "../features/slices/authSlice";
import { getApiErrorMessage, isValidEmail } from "../utils/safe";
import { STORAGE_KEYS, secureStorage } from "../utils/securesStore";
import { forgetDeviceOnServer } from "../services/push";
import { t } from "../i18n/t";

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return context;
};

// The API accepts the X-* names; the older names are sent too for older servers.
const otpHeaders = (token) => ({
  "X-OTP-Token": token,
  "OTP-TOKEN-HEADER": token,
});
const passwordResetHeaders = (token) => ({
  "X-PASSWORD-RESET-Token": token,
  "PASSWORD-RESET-TOKEN": token,
});

export const PASSWORD_MIN_LENGTH = 8;
export const OTP_LENGTH = 6;

const initialErrors = {
  login: null,
  otp: null,
  passwordReset: null,
  passwordResetOtp: null,
  changePassword: null,
};

const initialLoading = {
  login: false,
  otp: false,
  resendOtp: false,
  passwordReset: false,
  passwordResetOtp: false,
  changePassword: false,
  logout: false,
};

export const AuthProvider = ({ children }) => {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);

  const [authError, setAuthError] = useState(initialErrors);
  const [loading, setLoading] = useState(initialLoading);
  // Emails used in the current login / reset attempt, shown on the OTP screens.
  const [loginEmail, setLoginEmail] = useState("");
  const [resetEmail, setResetEmail] = useState("");
  // Set after a password reset: Login shows it and fills in the email.
  const [loginNotice, setLoginNotice] = useState(null);
  // Set when the API says the account is not activated: the student is signed
  // out and the AccountInactive page explains why.
  const [inactiveAccount, setInactiveAccount] = useState(null);

  // Guards against double taps firing the same request twice.
  const inFlight = useRef({});

  const run = useCallback(async (key, task) => {
    if (inFlight.current[key]) return undefined;
    inFlight.current[key] = true;
    setLoading((prev) => ({ ...prev, [key]: true }));
    try {
      return await task();
    } finally {
      inFlight.current[key] = false;
      setLoading((prev) => ({ ...prev, [key]: false }));
    }
  }, []);

  const setError = useCallback((key, message) => {
    setAuthError((prev) => ({ ...prev, [key]: message }));
  }, []);

  const clearAuthError = useCallback((key) => {
    if (key) {
      setAuthError((prev) => (prev[key] ? { ...prev, [key]: null } : prev));
    } else {
      setAuthError(initialErrors);
    }
  }, []);

  const clearLoginNotice = useCallback(() => setLoginNotice(null), []);

  const clearSession = useCallback(async () => {
    await secureStorage.clearAuth();
    dispatch(handleSetUserLogout());
    queryClient.clear();
  }, [dispatch, queryClient]);

  // Any 401 from an authenticated request means the token is no longer valid.
  useEffect(() => {
    let loggingOut = false;
    setUnauthorizedHandler(() => {
      if (loggingOut) return;
      loggingOut = true;
      clearSession().finally(() => {
        loggingOut = false;
      });
    });
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  // Any student route refusing with "account not activated": sign out (the
  // API keeps logout and forgetting the phone open for this), then show why.
  // Login sends the student on to the AccountInactive page once the signed-in
  // screens have closed.
  useEffect(() => {
    let signingOut = false;
    setInactiveHandler((error) => {
      setInactiveAccount(inactiveInfo(error));
      if (signingOut) return;
      signingOut = true;
      (async () => {
        await forgetDeviceOnServer().catch(() => {});
        await authAxios.post("auth/student/logout").catch(() => {});
        await clearSession();
      })().finally(() => {
        signingOut = false;
      });
    });
    return () => setInactiveHandler(null);
  }, [clearSession]);

  const clearInactiveAccount = useCallback(() => setInactiveAccount(null), []);

  // Login and the code step: the API refuses an account that is not activated.
  const showInactive = useCallback((error) => {
    setInactiveAccount(inactiveInfo(error));
    appRouter.replace("/AccountInactive");
  }, []);

  // On start-up, make sure a persisted session still has its token.
  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    (async () => {
      const token = await secureStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
      if (cancelled) return;
      if (!token) {
        await clearSession();
        return;
      }
      try {
        const response = await authAxios.get("auth/student/me");
        const user = response?.data?.data;
        if (!cancelled && user?.id) dispatch(handleSetAuthUser({ user }));
      } catch {
        // A 401 is handled by the interceptor; offline keeps the cached user.
      }
    })();
    return () => {
      cancelled = true;
    };
    // Only on mount: later changes are driven by login/logout themselves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogin = useCallback(
    (email, password, router) =>
      run("login", async () => {
        const cleanEmail = (email ?? "").trim().toLowerCase();
        setError("login", null);
        if (!cleanEmail || !password) {
          setError("login", t("Please enter your email and password."));
          return false;
        }
        if (!isValidEmail(cleanEmail)) {
          setError("login", t("Please enter a valid email address."));
          return false;
        }
        try {
          const response = await axios.post("auth/student/login", {
            email: cleanEmail,
            password,
          });
          const otpTokenHeader = response?.data?.data?.otp_token_header;
          if (!otpTokenHeader) {
            setError("login", t("Unexpected response from the server. Please try again."));
            return false;
          }
          await secureStorage.setItem(
            STORAGE_KEYS.LOGIN_OTP_TOKEN_HEADER,
            otpTokenHeader
          );
          setLoginEmail(cleanEmail);
          router?.push("/LoginOtp");
          return true;
        } catch (error) {
          if (isInactiveError(error)) {
            showInactive(error);
            return false;
          }
          setError(
            "login",
            getApiErrorMessage(error, t("Login failed. Please check your credentials."))
          );
          return false;
        }
      }),
    [run, setError, showInactive]
  );

  const handleTwoStepVerification = useCallback(
    (otp, _router, otpTokenHeaderArg) =>
      run("otp", async () => {
        setError("otp", null);
        const code = String(otp ?? "").trim();
        if (code.length !== OTP_LENGTH) {
          setError("otp", t("Please enter the {0}-digit code.", [OTP_LENGTH]));
          return false;
        }
        const otpTokenHeader =
          otpTokenHeaderArg ??
          (await secureStorage.getItem(STORAGE_KEYS.LOGIN_OTP_TOKEN_HEADER));
        if (!otpTokenHeader) {
          setError("otp", t("Your verification session has expired. Please log in again."));
          return false;
        }
        try {
          const response = await axios.post(
            "auth/student/verify-otp",
            { otp: code },
            { headers: otpHeaders(otpTokenHeader) }
          );
          const { authToken, apiKey } = response?.data?.data ?? {};
          if (!authToken) {
            setError("otp", t("Unexpected response from the server. Please try again."));
            return false;
          }

          const userResponse = await axios.get("auth/student/me", {
            headers: {
              Authorization: `Bearer ${authToken}`,
              ...(apiKey ? { "API-KEY": apiKey } : {}),
            },
          });
          const user = userResponse?.data?.data;
          if (!user?.id) {
            setError("otp", t("We could not load your account. Please try again."));
            return false;
          }

          const saved = await secureStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, authToken);
          if (!saved) {
            setError("otp", t("Could not save your session on this device. Please try again."));
            return false;
          }
          await secureStorage.setItem(STORAGE_KEYS.API_KEY, apiKey);
          await secureStorage.removeItem(STORAGE_KEYS.LOGIN_OTP_TOKEN_HEADER);

          queryClient.clear();
          setLoginEmail("");
          // Setting the user flips isAuthenticated; the Stack.Protected guards in
          // appContent then move the student to the app, so no navigation here.
          dispatch(handleSetAuthUser({ user }));
          return true;
        } catch (error) {
          if (isInactiveError(error)) {
            await secureStorage.removeItem(STORAGE_KEYS.LOGIN_OTP_TOKEN_HEADER);
            setLoginEmail("");
            showInactive(error);
            return false;
          }
          setError(
            "otp",
            getApiErrorMessage(error, t("Verification failed. Please check the code and try again."))
          );
          return false;
        }
      }),
    [run, setError, dispatch, queryClient, showInactive]
  );

  const handleResendLoginOtp = useCallback(
    () =>
      run("resendOtp", async () => {
        setError("otp", null);
        const otpTokenHeader = await secureStorage.getItem(
          STORAGE_KEYS.LOGIN_OTP_TOKEN_HEADER
        );
        if (!otpTokenHeader) {
          setError("otp", t("Your verification session has expired. Please log in again."));
          return false;
        }
        try {
          await axios.post("auth/student/resend-otp", null, {
            headers: otpHeaders(otpTokenHeader),
          });
          return true;
        } catch (error) {
          setError("otp", getApiErrorMessage(error, t("Could not resend the code. Please try again.")));
          return false;
        }
      }),
    [run, setError]
  );

  const requestPasswordReset = useCallback(async (email) => {
    const response = await axios.post("auth/student/password/reset", { email });
    const data = response?.data?.data ?? {};
    const otpTokenHeader = data.otp_token_header ?? data.otp_header;
    if (!otpTokenHeader) {
      throw new Error("Missing OTP token in password reset response");
    }
    await secureStorage.setItem(STORAGE_KEYS.PASSWORD_OTP_TOKEN_HEADER, otpTokenHeader);
  }, []);

  const handlePasswordReset = useCallback(
    (router, email) =>
      run("passwordReset", async () => {
        setError("passwordReset", null);
        const cleanEmail = (email ?? "").trim().toLowerCase();
        if (!isValidEmail(cleanEmail)) {
          setError("passwordReset", t("Please enter a valid email address."));
          return false;
        }
        try {
          await requestPasswordReset(cleanEmail);
          setResetEmail(cleanEmail);
          router?.push("/ResetPasswordOtp");
          return true;
        } catch (error) {
          setError(
            "passwordReset",
            getApiErrorMessage(error, t("Oops, something went wrong. Please try again."))
          );
          return false;
        }
      }),
    [run, setError, requestPasswordReset]
  );

  // There is no dedicated resend endpoint for password reset: asking again
  // sends a fresh code and replaces the stored token.
  const handleResendPasswordResetOtp = useCallback(
    () =>
      run("resendOtp", async () => {
        setError("passwordResetOtp", null);
        if (!resetEmail) {
          setError("passwordResetOtp", t("Please enter your email again to get a new code."));
          return false;
        }
        try {
          await requestPasswordReset(resetEmail);
          return true;
        } catch (error) {
          setError(
            "passwordResetOtp",
            getApiErrorMessage(error, t("Could not resend the code. Please try again."))
          );
          return false;
        }
      }),
    [run, setError, resetEmail, requestPasswordReset]
  );

  const handleValidatePasswordResetOtp = useCallback(
    (router, otp, resetPasswordOtpTokenArg) =>
      run("passwordResetOtp", async () => {
        setError("passwordResetOtp", null);
        const code = String(otp ?? "").trim();
        if (code.length !== OTP_LENGTH) {
          setError("passwordResetOtp", t("Please enter the {0}-digit code.", [OTP_LENGTH]));
          return false;
        }
        const otpToken =
          resetPasswordOtpTokenArg ??
          (await secureStorage.getItem(STORAGE_KEYS.PASSWORD_OTP_TOKEN_HEADER));
        if (!otpToken) {
          setError("passwordResetOtp", t("Your reset session has expired. Please request a new code."));
          return false;
        }
        try {
          const response = await axios.post(
            "auth/student/password/reset/verify-otp",
            { otp: code },
            { headers: otpHeaders(otpToken) }
          );
          const data = response?.data?.data ?? {};
          const resetToken = data.reset_token ?? data.password_reset_token;
          if (!resetToken) {
            setError("passwordResetOtp", t("Unexpected response from the server. Please try again."));
            return false;
          }
          await secureStorage.setItem(STORAGE_KEYS.PASSWORD_RESET_TOKEN, resetToken);
          router?.push("/ChangePassword");
          return true;
        } catch (error) {
          setError(
            "passwordResetOtp",
            getApiErrorMessage(error, t("We could not verify the code. Please try again."))
          );
          return false;
        }
      }),
    [run, setError]
  );

  const handleChangePassword = useCallback(
    (router, passwordCredentials, passwordResetTokenArg) =>
      run("changePassword", async () => {
        setError("changePassword", null);
        const newPassword = passwordCredentials?.new_password ?? "";
        const confirmation = passwordCredentials?.new_password_confirmation ?? "";
        if (newPassword.length < PASSWORD_MIN_LENGTH) {
          setError(
            "changePassword",
            t("Your password must be at least {0} characters.", [PASSWORD_MIN_LENGTH])
          );
          return false;
        }
        if (newPassword !== confirmation) {
          setError("changePassword", t("The passwords do not match."));
          return false;
        }
        const resetToken =
          passwordResetTokenArg ??
          (await secureStorage.getItem(STORAGE_KEYS.PASSWORD_RESET_TOKEN));
        if (!resetToken) {
          setError("changePassword", t("Your reset session has expired. Please start again."));
          return false;
        }
        try {
          await axios.post(
            "auth/student/password/reset/update",
            {
              new_password: newPassword,
              new_password_confirmation: confirmation,
            },
            { headers: passwordResetHeaders(resetToken) }
          );
          await secureStorage.removeItem(STORAGE_KEYS.PASSWORD_RESET_TOKEN);
          await secureStorage.removeItem(STORAGE_KEYS.PASSWORD_OTP_TOKEN_HEADER);
          // Straight back to Login, which says the password changed and has
          // the email filled in; the reset screens are dropped from history.
          setLoginNotice({
            message: t("Your password has been changed. Log in with your new password."),
            email: resetEmail,
          });
          setResetEmail("");
          router?.dismissTo("/Login");
          return true;
        } catch (error) {
          setError(
            "changePassword",
            getApiErrorMessage(error, t("Something went wrong. Please try again."))
          );
          return false;
        }
      }),
    [run, setError, resetEmail]
  );

  const handleLogout = useCallback(
    () =>
      run("logout", async () => {
        // While the session is still valid: stop pushes to this phone.
        await forgetDeviceOnServer().catch(() => {});
        try {
          await authAxios.post("auth/student/logout");
        } catch {
          // Sign out locally even if the server cannot be reached.
        }
        await clearSession();
        setAuthError(initialErrors);
        return true;
      }),
    [run, clearSession]
  );

  const getAuthenticatedUser = useCallback(async () => {
    try {
      const response = await authAxios.get("auth/student/me");
      const user = response?.data?.data;
      if (user?.id) dispatch(handleSetAuthUser({ user }));
      return user ?? null;
    } catch {
      return null;
    }
  }, [dispatch]);

  const contextValue = useMemo(
    () => ({
      authError,
      loading,
      loginEmail,
      resetEmail,
      loginNotice,
      clearLoginNotice,
      inactiveAccount,
      clearInactiveAccount,
      clearAuthError,
      handleLogin,
      handleTwoStepVerification,
      handleResendLoginOtp,
      handlePasswordReset,
      handleResendPasswordResetOtp,
      handleValidatePasswordResetOtp,
      handleChangePassword,
      handleLogout,
      getAuthenticatedUser,
    }),
    [
      inactiveAccount,
      clearInactiveAccount,
      authError,
      loading,
      loginEmail,
      resetEmail,
      loginNotice,
      clearLoginNotice,
      clearAuthError,
      handleLogin,
      handleTwoStepVerification,
      handleResendLoginOtp,
      handlePasswordReset,
      handleResendPasswordResetOtp,
      handleValidatePasswordResetOtp,
      handleChangePassword,
      handleLogout,
      getAuthenticatedUser,
    ]
  );

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
};
