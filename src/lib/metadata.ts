import type { Metadata } from "next";
import { siteConfig } from "@/data/site";

interface MetadataInput {
  title: string;
  description: string;
  path: string;
}

export function createMetadata({ title, description, path }: MetadataInput): Metadata {
  const fullTitle = `${title} | ${siteConfig.name}`;
  const url = `${siteConfig.url}${path}`;
  return {
    title: fullTitle,
    description,
    openGraph: { title: fullTitle, description, url, siteName: siteConfig.name, type: "website" },
    twitter: { card: "summary_large_image" },
    alternates: { canonical: url },
  };
}
