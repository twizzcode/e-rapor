"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { updateQuranGroup } from "@/app/(main)/quran-groups/actions"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export function QuranGroupForm({
  group,
  mentors,
}: {
  group: { id: string; name: string; mentorId: string }
  mentors: { id: string; name: string; nip: string | null }[]
}) {
  const router = useRouter()
  const [state, action, pending] = React.useActionState(updateQuranGroup, {})
  const [mentorId, setMentorId] = React.useState<string | null>(
    group.mentorId || null
  )

  React.useEffect(() => {
    if (state.error) toast.error(state.error)
    if (state.success && state.groupId) {
      toast.success(state.success)
      router.push(`/quran-groups/${state.groupId}`)
    }
  }, [router, state])

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="id" value={group.id} />
      <Card>
        <CardHeader className="border-b">
          <CardTitle>Group Information</CardTitle>
        </CardHeader>
        <CardContent>
          <FieldGroup className="grid gap-5 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="name">Group name</FieldLabel>
              <Input
                id="name"
                name="name"
                defaultValue={group.name}
                maxLength={100}
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="mentorId">Mentor</FieldLabel>
              <Select
                name="mentorId"
                value={mentorId}
                onValueChange={setMentorId}
              >
                <SelectTrigger id="mentorId" className="w-full">
                  <SelectValue placeholder="Select mentor">
                    {mentorId
                      ? (mentors.find((mentor) => mentor.id === mentorId)
                          ?.name ?? mentorId)
                      : "Select mentor"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {mentors.map((mentor) => (
                    <SelectItem key={mentor.id} value={mentor.id}>
                      {mentor.name}
                      {mentor.nip ? ` — ${mentor.nip}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
          disabled={pending}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save group"}
        </Button>
      </div>
    </form>
  )
}
