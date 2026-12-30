import { projects } from "@/lib/projects";
import ProjectList from "./project-list";

// The list stays where it is while one goes from project to project.
export default function WorkLayout({ children }) {
  return (
    <div className="appear">
      <ProjectList projects={projects.map(({ name, path }) => ({ name, path }))} />
      {children}
    </div>
  );
}
