import React from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LayoutDashboard, Users, FolderKanban, DollarSign, FileText, LogOut } from 'lucide-react';
import { Button } from '../components/ui/button';

const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navigation = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, testId: 'nav-dashboard' },
    { name: 'Members', path: '/dashboard/members', icon: Users, testId: 'nav-members' },
    { name: 'Projects', path: '/dashboard/projects', icon: FolderKanban, testId: 'nav-projects' },
    { name: 'Contributions', path: '/dashboard/contributions', icon: DollarSign, testId: 'nav-contributions' },
    { name: 'Reports', path: '/dashboard/reports', icon: FileText, testId: 'nav-reports' }
  ];

  return (
    <div className="min-h-screen bg-background flex">
      <aside className="w-64 bg-background-paper border-r border-border flex flex-col">
        <div className="p-6 border-b border-border">
          <div className="flex items-center space-x-3">
            <img
              src="https://images.unsplash.com/photo-1754751239256-98037d9dca34?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NTYxODd8MHwxfHNlYXJjaHwxfHxhYnN0cmFjdCUyMGxvZ28lMjBlYXJ0aHl8ZW58MHx8fHwxNzc1NTY3NDAyfDA&ixlib=rb-4.1.0&q=85"
              alt="Ong'ang' Alumni Logo"
              className="w-10 h-10 rounded-full object-cover"
            />
            <div>
              <h2 className="font-heading text-lg font-semibold text-text-primary">Ong'ang' Alumni</h2>
              <p className="text-xs text-text-muted">& Friends</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                data-testid={item.testId}
                className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                  isActive
                    ? 'bg-primary text-white'
                    : 'text-text-secondary hover:bg-background-muted hover:text-text-primary'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={1.5} />
                <span className="font-medium">{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border">
          <div className="mb-3 p-3 bg-background-muted rounded-lg">
            <p className="text-sm font-medium text-text-primary">{user?.name}</p>
            <p className="text-xs text-text-muted">{user?.email}</p>
            <p className="text-xs text-primary mt-1 uppercase tracking-wider">{user?.role}</p>
          </div>
          <Button
            onClick={handleLogout}
            data-testid="logout-button"
            variant="outline"
            className="w-full flex items-center justify-center space-x-2 border-border text-text-secondary hover:border-primary hover:text-primary rounded-lg"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </Button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        <div className="p-6 md:p-8 lg:p-12">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default DashboardLayout;