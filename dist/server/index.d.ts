import { StudioRpc, rpc } from "../shared/rpc.js";
export { rpc, StudioRpc };
declare const plugin: {
    id: string;
    setup(ctx: any): Promise<() => Promise<void>>;
};
export default plugin;
