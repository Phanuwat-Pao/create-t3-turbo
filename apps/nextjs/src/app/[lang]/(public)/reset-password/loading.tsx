import { Card, CardContent, CardHeader } from "@acme/ui/card";
import { Field, FieldGroup } from "@acme/ui/field";
import { Skeleton } from "@acme/ui/skeleton";

import { getT } from "~/i18n/server";

const PASSWORD_FIELDS = ["password", "confirmPassword"] as const;

/** The reset-password card with its two fields, drawn as skeletons. */
export default async function Loading() {
  const { t } = await getT();
  return (
    <div
      aria-busy="true"
      aria-label={t("auth.resetPassword.loadingForm")}
      className="flex min-h-[calc(100vh-10rem)] flex-col items-center justify-center"
      role="status"
    >
      <Card className="w-[350px]">
        <CardHeader>
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-5 w-48" />
        </CardHeader>
        <CardContent>
          <div className="grid gap-4">
            <FieldGroup>
              {PASSWORD_FIELDS.map((name) => (
                <Field key={name}>
                  <Skeleton className="h-5 w-28" />
                  <Skeleton className="h-9 w-full" />
                </Field>
              ))}
            </FieldGroup>
            <Skeleton className="h-9 w-full" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
