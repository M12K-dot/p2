"use client";
import "./comptoir.css";
import { Suspense, lazy } from "react";
import type { MatchView } from "@/server/univers/service";

/** Le code du Comptoir n'arrive qu'à qui y joue : la page des parties sert tous les univers. */
const Entree = lazy(() => import("./entree").then((m) => ({ default: m.Comptoir })));
export const Comptoir = ({ initial }: { initial: MatchView }) => <Suspense fallback={<div className="comptoir" />}><Entree initial={initial} /></Suspense>;
