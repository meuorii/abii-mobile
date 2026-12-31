import { Linking } from "react-native";
import { assetUrl } from "@/lib/api";
import { LinkRow } from "./link-row";

const PAGES = [
  { path: "/privacy", title: "Privacy Policy", icon: "lock" },
  { path: "/terms", title: "Terms and Conditions", icon: "check" },
  { path: "/delete-account", title: "How to Delete Your Account", icon: "trash" },
] as const;

/** The legal pages live on the web, so there is only one copy to keep up to date. */
export function LegalLinks() {
  return PAGES.map((page) => <LinkRow key={page.path} icon={page.icon} title={page.title} description="Opens in your browser" onPress={() => void Linking.openURL(assetUrl(page.path))} />);
}
