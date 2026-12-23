"use client";

import { type ReactNode } from "react";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <HStack gap={4} justify="between" align="center">
      <VStack gap={1}>
        <Heading level={1}>{title}</Heading>
        {subtitle && (
          <Text as="p" color="secondary">
            {subtitle}
          </Text>
        )}
      </VStack>
      {actions}
    </HStack>
  );
}
