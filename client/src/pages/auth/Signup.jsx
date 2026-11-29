import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useSearchParams } from 'react-router-dom';
import { AuthShell } from '../../components/auth/AuthShell.jsx';
import { Field, PasswordField, PasswordStrength, passwordChecks } from '../../components/auth/Field.jsx';
import { GoogleButton } from '../../components/auth/GoogleButton.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { usePageTitle } from '../../hooks/usePageTitle.js';
import { celebrate } from '../../lib/confetti.js';
import { getErrorMessage } from '../../lib/api.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Signup() {
  usePageTitle('Create account');
  const { signup } = useAuth();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ name: '', email: '', college: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const next = params.get('next');

  const update = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((x) => ({ ...x, [key]: undefined }));
  };

  const validate = () => {
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Tell us your name (at least 2 characters).';
    if (!EMAIL_RE.test(form.email.trim())) errs.email = 'Enter a valid email address.';
    if (!passwordChecks(form.password).every((c) => c.ok)) errs.password = 'Use 8+ characters with at least one letter and one number.';
    return errs;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    setFormError('');
    if (Object.keys(errs).length) return;
    setLoading(true);
    try {
      const user = await signup({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        college: form.college.trim() || undefined,
      });
      celebrate({ intensity: 0.7 });
      toast.success(`Welcome to Retryout, ${user.name.split(' ')[0]}! Your first attempt starts now.`);
    } catch (err) {
      setFormError(getErrorMessage(err, 'Sign up failed. Please retry.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Start retrying" subtitle="Create your free account. Failing is allowed here; quitting isn't.">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <Field label="Full name" autoComplete="name" placeholder="Aarav Mehta" value={form.name} onChange={update('name')} error={errors.name} />
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@college.edu"
          value={form.email}
          onChange={update('email')}
          error={errors.email}
        />
        <Field
          label="College (optional)"
          autoComplete="organization"
          placeholder="Your college or university"
          value={form.college}
          onChange={update('college')}
        />
        <div>
          <PasswordField
            label="Password"
            autoComplete="new-password"
            placeholder="Create a password"
            value={form.password}
            onChange={update('password')}
            error={errors.password}
          />
          <PasswordStrength password={form.password} />
        </div>
        {formError && (
          <p className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger-fg" role="alert">
            {formError}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Create account <ArrowRight size={18} aria-hidden="true" />
        </Button>
      </form>

      <GoogleButton text="signup_with" />

      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{' '}
        <Link to={`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-primary-fg hover:underline">
          Log in
        </Link>
      </p>
    </AuthShell>
  );
}
