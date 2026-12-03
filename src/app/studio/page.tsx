import { Suspense } from "react";
import { Studio } from "./Studio";

export const metadata = { title: "Build in 3D · OFFSET" };

export default function Page() {
  return (
    <Suspense>
      <Studio />
    </Suspense>
  );
}
