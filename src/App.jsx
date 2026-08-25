import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Login from './pages/Login'
import Home from './pages/Home'
import ProgramPage from './pages/Program'
import Session from './pages/Session'
import Progress from './pages/Progress'
import Profile from './pages/Profile'
import Activity from './pages/Activity'
import Recovery from './pages/Recovery'
import History from './pages/History'
import Nutrition from './pages/Nutrition'
import BottomNav from './components/BottomNav'

function PrivateLayout({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="h-screen flex items-center justify-center bg-base text-ink/40">Chargement…</div>
  if (!user) return <Navigate to="/login" replace />
  return <div className="min-h-screen bg-base text-ink pb-24">{children}<BottomNav /></div>
}
export default function App(){return <Routes><Route path="/login" element={<Login/>}/><Route path="/" element={<PrivateLayout><Home/></PrivateLayout>}/><Route path="/programme" element={<PrivateLayout><ProgramPage/></PrivateLayout>}/><Route path="/seance/:dayId?" element={<PrivateLayout><Session/></PrivateLayout>}/><Route path="/progression" element={<PrivateLayout><Progress/></PrivateLayout>}/><Route path="/historique" element={<PrivateLayout><History/></PrivateLayout>}/><Route path="/nutrition" element={<PrivateLayout><Nutrition/></PrivateLayout>}/><Route path="/activite" element={<PrivateLayout><Activity/></PrivateLayout>}/><Route path="/recuperation" element={<PrivateLayout><Recovery/></PrivateLayout>}/><Route path="/profil" element={<PrivateLayout><Profile/></PrivateLayout>}/><Route path="*" element={<Navigate to="/" replace/>}/></Routes>}
