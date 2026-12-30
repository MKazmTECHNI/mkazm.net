import { quotes } from "@/lib/quotes";
import Rating from "../../rating";

export const dynamicParams = false;
export const generateStaticParams = () => quotes.map(({ id }) => ({ quote: id }));

const find = async (params) => {
  const { quote } = await params;
  return quotes.find(({ id }) => id === quote);
};

export async function generateMetadata({ params }) {
  const { text, credit, thoughts, path } = await find(params);
  return {
    title: text.length > 60 ? `${text.slice(0, 57).trim()}…` : text,
    description: [`“${text}”`, credit, thoughts].filter(Boolean).join(" · "),
    alternates: { canonical: path },
  };
}

export default async function Quote({ params }) {
  const { text, credit, rating, thoughts, lang, isDrawn } = await find(params);
  const isLong = thoughts.length > 260;
  return (
    <article className="appear">
      <h1 className={isDrawn ? "drawn" : text.length < 60 ? "words short" : "words"} lang={lang}>
        {text}
      </h1>
      {(credit || rating > 0) && (
        <p className="credit">
          {credit}
          <Rating value={rating} />
        </p>
      )}
      {thoughts && (
        <p className={isLong ? "thoughts long" : "thoughts"} tabIndex={isLong ? 0 : undefined}>
          {thoughts}
        </p>
      )}
    </article>
  );
}
