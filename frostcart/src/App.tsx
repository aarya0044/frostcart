import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Landing from './pages/Landing';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Explore from './pages/Explore';
import CreateGroup from './pages/CreateGroup';
import GroupDetail from './pages/GroupDetail';
import Permanent from './pages/Permanent';
import Schedule from './pages/Schedule';
import Profile from './pages/Profile';
import Vendors from './pages/Vendors';
import Credits from './pages/Credits';

export default function App() {
  return (
    <BrowserRouter>
      <div className="noise" aria-hidden />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/credits" element={<Credits />} />
        <Route path="/login" element={<Auth mode="login" />} />
        <Route path="/register" element={<Auth mode="register" />} />
        <Route path="/app" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="explore" element={<Explore />} />
          <Route path="groups/new" element={<CreateGroup />} />
          <Route path="groups/:id" element={<GroupDetail />} />
          <Route path="permanent" element={<Permanent />} />
          <Route path="permanent/:id" element={<Schedule />} />
          <Route path="vendors" element={<Vendors />} />
          <Route path="profile" element={<Profile />} />
        </Route>
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}
