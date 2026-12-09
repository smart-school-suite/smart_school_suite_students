import AsyncStorage from "@react-native-async-storage/async-storage";
import { combineReducers, configureStore } from "@reduxjs/toolkit";
import { persistReducer, persistStore } from "redux-persist";
import authReducer from "../features/slices/authSlice";

const rootReducer = combineReducers({
  auth: authReducer,
});

// The whitelist names slices of the root state. It used to be applied to the
// auth slice itself, where no key is called "auth", so nothing was persisted
// and the student was signed out on every restart.
const persistConfig = {
  key: "root",
  storage: AsyncStorage,
  whitelist: ["auth"],
};

export const store = configureStore({
  reducer: persistReducer(persistConfig, rootReducer),
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
});

export const persistor = persistStore(store);
