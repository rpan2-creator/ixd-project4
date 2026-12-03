import { Suspense } from "react";
import { Studio } from "./Studio";

export const metadata = { title: "Build Studio · OFFSET" };

export default function Page() {
  return (
    <Suspense>
      <Studio />
    </Suspense>
  );
}
