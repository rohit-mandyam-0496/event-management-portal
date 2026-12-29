import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import App from "./App.jsx";
import AuthProvider from "./context/AuthProvider.jsx";
import TimezoneProvider from "./context/TimezoneProvider.jsx";
import "./styles.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <TimezoneProvider>
          <App />
        </TimezoneProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
