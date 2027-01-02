"use client";
import "./atelier.css";
import { Suspense, lazy } from "react";
import type { MatchView } from "@/server/univers/service";

/** Le code de L'Atelier n'arrive qu'à qui joue à L'Atelier : la page des parties sert tous les univers. */
const Page = lazy(() => import("./entree").then((m) => ({ default: m.Atelier })));
export const Atelier = ({ initial }: { initial: MatchView }) => <Suspense fallback={<div className="orfevre" />}><Page initial={initial} /></Suspense>;
