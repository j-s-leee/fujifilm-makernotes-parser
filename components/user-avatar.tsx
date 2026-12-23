"use client";

import { type ComponentProps } from "react";
import { Avatar } from "@astryxdesign/core/Avatar";

interface UserAvatarProps {
  src: string | null;
  name: string;
  size: ComponentProps<typeof Avatar>["size"];
}

/** Avatar next to a visible name, so it needs no tooltip of its own. */
export function UserAvatar({ src, name, size }: UserAvatarProps) {
  return (
    <Avatar
      src={src ?? undefined}
      name={name.replace(/^@/, "")}
      size={size}
      tooltip={false}
    />
  );
}
