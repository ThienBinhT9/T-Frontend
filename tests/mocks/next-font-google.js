const createFontMock = (name) => (options = {}) => ({
  className: `font-${name.toLowerCase().replace(/_/g, "-")}-mock`,
  variable: options.variable || `--font-${name.toLowerCase().replace(/_/g, "-")}`,
  style: { fontFamily: name.replace(/_/g, " ") },
});

const fontMockProxy = new Proxy(
  {},
  {
    get: (_, prop) => createFontMock(String(prop)),
  }
);

export default fontMockProxy;
export const Be_Vietnam_Pro = createFontMock("Be_Vietnam_Pro");
export const Plus_Jakarta_Sans = createFontMock("Plus_Jakarta_Sans");
export const JetBrains_Mono = createFontMock("JetBrains_Mono");
export const Geist = createFontMock("Geist");
export const Geist_Mono = createFontMock("Geist_Mono");
