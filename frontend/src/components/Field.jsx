export default function Field({
  label,
  htmlFor,
  error,
  hint,
  hideLabel = false,
  className = '',
  children,
}) {
  return (
    <div className={className}>
      <label
        htmlFor={htmlFor}
        className={
          hideLabel
            ? 'sr-only'
            : 'mb-1.5 block text-sm font-medium text-body'
        }
      >
        {label}
      </label>
      {children}
      {error ? (
        <p
          id={`${htmlFor}-error`}
          role="alert"
          className="mt-1.5 text-[13px] font-medium text-danger"
        >
          {error}
        </p>
      ) : hint ? (
        <p id={`${htmlFor}-hint`} className="mt-1.5 text-[13px] text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
