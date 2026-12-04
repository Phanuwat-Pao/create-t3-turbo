"use client";

import { Card, CardContent, CardHeader } from "@acme/ui/card";
import { DataTableSkeleton } from "@acme/ui/data-table";
import { Skeleton } from "@acme/ui/skeleton";
import { useTranslation } from "react-i18next";

/**
 * The admin dashboard's two cards, users and audit log, while the session and
 * the permission check load. Same frame and table columns as the loaded page.
 */
export function AdminDashboardSkeleton() {
  const { t } = useTranslation();
  return (
    <div
      aria-busy="true"
      aria-label={t("common.loading")}
      className="container mx-auto space-y-8 p-4"
      role="status"
    >
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-9 w-32" />
        </CardHeader>
        <CardContent>
          <div className="grid gap-3">
            <Skeleton className="h-9 w-full" />
            <DataTableSkeleton columns={5} />
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="gap-3">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-9 w-full" />
        </CardHeader>
        <CardContent>
          <DataTableSkeleton columns={4} />
        </CardContent>
      </Card>
    </div>
  );
}
