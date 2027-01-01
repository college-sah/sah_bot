export default function BrandLogo({ size = 32 }) {
  return (
    <div
      className="brand-logo"
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.3) }}
      aria-hidden="true"
    >
      <svg
        width={Math.round(size * 0.6)}
        height={Math.round(size * 0.6)}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M12 2.5C12.35 7.45 16.55 11.65 21.5 12C16.55 12.35 12.35 16.55 12 21.5C11.65 16.55 7.45 12.35 2.5 12C7.45 11.65 11.65 7.45 12 2.5Z"
          fill="currentColor"
        />
        <circle cx="18.5" cy="5.5" r="1.6" fill="currentColor" opacity="0.85" />
      </svg>
    </div>
  );
}
