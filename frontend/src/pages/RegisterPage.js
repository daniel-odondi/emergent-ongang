import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';

const RegisterPage = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'member'
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await register(
      formData.name,
      formData.email,
      formData.password,
      formData.phone,
      formData.role
    );
    
    if (result.success) {
      navigate('/dashboard');
    } else {
      setError(result.error);
    }
    setLoading(false);
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:block lg:w-1/2 relative">
        <img
          src="https://images.unsplash.com/photo-1759485683311-0bcfa34eb6b3?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2ODh8MHwxfHNlYXJjaHwxfHxhYnN0cmFjdCUyMG1pbmltYWxpc3QlMjBzYW5kJTIwdGV4dHVyZXxlbnwwfHx8fDE3NzU1Njc0MDd8MA&ixlib=rb-4.1.0&q=85"
          alt="Abstract sand texture"
          className="w-full h-full object-cover"
        />
      </div>

      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center">
            <h1 className="font-heading text-4xl sm:text-5xl tracking-tight leading-none text-text-primary mb-3">
              Join Us
            </h1>
            <p className="text-base leading-relaxed text-text-secondary">
              Create your Ong'ang' Alumni account
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-text-primary">
                Full Name
              </Label>
              <Input
                id="name"
                data-testid="register-name-input"
                type="text"
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                required
                className="bg-background-paper border-border focus:ring-2 focus:ring-primary/20 focus:border-primary rounded-lg"
                placeholder="John Doe"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="text-text-primary">
                Email Address
              </Label>
              <Input
                id="email"
                data-testid="register-email-input"
                type="email"
                value={formData.email}
                onChange={(e) => handleChange('email', e.target.value)}
                required
                className="bg-background-paper border-border focus:ring-2 focus:ring-primary/20 focus:border-primary rounded-lg"
                placeholder="your@email.com"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone" className="text-text-primary">
                Phone Number
              </Label>
              <Input
                id="phone"
                data-testid="register-phone-input"
                type="tel"
                value={formData.phone}
                onChange={(e) => handleChange('phone', e.target.value)}
                className="bg-background-paper border-border focus:ring-2 focus:ring-primary/20 focus:border-primary rounded-lg"
                placeholder="+254700000000"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-text-primary">
                Password
              </Label>
              <Input
                id="password"
                data-testid="register-password-input"
                type="password"
                value={formData.password}
                onChange={(e) => handleChange('password', e.target.value)}
                required
                className="bg-background-paper border-border focus:ring-2 focus:ring-primary/20 focus:border-primary rounded-lg"
                placeholder="••••••••"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="role" className="text-text-primary">
                Role
              </Label>
              <Select value={formData.role} onValueChange={(value) => handleChange('role', value)}>
                <SelectTrigger data-testid="register-role-select" className="bg-background-paper border-border rounded-lg">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="member" data-testid="role-member-option">Member</SelectItem>
                  <SelectItem value="treasurer" data-testid="role-treasurer-option">Treasurer</SelectItem>
                  <SelectItem value="admin" data-testid="role-admin-option">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {error && (
              <div data-testid="register-error" className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                {error}
              </div>
            )}

            <Button
              type="submit"
              data-testid="register-submit-button"
              disabled={loading}
              className="w-full bg-primary text-white hover:bg-primary-hover font-medium rounded-lg px-4 py-2 transition-all duration-200"
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </Button>
          </form>

          <p className="text-center text-sm text-text-secondary">
            Already have an account?{' '}
            <Link
              to="/login"
              data-testid="login-link"
              className="text-primary hover:text-primary-hover font-medium"
            >
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;