import { Suspense } from "react";
import { Discover } from "./Discover";

export default function Page() {
  return (
    <Suspense>
      <Discover />
    </Suspense>
  );
}
