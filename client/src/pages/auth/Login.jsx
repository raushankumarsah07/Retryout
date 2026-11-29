import { ArrowRight, Sparkles } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useSearchParams } from 'react-router-dom';
import { AuthShell } from '../../components/auth/AuthShell.jsx';
import { Field, PasswordField } from '../../components/auth/Field.jsx';
import { GoogleButton } from '../../components/auth/GoogleButton.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useMeta } from '../../context/MetaContext.jsx';
import { usePageTitle } from '../../hooks/usePageTitle.js';
import { getErrorMessage } from '../../lib/api.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  usePageTitle('Log in');
  const { login } = useAuth();
  const { features } = useMeta();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const next = params.get('next');

  const update = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((x) => ({ ...x, [key]: undefined }));
  };

  const validate = (values) => {
    const errs = {};
    if (!EMAIL_RE.test(values.email.trim())) errs.email = 'Enter a valid email address.';
    if (!values.password) errs.password = 'Enter your password.';
    return errs;
  };

  const doLogin = async (values) => {
    const errs = validate(values);
    setErrors(errs);
    setFormError('');
    if (Object.keys(errs).length) return;
    setLoading(true);
    try {
      const user = await login(values.email.trim(), values.password);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}! Ready to retry?`);
    } catch (err) {
      setFormError(getErrorMessage(err, 'Login failed. Please retry.'));
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    doLogin(form);
  };

  const useDemo = () => {
    const demo = { email: features.demo.email, password: features.demo.password };
    setForm(demo);
    doLogin(demo);
  };

  return (
    <AuthShell title="Welcome back" subtitle="Log in to pick up where your last attempt left off.">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@college.edu"
          value={form.email}
          onChange={update('email')}
          error={errors.email}
          data-autofocus
        />
        <PasswordField
          label="Password"
          autoComplete="current-password"
          placeholder="Your password"
          value={form.password}
          onChange={update('password')}
          error={errors.password}
        />
        {formError && (
          <p className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger-fg" role="alert">
            {formError}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Log in <ArrowRight size={18} aria-hidden="true" />
        </Button>
      </form>

      {features?.demo && (
        <button
          type="button"
          onClick={useDemo}
          disabled={loading}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-primary/40 px-4 py-2.5 text-sm font-medium text-primary-fg transition hover:bg-primary/10 disabled:opacity-50"
        >
          <Sparkles size={16} aria-hidden="true" /> Explore with the demo account
        </button>
      )}

      <GoogleButton text="signin_with" />

      <p className="mt-6 text-center text-sm text-muted">
        New to Retryout?{' '}
        <Link to={`/signup${next ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-primary-fg hover:underline">
          Create a free account
        </Link>
      </p>
    </AuthShell>
  );
}
