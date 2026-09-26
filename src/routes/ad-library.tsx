import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { FileImage, Film, Search, Sparkles, TrendingUp, Upload } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";

type Asset = {
  id: string;
  name: string;
  type: "image" | "video";
  platform: "Meta" | "Google" | "TikTok" | "YouTube";
  country: string;
  score: number;
  tags: string[];
  summary: string;
  color: string;
  uploadedAt: string;
};

const initialAssets: Asset[] = [
  {
    id: "a-1",
    name: "Offer ladder BR",
    type: "image",
    platform: "Meta",
    country: "BR",
    score: 96,
    tags: ["low-ticket", "pain-point", "offer-ladder"],
    summary: "Estrutura de oferta com prova social e CTA direto para checkout.",
    color: "from-red-500/50 via-orange-500/20 to-black",
    uploadedAt: "Hoje",
  },
  {
    id: "a-2",
    name: "Pain point carousel",
    type: "image",
    platform: "Google",
    country: "US",
    score: 92,
    tags: ["carousel", "hooks", "problem-agitation"],
    summary: "Sequência de slides com gatilho de dor e prova imediata.",
    color: "from-cyan-500/40 via-sky-500/20 to-black",
    uploadedAt: "2h",
  },
  {
    id: "a-3",
    name: "UGC creator pitch",
    type: "video",
    platform: "TikTok",
    country: "MX",
    score: 89,
    tags: ["ugc", "creator", "native"],
    summary: "Vídeo curto com explicação de oferta em 8 segundos.",
    color: "from-fuchsia-500/40 via-violet-500/20 to-black",
    uploadedAt: "1d",
  },
  {
    id: "a-4",
    name: "Demo dashboard hook",
    type: "image",
    platform: "Meta",
    country: "ES",
    score: 88,
    tags: ["saas", "dashboard", "retention"],
    summary: "Visual com promessa de automação e redução de esforço.