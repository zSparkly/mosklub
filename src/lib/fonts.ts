import { Anybody, Archivo, Chakra_Petch, IBM_Plex_Mono } from "next/font/google";

export const displayFont = Anybody({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-display",
  display: "swap",
});

export const bodyFont = Archivo({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

export const monoFont = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-mono",
  display: "swap",
});

/** Só a marca (texto "mosKlub"), no estilo itálico do banner da mosKa. */
export const brandFont = Chakra_Petch({
  subsets: ["latin"],
  weight: ["700"],
  style: ["italic"],
  variable: "--font-brand",
  display: "swap",
});

export const fontVariables = `${displayFont.variable} ${bodyFont.variable} ${monoFont.variable} ${brandFont.variable}`;
