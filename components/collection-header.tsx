"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Globe, Link2, Lock, Pencil, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { AppLink } from "@/components/app-link";
import { useCollections } from "@/contexts/collections-context";
import { useUser } from "@/hooks/use-user";
import { useRouter } from "@/i18n/navigation";
import type { CollectionDetail } from "@/lib/collection-query";

const CollectionEditDialog = dynamic(
  () =>
    import("@/components/collection-edit-dialog").then(
      (m) => m.CollectionEditDialog,
    ),
  { ssr: false },
);
const ConfirmDialog = dynamic(
  () => import("@/components/confirm-dialog").then((m) => m.ConfirmDialog),
  { ssr: false },
);

interface CollectionHeaderProps {
  collection: CollectionDetail;
  /** Reloads the collection after an edit. */
  onChanged: () => Promise<void>;
}

export function CollectionHeader({
  collection,
  onChanged,
}: CollectionHeaderProps) {
  const { user } = useUser();
  const router = useRouter();
  const { deleteCollection } = useCollections();
  const t = useTranslations("collections");
  const tCommon = useTranslations("common");
  const [isEditing, setIsEditing] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const isOwner = user?.id === collection.user_id;
  const ownerName = collection.user_username
    ? `@${collection.user_username}`
    : collection.user_display_name;
  const ownerHref = `/u/${collection.user_username ?? collection.user_id}`;

  const handleShare = async () => {
    const url = `${window.location.origin}/collections/${collection.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: collection.name, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success(t("linkCopied"));
      }
    } catch {
      // The share sheet was dismissed
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    const isDeleted = await deleteCollection(collection.id);
    setIsDeleting(false);
    if (isDeleted) router.push(ownerHref);
  };

  return (
    <VStack gap={3}>
      <HStack gap={2} align="center" wrap="wrap">
        <Heading level={1}>{collection.name}</Heading>
        <Token
          size="sm"
          label={collection.is_public ? t("public") : t("private")}
          icon={
            collection.is_public ? (
              <Globe className="h-3 w-3" />
            ) : (
              <Lock className="h-3 w-3" />
            )
          }
        />
      </HStack>
      {collection.description && (
        <Text as="p" color="secondary">
          {collection.description}
        </Text>
      )}
      <Text as="p" type="supporting">
        {t("recipesCount", { count: collection.item_count })}
        {ownerName && (
          <>
            {" · "}
            <AppLink href={ownerHref} className="hover:underline">
              {ownerName}
            </AppLink>
          </>
        )}
      </Text>
      <HStack gap={2} wrap="wrap">
        {collection.is_public && (
          <Button
            label={tCommon("share")}
            icon={<Link2 className="h-4 w-4" />}
            size="sm"
            onClick={() => void handleShare()}
          />
        )}
        {isOwner && (
          <>
            <Button
              label={tCommon("edit")}
              icon={<Pencil className="h-4 w-4" />}
              size="sm"
              onClick={() => setIsEditing(true)}
            />
            <Button
              label={tCommon("delete")}
              icon={<Trash2 className="h-4 w-4" />}
              variant="ghost"
              size="sm"
              onClick={() => setIsConfirmingDelete(true)}
            />
          </>
        )}
      </HStack>
      {isEditing && (
        <CollectionEditDialog
          collection={collection}
          open
          onOpenChange={setIsEditing}
          onSaved={onChanged}
        />
      )}
      {isConfirmingDelete && (
        <ConfirmDialog
          open
          onOpenChange={setIsConfirmingDelete}
          title={t("deleteTitle")}
          description={t("deleteDescription")}
          isLoading={isDeleting}
          onConfirm={() => void handleDelete()}
        />
      )}
    </VStack>
  );
}
