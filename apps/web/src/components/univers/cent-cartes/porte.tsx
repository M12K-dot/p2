"use client";
import "./perles.css";
import { Suspense, lazy } from "react";
import type { MatchView } from "@/server/univers/service";

/** Le code des Cent Cartes n'arrive qu'à qui y joue : la page des parties sert tous les univers. */
const Entree = lazy(() => import("./entree").then((m) => ({ default: m.Cartes })));
export const Cartes = ({ initial }: { initial: MatchView }) => <Suspense fallback={<div className="cartes" />}><Entree initial={initial} /></Suspense>;
