import { redirect } from "next/navigation";

export default function LegacyPantryRedirect() {
  redirect("/matches");
}
