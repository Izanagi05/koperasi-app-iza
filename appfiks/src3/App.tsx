import { RouterProvider } from "react-router-dom";
import { router } from "@/router";
import AuthBootstrap from "@/components/auth/AuthBootstrap";

export default function App() {
  return (
    <AuthBootstrap>
      <RouterProvider router={router} />
    </AuthBootstrap>
  );
}
