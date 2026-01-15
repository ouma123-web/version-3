import "./App.css";
import AppRouter from "./routes";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { WebSocketProvider } from "./contexts/WebSocketContext";
import { RentalProvider } from "./contexts/RentalContext";
import { ModalProvider } from "./contexts/ModalContext";
import { NotificationProvider } from "./contexts/NotificationContext";
import ModalRenderer from "./components/common/ModalRenderer";

function AppContent() {
  const { isLoading } = useAuth();

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  // Always render AppRouter - it will handle conditional layout internally
  return (
    <>
      <AppRouter />
      <ModalRenderer />
    </>
  );
}

function App() {
  return (
    <div className="App dark">
      <AuthProvider>
        <WebSocketProvider>
          <RentalProvider>
            <ModalProvider>
              <NotificationProvider>
              <AppContent />
              </NotificationProvider>
            </ModalProvider>
          </RentalProvider>
        </WebSocketProvider>
      </AuthProvider>
    </div>
  );
}

export default App;
