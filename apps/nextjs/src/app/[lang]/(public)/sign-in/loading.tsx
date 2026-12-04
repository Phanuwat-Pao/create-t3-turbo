import { getT } from "~/i18n/server";

import { SignInSkeleton } from "./_components/sign-in-skeleton";

export default async function SignInLoading() {
  const { t } = await getT();
  return <SignInSkeleton label={t("common.loading")} />;
}
