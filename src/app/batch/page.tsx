import { redirect } from "next/navigation";

export default function LegacyBatchRedirect() {
  redirect("/meetups");
}
