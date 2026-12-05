import { lazy } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout.jsx';
import { GuestOnly, RequireAuth } from './components/layout/RequireAuth.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { MetaProvider } from './context/MetaContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { UIProvider } from './context/UIContext.jsx';
import RouteError from './pages/RouteError.jsx';

const Landing = lazy(() => import('./pages/Landing.jsx'));
const Login = lazy(() => import('./pages/auth/Login.jsx'));
const Signup = lazy(() => import('./pages/auth/Signup.jsx'));
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const Practice = lazy(() => import('./pages/Practice.jsx'));
const ProblemPage = lazy(() => import('./pages/ProblemPage.jsx'));
const Aptitude = lazy(() => import('./pages/Aptitude.jsx'));
const AptitudePractice = lazy(() => import('./pages/AptitudePractice.jsx'));
const AptitudeTest = lazy(() => import('./pages/AptitudeTest.jsx'));
const Community = lazy(() => import('./pages/Community.jsx'));
const CommunityPost = lazy(() => import('./pages/CommunityPost.jsx'));
const Leaderboard = lazy(() => import('./pages/Leaderboard.jsx'));
const Profile = lazy(() => import('./pages/Profile.jsx'));
const RetryQueue = lazy(() => import('./pages/RetryQueue.jsx'));
const Admin = lazy(() => import('./pages/admin/Admin.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

const router = createBrowserRouter([
  {
    element: <AppLayout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <Landing /> },
      {
        path: 'login',
        element: (
          <GuestOnly>
            <Login />
          </GuestOnly>
        ),
      },
      {
        path: 'signup',
        element: (
          <GuestOnly>
            <Signup />
          </GuestOnly>
        ),
      },
      {
        path: 'dashboard',
        element: (
          <RequireAuth>
            <Dashboard />
          </RequireAuth>
        ),
      },
      { path: 'practice', element: <Practice /> },
      { path: 'problems/:slug', element: <ProblemPage /> },
      { path: 'aptitude', element: <Aptitude /> },
      { path: 'aptitude/practice', element: <AptitudePractice /> },
      {
        path: 'aptitude/test/:id',
        element: (
          <RequireAuth>
            <AptitudeTest />
          </RequireAuth>
        ),
      },
      { path: 'community', element: <Community /> },
      { path: 'community/:id', element: <CommunityPost /> },
      { path: 'leaderboard', element: <Leaderboard /> },
      {
        path: 'profile',
        element: (
          <RequireAuth>
            <Profile />
          </RequireAuth>
        ),
      },
      {
        path: 'retry-queue',
        element: (
          <RequireAuth>
            <RetryQueue />
          </RequireAuth>
        ),
      },
      {
        path: 'admin',
        element: (
          <RequireAuth>
            <Admin />
          </RequireAuth>
        ),
      },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

export default function App() {
  return (
    <ThemeProvider>
      <MetaProvider>
        <AuthProvider>
          <UIProvider>
            <RouterProvider router={router} />
          </UIProvider>
        </AuthProvider>
      </MetaProvider>
    </ThemeProvider>
  );
}
