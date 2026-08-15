// Values are the validated defaults from the dataviz skill's reference palette
// (references/palette.md). Swap these to re-theme; re-run the validator if you do.

export const categorical = {
  blue: { light: "#2a78d6", dark: "#3987e5" }, // slot 1 — spending
  orange: { light: "#eb6834", dark: "#d95926" }, // slot 2 — income
};

// Sequential blue ramp, light -> dark, for magnitude (category spend ranking)
export const sequentialBlue = [
  "#cde2fb",
  "#9ec5f4",
  "#6da7ec",
  "#3987e5",
  "#2a78d6",
  "#256abf",
  "#1c5cab",
  "#184f95",
];

export const chrome = {
  surface: { light: "#fcfcfb", dark: "#1a1a19" },
  primaryInk: { light: "#0b0b0b", dark: "#ffffff" },
  secondaryInk: { light: "#52514e", dark: "#c3c2b7" },
  mutedInk: { light: "#898781", dark: "#898781" },
  gridline: { light: "#e1e0d9", dark: "#2c2c2a" },
  baseline: { light: "#c3c2b7", dark: "#383835" },
  successText: { light: "#006300", dark: "#0ca30c" },
};
