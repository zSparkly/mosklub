import type { ComponentProps } from "react";
import type { SignIn } from "@clerk/nextjs";

type ClerkAppearance = NonNullable<ComponentProps<typeof SignIn>["appearance"]>;

export const clerkAppearance: ClerkAppearance = {
  variables: {
    colorPrimary: "#e00000",
    colorBackground: "#120607",
    colorText: "#f0f0f0",
    colorTextSecondary: "#a0a0a0",
    colorInputBackground: "#1a0809",
    colorInputText: "#f0f0f0",
    borderRadius: "10px",
  },
  elements: {
    socialButtonsBlockButton: "border border-white/15 bg-white/5 text-foreground hover:bg-white/10",
    socialButtonsBlockButtonText: "text-foreground font-medium",
    formButtonPrimary: "bg-primary hover:bg-brand-400 text-white",
    footerActionLink: "text-brand-400 hover:text-brand-300",
  },
};
