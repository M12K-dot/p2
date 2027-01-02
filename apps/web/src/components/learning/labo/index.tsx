"use client";

import type { LabView } from "@p2/pedagogy/client";
import { CircuitBoard, LogicBoard, MovesBoard } from "./circuit";
import { GaugeBoard, LabBoard } from "./dials";
import { AngleBoard, CellsBoard, LeverBoard, LevelsBoard, OpticBoard, PlotBoard, VectBoard, WaveBoard } from "./draw";
import { BalanceBoard, CountBoard, MoleculeBoard, TableBoard } from "./matter";
import type { LabProps, Lang } from "./parts";
import { PlaceBoard } from "./place";
import { ToucheBoard } from "./texte";

/**
 * Plateaux de physique et de chimie. Chacun écrit exactement la chaîne que le
 * correcteur lit (packages/pedagogy/src/labo.ts) et ne connaît jamais la
 * réponse : ce qui réagit sous les doigts, c'est la physique du montage.
 */
type Rest = Omit<LabProps<"place">, "board">;
export function LabAnswer({ board: b, ...p }: Rest & { board: LabView; lang: Lang }) {
  switch (b.kind) {
    case "place": return <PlaceBoard board={b} {...p} />;
    case "gauge": return <GaugeBoard board={b} {...p} />;
    case "vect": return <VectBoard board={b} {...p} />;
    case "plot": return <PlotBoard board={b} {...p} />;
    case "balance": return <BalanceBoard board={b} {...p} />;
    case "count": return <CountBoard board={b} {...p} />;
    case "molecule": return <MoleculeBoard board={b} {...p} />;
    case "circuit": return <CircuitBoard board={b} {...p} />;
    case "lever": return <LeverBoard board={b} {...p} />;
    case "optic": return <OpticBoard board={b} {...p} />;
    case "angle": return <AngleBoard board={b} {...p} />;
    case "wave": return <WaveBoard board={b} {...p} />;
    case "levels": return <LevelsBoard board={b} {...p} />;
    case "logic": return <LogicBoard board={b} {...p} />;
    case "moves": return <MovesBoard board={b} {...p} />;
    case "lab": return <LabBoard board={b} {...p} />;
    case "ptable": return <TableBoard board={b} {...p} />;
    case "cells": return <CellsBoard board={b} {...p} />;
    case "touche": return <ToucheBoard board={b} {...p} />;
  }
}
export { labReady, labStart } from "@/lib/lab-board";
