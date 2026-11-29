import { PlatformFunnel } from "@/components/PlatformFunnel";

/**
 * @typedef {import("@prismicio/client").Content.FunnelSliceSlice} FunnelSliceSlice
 * @typedef {import("@prismicio/react").SliceComponentProps<FunnelSliceSlice>} FunnelSliceProps
 * @type {import("react").FC<FunnelSliceProps>}
 */
const FunnelSlice = ({ slice }) => <PlatformFunnel slice={slice} />;

export default FunnelSlice;
