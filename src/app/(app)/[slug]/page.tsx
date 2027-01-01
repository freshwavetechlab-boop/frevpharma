import { Suspense } from "react";
import PublicSite, { PublicSkeleton } from "@/components/public/public-site";

export default function PharmacySitePage({ params }: PageProps<"/[slug]">) {
  return (
    <Suspense fallback={<PublicSkeleton />}>
      {params.then(({ slug }) => (
        <PublicSite key={slug} slug={slug.toLowerCase()} />
      ))}
    </Suspense>
  );
}
