import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AlertCircle, ChevronDown, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage, getFieldErrors } from '../api/client';
import { getCommunityOptions, safeNextPath } from '../constants';
import usePageTitle from '../hooks/usePageTitle';
import Field from '../components/Field';
import Button from '../components/Button';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const KNOWN_FIELDS = ['name', 'email', 'password', 'community'];

export default function SignupPage() {
  usePageTitle('Sign up');
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const rawNext = searchParams.get('next');
  const next = safeNextPath(rawNext);
  const loginQuery =
    rawNext && next !== '/' ? `?next=${encodeURIComponent(next)}` : '';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [community, setCommunity] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function validate() {
    const nextErrors = {};
    const cleanName = name.trim();
    const cleanEmail = email.trim();

    if (!cleanName) {
      nextErrors.name = 'Name is required';
    } else if (cleanName.length < 2) {
      nextErrors.name = 'Name must be at least 2 characters';
    } else if (cleanName.length > 60) {
      nextErrors.name = 'Name must be at most 60 characters';
    }

    if (!cleanEmail) {
      nextErrors.email = 'Email is required';
    } else if (!EMAIL_PATTERN.test(cleanEmail)) {
      nextErrors.email = 'Enter a valid email address';
    }

    if (!password) {
      nextErrors.password = 'Password is required';
    } else if (password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters';
    } else if (new TextEncoder().encode(password).length > 72) {
      nextErrors.password = 'Password must be at most 72 bytes long';
    }

    if (!community) {
      nextErrors.community = 'Choose your community';
    }
    return nextErrors;
  }

  function clearError(field) {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    const nextErrors = validate();
    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await signup({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        community,
      });
      toast.success('Account created. Welcome to ShareHub!');
      navigate(next, { replace: true });
    } catch (error) {
      const code = error.response?.data?.error?.code;
      const status = error.response?.status;
      if (code === 'EMAIL_ALREADY_REGISTERED' || status === 409) {
        setErrors((prev) => ({ ...prev, email: 'Email already registered' }));
      } else if (status === 422) {
        const fieldErrors = getFieldErrors(error);
        const mapped = {};
        for (const [field, message] of Object.entries(fieldErrors)) {
          if (KNOWN_FIELDS.includes(field)) mapped[field] = message;
        }
        if (Object.keys(mapped).length > 0) {
          setErrors(mapped);
        } else {
          setFormError(getErrorMessage(error));
        }
      } else {
        setFormError(getErrorMessage(error));
      }
    } finally {
      setSubmitting(false);
    }
  }

  const inputState = (field) => ({
    'aria-invalid': errors[field] ? 'true' : 'false',
    'aria-describedby': errors[field] ? `signup-${field}-error` : undefined,
    className: `input-pill ${errors[field] ? 'input-error' : ''}`,
  });

  return (
    <div>
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight text-ink">
          Create your account
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          Join your community and start sharing
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <Field label="Name" htmlFor="signup-name" error={errors.name}>
          <input
            id="signup-name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Full name"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              clearError('name');
            }}
            {...inputState('name')}
          />
        </Field>

        <Field label="Email" htmlFor="signup-email" error={errors.email}>
          <input
            id="signup-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              clearError('email');
            }}
            {...inputState('email')}
          />
        </Field>

        <Field
          label="Password"
          htmlFor="signup-password"
          error={errors.password}
          hint="Use at least 8 characters."
        >
          <div className="relative">
            <input
              id="signup-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                clearError('password');
              }}
              {...inputState('password')}
              aria-describedby={
                errors.password
                  ? 'signup-password-error'
                  : 'signup-password-hint'
              }
              className={`input-pill pr-12 ${errors.password ? 'input-error' : ''}`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted transition hover:bg-panel hover:text-body"
            >
              {showPassword ? (
                <EyeOff size={18} aria-hidden="true" />
              ) : (
                <Eye size={18} aria-hidden="true" />
              )}
            </button>
          </div>
        </Field>

        <Field label="Community" htmlFor="signup-community" error={errors.community}>
          <div className="relative">
            <select
              id="signup-community"
              name="community"
              value={community}
              onChange={(event) => {
                setCommunity(event.target.value);
                clearError('community');
              }}
              {...inputState('community')}
              className={`input-pill cursor-pointer appearance-none pr-10 ${
                errors.community ? 'input-error' : ''
              } ${community ? 'text-body' : 'text-muted'}`}
            >
              <option value="" disabled>
                Select your community
              </option>
              {getCommunityOptions().map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <ChevronDown
              size={17}
              className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
          </div>
        </Field>

        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-2xl border border-danger/20 bg-red-50 px-4 py-3 text-sm font-medium text-danger"
          >
            <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <Button
          type="submit"
          variant="black"
          size="lg"
          loading={submitting}
          className="mt-2 w-full"
        >
          {submitting ? 'Creating account...' : 'Sign Up'}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{' '}
        <Link
          to={`/login${loginQuery}`}
          className="font-bold text-ink underline underline-offset-4 transition hover:text-primary"
        >
          Log In
        </Link>
      </p>
    </div>
  );
}
