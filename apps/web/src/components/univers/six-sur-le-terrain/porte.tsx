"use client";
import "./hangar.css";
import { Suspense, lazy } from "react";
import type { MatchView } from "@/server/univers/service";

/** Le code du Hangar n'arrive qu'à qui y joue : la page des parties sert tous les univers. */
const Entree = lazy(() => import("./entree").then((m) => ({ default: m.Hangar })));
export const Hangar = ({ initial }: { initial: MatchView }) => <Suspense fallback={<div className="hangar" />}><Entree initial={initial} /></Suspense>;
