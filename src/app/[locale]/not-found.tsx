
// import notFoundImg from "@/public/images/not-found.png";
// import { Text } from "@/src/components/ui/text";
// import { AppFooter } from "@/src/components/common/footer";
// import { ROUTES } from "@/src/routers";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Two-column layout */}
      <main className="flex-1 flex items-center max-w-6xl mx-auto w-full px-8 sm:px-12 lg:px-16 gap-8">
        {/* Left — text content */}
        {/* <div className="flex flex-col items-start max-w-sm w-full gap-6 -mt-14.25">
          <Text variant="overline" color="muted">
            404
          </Text>

          <Text variant="h1" className="tracking-tight leading-[1.15] -mt-2">
            Page not <br /> found.
          </Text>

          <Text variant="body-sm" color="muted" className="max-w-65 -mt-2">
            This page doesn&apos;t exist or may have been removed. Try heading back to the homepage.
          </Text>

          <div className="flex items-center gap-3 pt-2">
            <Link
              href={APP_ROUTES.feed.home.buildPath()}
              className="inline-flex items-center justify-center rounded-full bg-foreground px-6 h-10 text-sm font-500 text-background hover:opacity-75 active:scale-[0.97] transition-all duration-150"
            >
              Return home
            </Link>
            <Link
              href="javascript:history.back()"
              className="inline-flex items-center justify-center rounded-full border border-border px-6 h-10 text-sm font-500 text-foreground hover:bg-accent active:scale-[0.97] transition-all duration-150"
            >
              Go back
            </Link>
          </div>
        </div> */}

        {/* Right — illustration with blend trick for light/dark modes */}
        <div className="hidden md:flex flex-1 items-center justify-center -mt-14.25 select-none pointer-events-none">
          {/* <Image
            src={notFoundImg}
            alt="Page not found illustration"
            className="w-full max-w-md object-contain mix-blend-multiply dark:invert dark:mix-blend-screen"
            priority
          /> */}
        </div>
      </main>

      {/* <AppFooter /> */}
    </div>
  );
}
