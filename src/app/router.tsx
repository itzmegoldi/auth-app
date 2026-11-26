import { createBrowserRouter } from "react-router-dom";

import LoginPage from "../features/auth/pages/LoginPage";
import AuthLayout from "../layouts/AuthLayout";
import AppLayout from "../layouts/AppLayout";
import DashboardPage from "../features/dashboard/pages/dashboard";
import PageNotFound from "../components/NotFoundPage";
import ProtectedRoute from "../routes/ProtectedRoute";

export const router = createBrowserRouter([
  {
    path: "",
    element: <AuthLayout />,
    children: [
      {
        path: "/login",
        element: <LoginPage />,
      },
    ],
  },
  { element: <ProtectedRoute />, children: [{
    path: "/clients",
    element: <AppLayout />,
    children: [
      {
        path: "",
        element: <DashboardPage />,
      },
    ],
  }] },
  {
    path: "*",
    element: <PageNotFound />,
  },
]);

export default router;
