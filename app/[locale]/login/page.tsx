import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { GoogleSignInButton } from "@/components/google-sign-in-button";

type Props = { params: Promise<{ locale: string }> };

export default async function LoginPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "auth" });

  return (
    <div className="container flex flex-1 items-center justify-center py-12">
      <Card width="100%" maxWidth={384} padding={6}>
        <VStack gap={5} align="center">
          <Image
            src="/logo/favicon-32x32.png"
            alt=""
            width={28}
            height={28}
            className="dark:invert"
            unoptimized
          />
          <VStack gap={1} align="center">
            <Heading level={1} justify="center">
              {t("siteTitle")}
            </Heading>
            <Text as="p" color="secondary" justify="center">
              {t("signInDescription")}
            </Text>
          </VStack>
          <GoogleSignInButton isFullWidth size="lg" />
        </VStack>
      </Card>
    </div>
  );
}
