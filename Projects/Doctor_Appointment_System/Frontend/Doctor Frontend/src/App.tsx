import { Navigate, Route, Routes } from 'react-router-dom';
import { homeFor, session, type Role } from './api';
import Layout from './Layout';
import { Login, Register } from './pages/Auth';
import { AdminDashboard, AdminDoctors, AdminSlots, AdminSpecialities } from './pages/Admin';
import { DoctorAppointments } from './pages/Doctor';
import { FindDoctor, MyAppointments } from './pages/Patient';

function Guard({ role }: { role: Role }) {
  const s = session();
  if (!s) return <Navigate to="/login" replace />;
  if (s.role !== role) return <Navigate to={homeFor(s.role)} replace />;
  return <Layout role={role} />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/admin" element={<Guard role="ADMIN" />}>
        <Route index element={<AdminDashboard />} />
        <Route path="doctors" element={<AdminDoctors />} />
        <Route path="specialities" element={<AdminSpecialities />} />
        <Route path="slots" element={<AdminSlots />} />
      </Route>
      <Route path="/doctor" element={<Guard role="DOCTOR" />}>
        <Route index element={<DoctorAppointments />} />
      </Route>
      <Route path="/patient" element={<Guard role="PATIENT" />}>
        <Route index element={<FindDoctor />} />
        <Route path="appointments" element={<MyAppointments />} />
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
