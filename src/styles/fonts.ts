import { Be_Vietnam_Pro, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";

export const fontSans = Be_Vietnam_Pro({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin", "vietnamese"],
  variable: "--font-sans",
  display: "swap",
  preload: true,
  fallback: ["system-ui", "-apple-system", "sans-serif"],
});

export const fontHeading = Plus_Jakarta_Sans({
  weight: ["600", "700", "800"],
  subsets: ["latin", "vietnamese"],
  variable: "--font-heading",
  display: "swap",
  preload: true,
  fallback: ["var(--font-sans)", "system-ui", "sans-serif"],
});

export const fontMono = JetBrains_Mono({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
  preload: false,
  fallback: ["ui-monospace", "SFMono-Regular", "monospace"],
});

export const fontVariables = `${fontSans.variable} ${fontHeading.variable} ${fontMono.variable}`;

//local font
// import localFont from "next/font/local";
// export const fontHeading = localFont({
//   src: [
//     {
//       path: "../assets/fonts/svn-averta-regular.woff2",
//       weight: "400",
//       style: "normal",
//     },
//     {
//       path: "../assets/fonts/svn-averta-bold.woff2",
//       weight: "700",
//       style: "normal",
//     },
//   ],
//   variable: "--font-heading", // 👈 2. GIỮ NGUYÊN TÊN BIẾN NÀY
//   display: "swap",
//   preload: true,
//   fallback: ["var(--font-sans)", "system-ui", "sans-serif"],
// });

// export const fontVariables = `${fontSans.variable} ${fontHeading.variable} ${fontMono.variable}`;
