// The shower hitting the river. Stepping by 62 and 73 out of 100 spreads the
// drops over the water without them lining up.
export default function Ripples() {
  return (
    <div className="ripples" aria-hidden="true">
      {Array.from({ length: 14 }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${(i * 62 + 12) % 100}%`,
            top: `${(i * 73 + 4) % 100}%`,
            animationDelay: `${-1700 * i}ms`,
          }}
        />
      ))}
    </div>
  );
}
