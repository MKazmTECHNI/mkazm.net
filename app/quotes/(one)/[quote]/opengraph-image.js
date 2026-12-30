import { ImageResponse } from "next/og";
import { createCity } from "@/app/swarm/city";
import { write } from "@/app/swarm/pen";
import { quotes } from "@/lib/quotes";

// The picture that shows up next to a link to a quote: written with dots over
// the city, like on the site, but drawn once while the site is being built.

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "The quote, written with small lights over a city at night";

export const dynamicParams = false;
export const generateStaticParams = () => quotes.map(({ id }) => ({ quote: id }));

// Red, green and blue make white together. In the words they miss each other by
// a hair.
const LIGHTS = [
  { color: "#ff2112", share: "r", off: [-1.4, 0.5] },
  { color: "#12ff4d", share: "g", off: [0.2, -1.2] },
  { color: "#2b42ff", share: "b", off: [1.3, 0.8] },
];
const SKYLINE = 500;

export default async function Picture({ params }) {
  const { quote } = await params;
  const { text, isDrawn } = quotes.find(({ id }) => id === quote);
  const { width, height } = size;

  const { walls, windows } = createCity({ width, top: SKYLINE, bottom: height, phone: false });
  const { dots, spacing } = isDrawn ? write(text, { width: 1040, height: 420, largest: 128 }) : { dots: [] };
  const words = dots.map((dot) => {
    const radius = dot.size * spacing * 0.56;
    return { x: width / 2 + dot.x, y: SKYLINE / 2 + dot.y, r: radius, g: radius, b: radius };
  });

  const houses = [...walls]
    .sort((a, b) => a.near - b.near)
    .map(({ x, y, width, near }) => `<rect x="${x}" y="${y}" width="${width}" height="200" fill="${near ? "#0e0f17" : "#09090f"}"/>`);
  const lights = LIGHTS.map(({ color, share, off: [left, top] }) => {
    const circle = (x, y, radius) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${radius.toFixed(2)}"/>`;
    const circles = [
      ...windows.map((dot) => circle(dot.x, dot.y, dot[share])),
      ...words.map((dot) => circle(dot.x + left, dot.y + top, dot[share])),
    ];
    return `<g fill="${color}" style="mix-blend-mode:screen">${circles.join("")}</g>`;
  });
  const drawing = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#06060a"/>${houses.join("")}${lights.join("")}</svg>`;

  return new ImageResponse(
    <img src={`data:image/svg+xml;base64,${Buffer.from(drawing).toString("base64")}`} width={width} height={height} alt="" />,
    size,
  );
}
