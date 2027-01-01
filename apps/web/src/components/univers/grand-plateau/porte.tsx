"use client";
import "./plateau.css";
import { Suspense, lazy } from "react";
import type { MatchView } from "@/server/univers/service";

/** Le code du Plateau n'arrive qu'à qui y joue : la page des parties sert tous les univers. */
const Page = lazy(() => import("./entree").then((m) => ({ default: m.Plateau })));
export const Plateau = ({ initial }: { initial: MatchView }) => <Suspense fallback={<div className="plateau" />}><Page initial={initial} /></Suspense>;
