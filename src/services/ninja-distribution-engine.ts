import { createHash } from "node:crypto";

export type NinjaDistributionChannel = {
  id: string;
  name: string;
  ownedOrAuthorized: boolean;
  apiSupported: boolean;
};

export type NinjaUtmInput = {
  source: string;
  medium: string;
  campaign: string;
  content?: string;
  term?: string;
};

export type NinjaDistributionPublication = {
  id: string;
  channelId: string;
  destinationUrl: string;
  trackedUrl: string;
  status: "draft" | "ready" | "published" | "blocked";
  blockedReason?: string;
};

/**
 * NINJA DISTRIBUTION ENGINE core.
 * Distribution is allowed only to channels owned or explicitly authorized.
 * This service prepares deterministic tracked URLs and never fabricates a publish.
 */
export function buildNinjaTrackedUrl(destinationUrl: string, utm: NinjaUtmInput): string {
  const url = new URL(destinationUrl);
  url.searchParams.set("utm_source", utm.source);
  url.searchParams.set("utm_medium", utm.medium);
  url.searchParams.set("utm_campaign", utm.campaign);
  if (utm.content) url.searchParams.set("utm_content", utm.content);
  if (utm.term) url.searchParams.set("utm_term", utm.term);
  return url.toString();
}

export function createDistributionPublication(
  channel: NinjaDistributionChannel,
  destinationUrl: string,
  utm: NinjaUtmInput,
): NinjaDistributionPublication {
  const trackedUrl = buildNinjaTrackedUrl(destinationUrl, utm);
  const id = createHash("sha256")
    .update([channel.id, trackedUrl].join(":"))
    .digest("hex")
    .slice(0, 24);

  if (!channel.ownedOrAuthorized) {
    return {
      id,
      channelId: channel.id,
      destinationUrl,
      trackedUrl,
      status: "blocked",
      blockedReason: "Distribution requires an owned or explicitly authorized channel",
    };
  }

  return {
    id,
    channelId: channel.id,
    destinationUrl,
    trackedUrl,
    status: channel.apiSupported ? "ready" : "draft",
  };
}

export function canPublishThroughApi(
  channel: NinjaDistributionChannel,
  publication: NinjaDistributionPublication,
): boolean {
  return channel.ownedOrAuthorized &&
    channel.apiSupported &&
    publication.channelId === channel.id &&
    publication.status === "ready";
}
