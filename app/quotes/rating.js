// Ten dots, as many of them lit as the quote got.
export default function Rating({ value }) {
  if (!value) return null;
  return (
    <span className="rating" role="img" aria-label={`${value} out of 10`}>
      {Array.from({ length: 10 }, (_, i) => (
        <i key={i} className={i < value ? "lit" : undefined} />
      ))}
    </span>
  );
}
