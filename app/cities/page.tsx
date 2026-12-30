import { permanentRedirect } from "next/navigation";

/** The list of cities is the homepage. */
export default function Cities() {
  permanentRedirect("/");
}
