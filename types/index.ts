import { SVGProps } from "react";

export type IconSvgProps = SVGProps<SVGSVGElement> & {
  size?: number;
};

export * from "./analytics";
export * from "./badges";
export * from "./notification";
export * from "./payment";
export * from "./streak";

