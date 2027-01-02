"use client";
import "./cites.css";
import { Suspense, lazy } from "react";
import type { MatchView } from "@/server/univers/service";

/** Le code des Cités n'arrive qu'à qui y joue : la page des parties sert tous les univers. */
const Page = lazy(() => import("./entree").then((m) => ({ default: m.Cites })));
export const Cites = ({ initial }: { initial: MatchView }) => <Suspense fallback={<div className="cites" />}><Page initial={initial} /></Suspense>;
