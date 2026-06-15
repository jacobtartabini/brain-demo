import { Navigate } from "react-router-dom";

/** Legacy auth route — demo mode skips login entirely */
const Auth = () => <Navigate to="/dashboard" replace />;

export default Auth;
