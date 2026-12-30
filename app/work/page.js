import { redirect } from "next/navigation";
import { projects } from "@/lib/projects";

export default function Work() {
  redirect(projects[0].path);
}
