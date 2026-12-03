import { Suspense } from "react";
import { Budget } from "./Budget";

export const metadata = { title: "Budget & next step · OFFSET" };

export default function Page() {
  return (
    <Suspense>
      <Budget />
    </Suspense>
  );
}
