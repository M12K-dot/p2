"use client";
import "./bureau.css";
import { Suspense, lazy } from "react";
import type { MatchView } from "@/server/univers/service";

/** Le code du Bureau n'arrive qu'à qui joue au Bureau : la page des parties sert tous les univers. */
const Page = lazy(() => import("./entree").then((m) => ({ default: m.Bureau })));
export const Bureau = ({ initial }: { initial: MatchView }) => <Suspense fallback={<div className="ombres" />}><Page initial={initial} /></Suspense>;
