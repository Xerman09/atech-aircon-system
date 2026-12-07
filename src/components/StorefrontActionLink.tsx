"use client";

import type { CSSProperties, ReactNode } from "react";
import type { ServiceTypeCode } from "@/lib/inquiry-actions";

export interface StorefrontSelectDetail {
  serviceCode: ServiceTypeCode;
  note?: string;
}

export const STOREFRONT_SELECT_EVENT = "atech:storefront-select";

/**
 * Progressive link to `#inquire` that preselects the chosen service category
 * and optional unit/rate note inside PublicInquiryForm when clicked.
 */
export function StorefrontActionLink({
  serviceCode,
  note,
  className,
  style,
  children,
}: {
  serviceCode: ServiceTypeCode;
  note?: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  function handleClick() {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent<StorefrontSelectDetail>(STOREFRONT_SELECT_EVENT, {
          detail: { serviceCode, note },
        }),
      );
    }
  }

  return (
    <a href="#inquire" onClick={handleClick} className={className} style={style}>
      {children}
    </a>
  );
}
