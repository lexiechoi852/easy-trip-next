"use client";

import React, { useState } from "react";
import Image, { ImageLoaderProps } from "next/image";
import MarkerIcon from "./icons/MarkerIcon";

// Wikimedia refuses direct requests for any other thumbnail width.
// https://www.mediawiki.org/wiki/Common_thumbnail_sizes
const WIKIMEDIA_WIDTHS = [
  20, 40, 60, 120, 250, 330, 500, 960, 1280, 1920, 3840,
];

// Matches a Commons photo, whether the URL is the original or a thumbnail.
const COMMONS_PHOTO =
  /^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/(?:thumb\/)?(\w\/\w\w\/([^/?]+\.(?:jpe?g|png|webp)))(?:\/[^/]+)?$/i;

function wikimediaLoader({ src, width }: ImageLoaderProps) {
  const [, path, fileName] = src.match(COMMONS_PHOTO)!;
  const size = WIKIMEDIA_WIDTHS.find((step) => step >= width) ?? 3840;
  return `https://upload.wikimedia.org/wikipedia/commons/thumb/${path}/${size}px-${fileName}`;
}

type Source = "wikimedia" | "server" | "none";

interface AttractionImageProps {
  src: string;
  alt: string;
  className: string;
}

/**
 * Wikimedia limits requests per IP address, and our image server would make
 * every visitor share one. Browsers therefore load Commons photos directly,
 * and the image server is the backup.
 */
export default function AttractionImage({
  src,
  alt,
  className,
}: AttractionImageProps) {
  const [source, setSource] = useState<Source>(
    COMMONS_PHOTO.test(src) ? "wikimedia" : "server",
  );

  const commonsFile = src.match(COMMONS_PHOTO)?.[2];

  if (source === "none") {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex min-h-32 items-center justify-center bg-gray-200 ${className}`}
      >
        <MarkerIcon />
      </div>
    );
  }

  // The largest width the image server needs for a 250px photo is 640px.
  const serverSrc = commonsFile ? wikimediaLoader({ src, width: 640 }) : src;

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <Image
        key={source}
        className="h-full w-full object-cover"
        src={source === "wikimedia" ? src : serverSrc}
        alt={alt}
        width={250}
        height={250}
        loader={source === "wikimedia" ? wikimediaLoader : undefined}
        onError={() => setSource(source === "wikimedia" ? "server" : "none")}
      />
      {commonsFile && (
        // The file page names the photographer and licence, which the licences require.
        <a
          className="absolute bottom-0 right-0 rounded-tl bg-black/70 px-2 py-1 text-xs text-white hover:underline"
          href={`https://commons.wikimedia.org/wiki/File:${commonsFile}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Photo credit for ${alt} on Wikimedia Commons`}
        >
          Photo: Wikimedia Commons
        </a>
      )}
    </div>
  );
}
