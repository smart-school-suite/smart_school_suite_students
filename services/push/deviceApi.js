// The API's device endpoints (Laravel: routes/Notification/Shared.php, see
// docs/notifications.md in the API repo), as a token sync adapter.
//
//   POST student/devices             register or refresh this device's token
//   POST student/devices/unregister  stop sending to it (on sign-out)
//
// `http` is an axios instance that adds the student's bearer token.

export const DEVICE_PATHS = {
  register: "student/devices",
  unregister: "student/devices/unregister",
};

// Sign-out must not wait long on a slow network.
const UNREGISTER_TIMEOUT_MS = 5000;

export function createDeviceApiAdapter(http) {
  return {
    register: (registration) => http.post(DEVICE_PATHS.register, registration),
    unregister: (registration) =>
      http.post(
        DEVICE_PATHS.unregister,
        { token: registration.token, device_id: registration.device_id },
        { timeout: UNREGISTER_TIMEOUT_MS },
      ),
  };
}
