import { cn } from "@/lib/utils";
export function LogoMark({ size = 32, className, src }: { size?: number; className?: string; src?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (src) return <img src={src} alt="" width={size} height={size} className={cn("shrink-0 rounded-lg object-contain", className)} style={{ width: size, height: size }} />;
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={cn("shrink-0", className)} aria-hidden>
      <rect width="32" height="32" rx="9" fill="#0b7a73" />
      <path d="M11 7.500c-2.900 0-4.700 2.200-4.700 5.200 0 2.600 1.100 3.900 1.600 6.200.5 2.500.7 5.800 2.500 5.800 2.100 0 1.700-5.700 5.600-5.700s3.500 5.700 5.600 5.700c1.800 0 2-3.300 2.500-5.800.5-2.300 1.600-3.600 1.600-6.200 0-3-1.800-5.200-4.700-5.200-2 0-3.200 1-5 1s-3-1-5-1z" fill="#fff" />
      <circle cx="20.300" cy="12.600" r="2.100" fill="#a6dcd5" />
    </svg>
  );
}
