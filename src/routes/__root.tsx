import { createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import { ThemeProvider } from "@/lib/provider/theme-provider";
import { getThemeServerFn } from "@/lib/theme";

import "@fontsource-variable/public-sans";
import "@fontsource-variable/jetbrains-mono";

import appCss from "../styles.css?url";

export const Route = createRootRoute({
  head: ({ loaderData }) => {
    const theme = loaderData as "light" | "dark" | undefined;
    return {
      meta: [
        {
          charSet: "utf-8",
        },
        {
          name: "viewport",
          content: "width=device-width, initial-scale=1",
        },
        {
          name: "theme-color",
          content: theme === "dark" ? "#0a0a0a" : "#ffffff",
        },
        {
          title: "Just a Pixel Generator",
        },
      ],
      links: [
        {
          rel: "stylesheet",
          href: appCss,
        },
      ],
    };
  },
  loader: () => getThemeServerFn(),
  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
  const theme = Route.useLoaderData();
  return (
    <html data-theme={theme} lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body className="flex min-h-screen flex-col items-center">
        <ThemeProvider theme={theme}>
          <main className="mx-auto my-2 w-full max-w-400 grow px-4 xl:my-4 xl:px-25">
            {children}
          </main>
        </ThemeProvider>
        <Scripts />
      </body>
    </html>
  );
}
