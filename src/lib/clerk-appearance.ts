import type { ComponentProps } from "react";
import type { SignIn } from "@clerk/nextjs";

type ClerkAppearance = NonNullable<ComponentProps<typeof SignIn>["appearance"]>;

export const clerkAppearance: ClerkAppearance = {
  variables: {
    colorPrimary: "var(--primary)",
    colorBackground: "var(--card)",
    colorText: "#f0f0f0",
    colorTextSecondary: "#a0a0a0",
    colorInputBackground: "var(--popover)",
    colorInputText: "#f0f0f0",
    borderRadius: "10px",
  },
  elements: {
    socialButtonsBlockButton: { border: "1px solid rgba(255,255,255,0.15)", backgroundColor: "rgba(255,255,255,0.05)", color: "#f0f0f0" },
    socialButtonsBlockButtonText: { color: "#f0f0f0", fontWeight: 500 },
    formButtonPrimary: "bg-primary hover:bg-brand-400 text-white",
    footerActionLink: "text-brand-400 hover:text-brand-300",
  },
};
