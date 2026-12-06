export default function BrandLogo({ className = "" }: { className?: string }) {
  return (
    <>
      <img
        src="/pay2.svg"
        alt=""
        aria-hidden="true"
        className={`brand-logo-light object-contain ${className}`}
      />
      <img
        src="/pay1.svg"
        alt=""
        aria-hidden="true"
        className={`brand-logo-dark object-contain ${className}`}
      />
    </>
  );
}
