"use client";
import dynamic from "next/dynamic";

/** Le code du Bureau n'arrive qu'à qui joue au Bureau : la page des parties sert tous les univers. */
export const Bureau = dynamic(() => import("./entree").then((m) => m.Bureau));
