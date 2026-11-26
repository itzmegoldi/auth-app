import { Outlet } from "react-router-dom";
import { useNavigate } from "react-router-dom";

import { useAppDispatch } from "../app/hooks";
import { logout } from "../features/auth/authSlice";

function AppLayout() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const handleLogout = () => {
    dispatch(logout());
    navigate("/login");
  };
  return (
    <div>
      <main>
        <Outlet context={{ onLogout: handleLogout }} />
      </main>
    </div>
  );
}

export default AppLayout;
