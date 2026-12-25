import type { NativeModelSpec } from "./discovery.js";
export interface ModelInventory {
    readonly models: NativeModelSpec[];
    readonly missing?: NativeModelSpec[];
}
export declare function reconcileInventory(previous: ModelInventory | undefined, listed: NativeModelSpec[], complete: boolean): ModelInventory;
