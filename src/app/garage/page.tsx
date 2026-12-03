import { Suspense } from "react";
import { Garage } from "./Garage";

export const metadata = { title: "My Garage · OFFSET" };

export default function Page() {
  return (
    <Suspense>
      <Garage />
    </Suspense>
  );
}
