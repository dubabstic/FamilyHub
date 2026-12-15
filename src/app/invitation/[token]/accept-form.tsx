"use client";

import { useActionState } from "react";
import { Button, FormMessage } from "@/components/ui/form";
import { acceptInvitationAction, type FormState } from "@/modules/households/actions";

export function AcceptInvitationForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(acceptInvitationAction, null);
  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="token" value={token} />
      <FormMessage state={state} />
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Patientez…" : "Rejoindre le foyer"}
      </Button>
    </form>
  );
}
