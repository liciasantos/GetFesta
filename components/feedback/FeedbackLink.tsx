"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Link "Enviar feedback" que leva a página atual junto (?de=), pra o
 * feedback chegar com o contexto de onde a pessoa estava. */
export default function FeedbackLink({ className, children = "Enviar feedback" }: { className?: string; children?: React.ReactNode }) {
  const pathname = usePathname();
  const de = pathname && pathname !== "/feedback" ? `?de=${encodeURIComponent(pathname)}` : "";
  return (
    <Link href={`/feedback${de}`} className={className}>
      {children}
    </Link>
  );
}
