"use client";

import { useEffect } from "react";

export default function Error({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error("[App Error]", error);
  }, [error]);
  return (
    <div className="flex-1 flex flex-col justify-center items-start w-full px-6 pl-36 md:pl-80">
      <div className="flex flex-col items-start w-full max-w-md gap-6">
        {/* <Text variant="overline" color="muted">
          Error
        </Text>
        <Text variant="h2" className="tracking-tight leading-[1.15] -mt-2">
          Something <br /> went wrong.
        </Text>
        <Text variant="body-sm" color="muted" className="max-w-70 -mt-2">
          We encountered an unexpected issue while loading this page. Please try again.
        </Text>
        <div className="flex items-center gap-3 pt-2 w-full">
          <Button
            variant="primary"
            onClick={() => unstable_retry()}
            className="rounded-full px-6 h-10 text-sm font-500"
          >
            Try again
          </Button>
        </div> */}
      </div>
    </div>
  );
}
