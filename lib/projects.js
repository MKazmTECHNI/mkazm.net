import saved from "@/content/projects.json";
import { withIds } from "./slug";
import { tidy } from "./tidy";

export const projects = withIds(saved, ({ name }) => name).map(({ about, closed, ...project }) => ({
  ...project,
  about: tidy(about),
  closed: tidy(closed),
  path: `/work/${project.id}`,
}));
