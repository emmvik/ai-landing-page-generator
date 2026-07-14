export type LayoutStyle = "centered" | "split" | "asymmetric-bold";
export type RadiusStyle = "none" | "sm" | "md" | "lg" | "full";

export interface LandingPageDesign {
  headingFont: string;
  bodyFont: string;
  background: string;
  foreground: string;
  primary: string;
  secondary: string;
  muted: string;
  radius: RadiusStyle;
  layout: LayoutStyle;
}

export interface LandingPageFeature {
  title: string;
  description: string;
}

export interface LandingPageData {
  brandName: string;
  design: LandingPageDesign;
  hero: {
    eyebrow: string;
    headline: string;
    subheadline: string;
  };
  features: LandingPageFeature[];
  cta: {
    headline: string;
    subtext: string;
    buttonText: string;
  };
}
