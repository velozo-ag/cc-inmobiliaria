"use client";

import Image from "next/image";
import { useState } from "react";

export default function PropertyImage({ src, alt, onError, unoptimized, ...props }) {
  const [failedSource, setFailedSource] = useState(null);
  const original = unoptimized || failedSource === src;

  return (
    <Image
      {...props}
      src={src}
      alt={alt}
      unoptimized={original}
      onError={(event) => {
        if (!original) setFailedSource(src);
        else onError?.(event);
      }}
    />
  );
}
