"use client";

import dynamic from "next/dynamic";

/** Client-only: the physics engine (WebAssembly) and WebGL can't render on the server. */
export const Lanyard = dynamic(() => import("./LanyardScene"), { ssr: false });
