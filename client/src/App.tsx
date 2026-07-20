import { Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { ChatPage } from "./pages/ChatPage";

const App = () => (
  <Routes>
    <Route element={<Layout />}>
      <Route path="/" element={<ChatPage />} />
      <Route path="/t/:threadId" element={<ChatPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Route>
  </Routes>
);

export default App;
