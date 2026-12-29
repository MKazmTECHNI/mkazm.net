import Link from "next/link";

const projects = [
  {
    name: "technigram",
    about: "image gallery and sharing",
    url: "https://technigram.mkazm.net",
  },
  {
    name: "notewall",
    about: "a wall of sticky notes",
    url: "https://notewall.mkazm.net",
  },
  {
    name: "iou",
    about: "keeps track of who owes what",
    url: "https://iou.mkazm.net",
  },
];

// A cargo boat whose sail is a link: four strips of cloth with the name on it.
// The sail stretches to fit whatever is written on it.
export function Sail({ name, about, url }) {
  return (
    <div className="sail">
      <Link href={url}>
        <svg viewBox="0 0 100 200" preserveAspectRatio="none" aria-hidden="true">
          <path
            className="cloth"
            d="M3 3Q50 0 97 3Q103 95 98 190q-12 10-24 0q-12 10-24 0q-12 10-24 0q-12 10-24 0Q-3 95 3 3Z"
          />
          <path className="yard" d="M-5 3Q50 -1 105 3" />
          <path
            className="seams"
            d="M26.5 2.5Q24 95 26 190M50 1.5V190M73.5 2.5Q76 95 74 190"
          />
        </svg>
        <strong>{name}</strong> <span>{about}</span>
      </Link>
      <svg viewBox="0 0 120 64" aria-hidden="true">
        <path className="rope" d="M16 0L8 13M104 0L114 10" />
        <path
          className="wood"
          d="M2 10Q30 23 62 23Q94 23 118 6L110 28Q107 34 99 34H22Q14 34 10 27Z"
        />
        <path className="rail" d="M2 10Q30 23 62 23Q94 23 118 6" />
        <path className="reflection" d="M18 40H102M28 46H70M80 46H96M40 52H88M52 58H72" />
      </svg>
    </div>
  );
}

export default function Sails() {
  return (
    <ul className="sails">
      {projects.map((project) => (
        <li key={project.name}>
          <Sail {...project} />
        </li>
      ))}
    </ul>
  );
}
