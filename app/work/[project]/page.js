import { projects } from "@/lib/projects";

export const dynamicParams = false;
export const generateStaticParams = () => projects.map(({ id }) => ({ project: id }));

const find = async (params) => {
  const { project } = await params;
  return projects.find(({ id }) => id === project);
};

export async function generateMetadata({ params }) {
  const { name, about, path, shape } = await find(params);
  return {
    title: name,
    description: about,
    alternates: { canonical: path },
    // without a shape it keeps the picture of the homepage
    ...(shape && { openGraph: { siteName: "mkazm", type: "website", images: `/share/${shape}.png` } }),
  };
}

export default async function Project({ params }) {
  const { name, about, link, closed } = await find(params);
  return (
    <div className="row appear">
      <h1 className="unseen">{name}</h1>
      <p>{about}</p>
      {link ? (
        <a href={link} className="button" target="_blank" rel="noopener">
          Open
        </a>
      ) : (
        closed && <p className="closed">{closed}</p>
      )}
    </div>
  );
}
