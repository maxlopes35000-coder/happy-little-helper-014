/**
 * Free (organic) publishing for campaign drafts (pure).
 *
 * Turns a campaign draft into queue-ready posts for channels that cost nothing, each with its own
 * tracked link (utm_source per channel). Nothing is posted and nothing is spent here: the person
 * publishes and marks it in /fila-publicacao, where every click can be traced back to the channel.
 *
 * The post text is built only from the campaign's own words (first headline + first description);
 * this file never adds claims, prices or promises that the campaign did not write.
 */
import { PLAYBOOK, composeUrl, formatCheck, type PublishMode } from "./distribution-channels";
import { CHANNELS, buildTrackedUrl, type Channel } from "./distribution-queue";
import { splitLines, type DraftForm } from "./campaign-wizard";

export type OrganicChoice = { channel: Channel; label: string; mode: PublishMode; kind: "own" | "third_party" };

/** Every channel the queue supports is free to publish; this is the ordered menu shown in the wizard. */
export const ORGANIC_CHOICES: OrganicChoice[] = CHANNELS.map((c) => ({
  channel: c.id,
  label: c.label,
  mode: PLAYBOOK[c.id].mode,
  kind: c.kind,
}));

/** Channels pre-selected in the wizard: the free reach channels that accept a link. */
export const ORGANIC_DEFAULT: Channel[] = ["whatsapp_group", "telegram_group", "facebook_group", "x"];

export type OrganicPost = {
  channel: Channel;
  body: string;
  /** Body + tracked link, ready to paste on channels without an official share link. */
  fullText: string;
  finalUrl: string | null;
  /** Official share/compose link when the channel offers one; null when the person must paste manually. */
  shareUrl: string | null;
  /** Why the share button cannot open now (missing link), so it is never dead without a reason. */
  blocked: string | null;
  used: number;
  limit: number | null;
  over: boolean;
};

/** Post text from the campaign's own words: first headline (or the name) + first description. */
export function campaignPostBody(f: Pick<DraftForm, "name" | "headlines" | "descriptions">): string {
  const headline = splitLines(f.headlines, 15, 200)[0] ?? f.name.trim();
  const description = splitLines(f.descriptions, 5, 300)[0] ?? "";
  return [headline, description].map((s) => s.trim()).filter(Boolean).join("\n\n").slice(0, 5000);
}

/** UTM campaign name derived from the campaign: trimmed, never empty (falls back to "campanha"). */
export function campaignUtmName(f: Pick<DraftForm, "name">): string {
  return f.name.trim() || "campanha";
}

export function buildOrganicPosts(f: DraftForm, channels: Channel[], utmCampaign?: string): OrganicPost[] {
  const body = campaignPostBody(f);
  const campaign = (utmCampaign ?? campaignUtmName(f)).trim() || null;
  const link = f.landing_url.trim();
  return [...new Set(channels)].map((channel) => {
    const pb = PLAYBOOK[channel];
    const finalUrl = link ? buildTrackedUrl(link, channel, campaign) : null;
    const fullText = finalUrl ? `${body}\n\n${finalUrl}` : body;
    const check = formatCheck(channel, body, finalUrl);
    const shareUrl = composeUrl(channel, body, finalUrl);
    const blocked =
      pb.mode === "assistida" && !shareUrl
        ? pb.needsLink && !finalUrl
          ? "Precisa de um link https válido para abrir a publicação."
          : "Este canal não tem link oficial de publicação."
        : null;
    return { channel, body, fullText, finalUrl, shareUrl, blocked, used: check.used, limit: check.limit, over: check.over };
  });
}
