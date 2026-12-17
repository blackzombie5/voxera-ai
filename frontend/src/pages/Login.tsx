import React, { useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Card, Input, Button, Alert, Spinner } from '../components/UI';
import { Mic, Lock, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { clsx } from 'clsx';

export function Login() {
  const { login, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      await login({ email, password });
      navigate('/dashboard');
    } catch (err: any) {
      const message = err.response?.data?.detail || err.message || 'Login failed. Please check your credentials.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [email, password, login, navigate]);

  const handleDemoLogin = useCallback(async (role: 'admin' | 'operator' | 'viewer') => {
    setError(null);
    setIsLoading(true);

    const credentials = {
      admin: { email: 'admin@voxera.ai', password: 'admin123' },
      operator: { email: 'operator@voxera.ai', password: 'operator123' },
      viewer: { email: 'viewer@voxera.ai', password: 'viewer123' },
    }[role];

    try {
      await login(credentials);
      navigate('/dashboard');
    } catch (err: any) {
      const message = err.response?.data?.detail || err.message || 'Demo login failed';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [login, navigate]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-voxera-navy flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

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

        <Card variant="glass" padding="lg">
          <h2 className="text-xl font-semibold text-white mb-6 text-center">Sign In</h2>

          {error && (
            <Alert variant="error" className="mb-4" onClose={() => setError(null)}>
              <AlertCircle className="w-4 h-4" />
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-voxera-blue-light mb-2">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-voxera-blue-light/50">
                  <Lock className="w-5 h-5" />
                </div>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="pl-10"
                  required
                  autoComplete="email"
                  disabled={isLoading}
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-voxera-blue-light mb-2">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-voxera-blue-light/50">
                  <Lock className="w-5 h-5" />
                </div>
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="pl-10 pr-10"
                  required
                  autoComplete="current-password"
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-voxera-blue-light/50 hover:text-white transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={isLoading}
              leftIcon={isLoading ? <Spinner className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
            >
              {isLoading ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          <div className="mt-6 pt-6 border-t border-white/10">
            <p className="text-sm text-voxera-blue-light/60 text-center mb-4">Demo Accounts</p>
            <div className="grid grid-cols-3 gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleDemoLogin('admin')}
                disabled={isLoading}
                className="text-xs py-2"
              >
                Admin
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleDemoLogin('operator')}
                disabled={isLoading}
                className="text-xs py-2"
              >
                Operator
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleDemoLogin('viewer')}
                disabled={isLoading}
                className="text-xs py-2"
              >
                Viewer
              </Button>
            </div>
            <p className="text-xs text-voxera-blue-light/40 text-center mt-3">
              admin@voxera.ai / admin123
            </p>
          </div>
        </Card>

        <p className="text-center text-voxera-blue-light/40 text-sm mt-6">
          VOXERA AI v0.1.0 &copy; 2024
        </p>
      </div>
    </div>
  );
}