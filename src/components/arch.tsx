/** Decorative dental arch for the sign-in screen: the upper and lower jaw as a dentist charts them. */
export function Arch({ className }: { className?: string }) {
  const size = [15, 13, 15, 16, 16, 21, 21, 19];
  const arch = (upper: boolean) => [-1, 1].flatMap((side) => {
    let t = 0.085;
    return size.map((s, i) => {
      const a = t * Math.PI * 0.5;
      t += s / 152;
      const x = 200 + side * Math.sin(a) * 150;
      const y = upper ? 190 - Math.cos(a) * 165 : 250 + Math.cos(a) * 165;
      const rot = side * (upper ? 1 : -1) * (a * 180) / Math.PI;
      const lit = (upper && side === 1 && i === 5) || (!upper && side === -1 && i === 3);
      const w = s * 1.62, h = i < 3 ? 19 : i < 5 ? 24 : 30;
      return <rect key={`${upper}${side}${i}`} x={(x - w / 2).toFixed(2)} y={(y - h / 2).toFixed(2)} width={w.toFixed(2)} height={h} rx={i < 3 ? 7 : 9} transform={`rotate(${rot.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)})`} fill={lit ? "#0c8f86" : "#143c4e"} stroke={lit ? "#7fd1c8" : "#3b6679"} strokeWidth="1.5" />;
    });
  });
  return <svg viewBox="0 0 400 440" className={className} aria-hidden>{arch(true)}{arch(false)}</svg>;
}
