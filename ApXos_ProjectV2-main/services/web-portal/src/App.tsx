import React from "react";
import "./App.css";
import AppRouter from "./router";
import { AuthProvider } from "./contexts/AuthContext";
import { ModalProvider } from "./contexts/ModalContext";
import { NotificationProvider } from "./contexts/NotificationContext";
import { NotificationCenterProvider } from "./contexts/NotificationCenterContext";

function App() {
  return (
    <div className="App dark">
      <AuthProvider>
        <ModalProvider>
          <NotificationProvider>
            <NotificationCenterProvider>
          <AppRouter />
            </NotificationCenterProvider>
          </NotificationProvider>
        </ModalProvider>
      </AuthProvider>
    </div>
  );
}

export default App;
