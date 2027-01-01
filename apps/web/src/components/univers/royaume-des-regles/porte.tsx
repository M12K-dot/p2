"use client";
import "./regles.css";
import { Suspense, lazy } from "react";
import type { MatchView } from "@/server/univers/service";

/** Le code du Royaume n'arrive qu'à qui y joue : la page des parties sert tous les univers. */
const Page = lazy(() => import("./entree").then((m) => ({ default: m.Royaume })));
export const Royaume = ({ initial }: { initial: MatchView }) => <Suspense fallback={<div className="regles" />}><Page initial={initial} /></Suspense>;
