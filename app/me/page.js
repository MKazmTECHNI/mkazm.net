export const metadata = {
  title: "Me",
  alternates: { canonical: "/me" },
};

export default function Me() {
  return (
    <div className="me appear">
      <h1 className="unseen">Me</h1>
      <p>
        I believe learning should be messy: jump between fields, connect dots that don’t seem to connect, and build
        things just because they’re cool.
      </p>
      <p className="quiet">Physics, compsci, literature, philosophy, robotics, music, anime.</p>
      <a href="https://github.com/MKazmTECHNI" className="button" target="_blank" rel="noopener">
        GitHub
      </a>
    </div>
  );
}
