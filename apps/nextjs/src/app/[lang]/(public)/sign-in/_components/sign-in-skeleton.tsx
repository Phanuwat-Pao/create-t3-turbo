import { Card, CardContent, CardFooter, CardHeader } from "@acme/ui/card";
import { Field, FieldGroup } from "@acme/ui/field";
import { Skeleton } from "@acme/ui/skeleton";

const OAUTH_BUTTONS = ["google", "github", "microsoft", "vercel"] as const;

/**
 * The sign-in page's tabs and card drawn as skeletons, in the same places and
 * sizes as the loaded form, so nothing moves when the page arrives.
 */
export function SignInSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" aria-label={label} className="w-full" role="status">
      <div className="flex w-full flex-col items-center justify-center md:py-10">
        <div className="w-full max-w-md">
          <div className="flex w-full max-w-max flex-row items-center border-x border-t">
            <div className="px-4 py-2">
              <Skeleton className="h-6 w-14" />
            </div>
            <div className="px-4 py-2">
              <Skeleton className="h-6 w-16" />
            </div>
          </div>
          <Card className="w-full rounded-none">
            <CardHeader>
              <Skeleton className="h-7 w-24" />
              <Skeleton className="h-4 w-56 md:h-5 md:w-64" />
            </CardHeader>
            <CardContent>
              <div className="grid gap-4">
                <div className="grid gap-2">
                  <FieldGroup>
                    <Field>
                      <Skeleton className="h-5 w-12" />
                      <Skeleton className="h-9 w-full" />
                    </Field>
                    <Field>
                      <div className="flex items-center justify-between">
                        <Skeleton className="h-5 w-20" />
                        <Skeleton className="h-5 w-36" />
                      </div>
                      <Skeleton className="h-9 w-full" />
                    </Field>
                    <Field orientation="horizontal">
                      <Skeleton className="size-4" />
                      <Skeleton className="h-5 w-28" />
                    </Field>
                  </FieldGroup>
                  <Skeleton className="h-9 w-full" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {OAUTH_BUTTONS.map((provider) => (
                    <Skeleton className="h-9" key={provider} />
                  ))}
                </div>
                <div className="relative flex h-4 items-center justify-center">
                  <span className="absolute inset-x-0 border-t" />
                  <Skeleton className="relative h-4 w-32" />
                </div>
                <Skeleton className="h-9 w-full" />
              </div>
            </CardContent>
            <CardFooter>
              <div className="flex w-full justify-center border-t pt-4">
                <Skeleton className="h-4 w-32" />
              </div>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}
