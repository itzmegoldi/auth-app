import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { store } from "./app/store.ts";
import { router } from "./app/router.tsx";

import { RouterProvider } from "react-router-dom";
import ThemeProvider from "./features/theme/ThemeProvider.tsx";
import { GoogleOAuthProvider } from "@react-oauth/google";

import "./index.css";
import "./theme/tokens.css";
import "./theme/dark.css";
import "./theme/light.css";
import "./theme/system.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Provider store={store}>
      <GoogleOAuthProvider
        clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
        <ThemeProvider />
        <RouterProvider router={router} />
      </GoogleOAuthProvider>
    </Provider>
  </StrictMode>,
);
