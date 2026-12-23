"use client";

import { useTranslations } from "next-intl";
import { Switch } from "@astryxdesign/core/Switch";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";

export interface CollectionFieldValues {
  name: string;
  description: string;
  isPublic: boolean;
}

interface CollectionFieldsProps {
  values: CollectionFieldValues;
  onChange: (values: CollectionFieldValues) => void;
}

/** Name, description and visibility, shared by the create and edit forms. */
export function CollectionFields({ values, onChange }: CollectionFieldsProps) {
  const t = useTranslations("collections");
  return (
    <VStack gap={4}>
      <TextInput
        label={t("name")}
        placeholder={t("namePlaceholder")}
        value={values.name}
        onChange={(name) => onChange({ ...values, name: name.slice(0, 100) })}
        hasAutoFocus
        width="100%"
      />
      <TextInput
        label={t("descriptionLabel")}
        placeholder={t("descriptionPlaceholder")}
        value={values.description}
        onChange={(description) =>
          onChange({ ...values, description: description.slice(0, 300) })
        }
        width="100%"
      />
      <Switch
        label={t("public")}
        description={t("publicDescription")}
        value={values.isPublic}
        onChange={(isPublic) => onChange({ ...values, isPublic })}
      />
    </VStack>
  );
}
