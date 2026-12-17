import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  MessageSquare,
  Users,
  Package,
  TicketCheck,
  BookOpen,
  AlertTriangle,
  Settings,
  Shield,
  Activity,
  BarChart3,
  LogOut,
  Menu,
  X,
  ChevronDown,
  User,
  Bell,
  Mic,
  Headphones,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { clsx } from 'clsx';

const navigation = [
  { name: 'Overview', href: '/dashboard', icon: LayoutDashboard, roles: ['admin', 'operator', 'viewer'] },
  { name: 'Live Conversations', href: '/dashboard/conversations', icon: MessageSquare, roles: ['admin', 'operator'] },
  { name: 'Customer Lookup', href: '/dashboard/customers', icon: Users, roles: ['admin', 'operator', 'viewer'] },
  { name: 'Orders & Shipments', href: '/dashboard/orders', icon: Package, roles: ['admin', 'operator', 'viewer'] },
  { name: 'Support Tickets', href: '/dashboard/tickets', icon: TicketCheck, roles: ['admin', 'operator'] },
  { name: 'Knowledge Base', href: '/dashboard/knowledge', icon: BookOpen, roles: ['admin', 'operator', 'viewer'] },
  { name: 'Escalations Queue', href: '/dashboard/escalations', icon: AlertTriangle, roles: ['admin', 'operator'] },
  { name: 'Model & Provider Config', href: '/dashboard/settings/model', icon: Settings, roles: ['admin'] },
  { name: 'RBAC & Users', href: '/dashboard/settings/users', icon: Shield, roles: ['admin'] },
  { name: 'Audit Log', href: '/dashboard/audit', icon: Activity, roles: ['admin'] },
  { name: 'System Analytics', href: '/dashboard/analytics', icon: BarChart3, roles: ['admin', 'operator'] },
];

export function Sidebar() {
  const { user, hasRole, logout } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const location = useLocation();

  const filteredNav = navigation.filter((item) => hasRole(item.roles));

  return (
    <aside
      className={clsx(
        'fixed left-0 top-0 z-40 h-screen transition-all duration-300 bg-voxera-charcoal border-r border-voxera-blue/20',
        isCollapsed ? 'w-20' : 'w-64'
      )}
    >
      <div className="flex flex-col h-full">
        {/* Logo/Header */}
        <div className={clsx('flex items-center justify-between h-16 px-4 border-b border-voxera-blue/20', isCollapsed && 'justify-center')}>
          {!isCollapsed && (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-voxera-blue to-voxera-violet flex items-center justify-center">
                <Mic className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-lg text-white">VOXERA</span>
            </div>
          )}
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-2 rounded-lg text-voxera-blue-light hover:bg-voxera-blue/10 transition-colors"
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? <ChevronDown className="w-5 h-5 rotate-180" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1" role="navigation" aria-label="Main navigation">
          {filteredNav.map((item) => {
            const isActive = location.pathname === item.href || location.pathname.startsWith(item.href + '/');
            return (
              <NavLink
                key={item.name}
                to={item.href}
                className={clsx(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200',
                  isActive
                    ? 'bg-voxera-blue/20 text-voxera-blue-light border-l-2 border-voxera-blue'
                    : 'text-voxera-blue-light/70 hover:text-white hover:bg-voxera-blue/10',
                  isCollapsed && 'justify-center'
                )}
                title={isCollapsed ? item.name : undefined}
                aria-current={isActive ? 'page' : undefined}
              >
                <item.icon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                {!isCollapsed && <span className="font-medium">{item.name}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* User Section */}
        <div className={clsx('p-4 border-t border-voxera-blue/20', isCollapsed && 'items-center')}>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-voxera-blue to-voxera-violet flex items-center justify-center flex-shrink-0">
              <User className="w-5 h-5 text-white" />
            </div>
            {!isCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="font-medium text-white truncate">{user?.full_name || 'User'}</p>
                <p className="text-xs text-voxera-blue-light capitalize">{user?.role}</p>
              </div>
            )}
          </div>
          {!isCollapsed && (
            <div className="mt-3 flex gap-2">
              <button className="flex-1 px-3 py-2 text-sm font-medium text-voxera-blue-light bg-voxera-blue/10 rounded-lg hover:bg-voxera-blue/20 transition-colors">
                Settings
              </button>
              <button
                onClick={logout}
                className="flex-1 px-3 py-2 text-sm font-medium text-red-400 bg-red-500/10 rounded-lg hover:bg-red-500/20 transition-colors"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

export function Header() {
  const { user, logout } = useAuth();
  const [showUserMenu, setShowUserMenu] = useState(false);

  return (
    <header className="fixed top-0 left-64 right-0 z-30 h-16 bg-voxera-charcoal/80 backdrop-blur-lg border-b border-voxera-blue/20 transition-all duration-300">
      <div className="flex items-center justify-between h-full px-6">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-semibold text-white">VOXERA AI</h1>
          <span className="px-2 py-1 text-xs font-medium bg-voxera-blue/20 text-voxera-blue-light rounded-full">
            Enterprise Voice Support Platform
          </span>
        </div>

        <div className="flex items-center gap-4">
          {/* Notifications */}
          <button className="relative p-2 rounded-lg text-voxera-blue-light hover:bg-voxera-blue/10 transition-colors">
            <Bell className="w-5 h-5" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
          </button>

          {/* User Menu */}
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2 p-2 rounded-lg hover:bg-voxera-blue/10 transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-voxera-blue to-voxera-violet flex items-center justify-center">
                <User className="w-4 h-4 text-white" />
              </div>
              <span className="hidden sm:block font-medium text-white">{user?.full_name}</span>
              <ChevronDown className="w-4 h-4 text-voxera-blue-light hidden sm:block" />
            </button>

            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-48 glass-strong rounded-lg shadow-lg py-1 animate-fade-in">
                <div className="px-4 py-2 border-b border-voxera-blue/20">
                  <p className="font-medium text-white">{user?.full_name}</p>
                  <p className="text-xs text-voxera-blue-light capitalize">{user?.role}</p>
                </div>
                <button className="w-full px-4 py-2 text-left text-sm text-voxera-blue-light hover:bg-voxera-blue/10">
                  Profile
                </button>
                <button className="w-full px-4 py-2 text-left text-sm text-voxera-blue-light hover:bg-voxera-blue/10">
                  Settings
                </button>
                <hr className="my-1 border-voxera-blue/20" />
                <button
                  onClick={logout}
                  className="w-full px-4 py-2 text-left text-sm text-red-400 hover:bg-red-500/10"
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export function MainLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-voxera-navy">
      <Sidebar />
      <div className={clsx('transition-all duration-300', sidebarCollapsed ? 'lg:ml-20' : 'lg:ml-64')}>
        <Header />
        <main className={clsx('pt-16 min-h-screen transition-all duration-300', sidebarCollapsed ? 'lg:ml-20' : 'lg:ml-64')}>
          <div className="p-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

export function LoginLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-voxera-navy flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-voxera-blue to-voxera-violet flex items-center justify-center">
            <Mic className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white">VOXERA AI</h1>
          <p className="text-voxera-blue-light mt-2">Enterprise Voice Support Platform</p>
        </div>
        <div className="glass-strong rounded-2xl p-8">
          {children}
        </div>
      </div>
    </div>
  );
}